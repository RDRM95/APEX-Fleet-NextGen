import type { Material, Mesh, MeshStandardMaterial, Object3D } from 'three';

/**
 * Shared optical finish for the ship registry. Keep Three's BRDF, environment,
 * sun, emitter lights, tonemapping and emissive channels intact. All detail is
 * evaluated in the hull's own coordinates, before instancing and banking.
 */
type Shader = { vertexShader: string; fragmentShader: string };

// Fine, longitudinal brush marks follow the metal under both paint and bare
// castings. Use the face's actual transverse axis so a deck viewed edge-on
// does not alias. The second cut only resolves at inspection distances.
const GRAIN = /* glsl */ `
{
  vec3 along = vFinishPos * vec3(34.0, 34.0, 5.0);
  vec3 span = fwidth(along);
  float footprint = max(max(span.x, span.y), span.z);
  float resolution = 1.0 - smoothstep(0.26, 0.84, footprint);
  if (resolution > 0.0) {
    vec3 seed = fract(floor(along) * vec3(0.1031, 0.1030, 0.0973));
    seed += dot(seed, seed.yzx + 33.33);
    float brush = resolution * (fract((seed.x + seed.y) * seed.z) - 0.5);
    float hairline = fract(along.x * 3.37 + along.y * 4.19 + along.z * 0.164);
    float scratch = (1.0 - smoothstep(0.025, 0.115, footprint)) *
                    (1.0 - smoothstep(0.03, 0.19, abs(hairline - 0.5)));
    roughnessFactor = clamp(roughnessFactor + brush * 0.108 - scratch * 0.078, 0.045, 1.0);
    diffuseColor.rgb *= 1.0 + brush * 0.098 + scratch * 0.047;
  }
}
`;

// Derive a physical slope from the drafted plate profile. Screen derivatives
// supply the basis on bevels and irregular lofts without UVs or tangent data.
// Clamp both the determinant and the slope at edge-on / sub-pixel triangles.
const RELIEF = /* glsl */ `
{
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec2 slope = vec2(dFdx(plRelief), dFdy(plRelief));
  if (plFade > 0.0 && gl_FrontFacing) {
    vec3 row = cross(sy, normal);
    vec3 col = cross(normal, sx);
    float det = dot(sx, row);
    vec3 gradient = sign(det) * (slope.x * row + slope.y * col) / max(abs(det), 1e-10);
    vec3 adjusted = normal - gradient * min(1.0, 0.28 / max(length(gradient), 0.0001));
    normal = adjusted / max(length(adjusted), 0.0001);
  }
}
`;

// A narrow reflected horizon models the blue light spilling over a planet's
// limb. Only outside faces catch it. Drive and wound emission stay untouched.
const HORIZON = /* glsl */ `
if (gl_FrontFacing) {
  vec3 eyeDir = vViewPosition / max(length(vViewPosition), 0.0001);
  float grazing = 1.0 - clamp(dot(normal, eyeDir), 0.0, 1.0);
  vec3 reflected = reflect(-eyeDir, normal);
  float sky = smoothstep(-0.85, 0.64, reflected.y);
  float edge = grazing * grazing * (0.52 + 0.48 * grazing);
  float sheen = (0.28 + metalnessFactor) * (1.0 - roughnessFactor * 0.6);
  vec3 horizon = mix(vec3(0.035, 0.050, 0.088), vec3(0.22, 0.36, 0.54), sky);
  // A brighter line at the limb picks out chamfers where direct illumination
  // cannot reach. The reflection is broad on painted and rough surfaces.
  float band = 1.0 - smoothstep(0.01, 0.09 + 0.44 * roughnessFactor, abs(reflected.y - 0.18));
  horizon += vec3(0.20, 0.28, 0.32) * band;
  outgoingLight += horizon * edge * sheen;
}
`;

export function applyFinish(shader: Shader, plated = false): void {
  if (!shader.fragmentShader.includes('#include <roughnessmap_fragment>')) return;
  if (plated) {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\n${GRAIN.replace('vFinishPos', 'vPlatePos')}`,
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${RELIEF}`);
  } else {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFinishPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinishPos = transformed;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFinishPos;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${GRAIN}`);
  }
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `${HORIZON}\n#include <opaque_fragment>`,
  );
}

// Only the original Reaper armour and its thin light pipes use this cut.
// Sleeve coordinates are local to each elbow, so the bands move with the
// pivot. Instanced fleet meshes have baked transforms and skip the etching.
const CARAPACE = /* glsl */ `
#ifndef USE_INSTANCING
{
  float station = vFinishPos.z * 11.0;
  float footprint = fwidth(station);
  float fade = 1.0 - smoothstep(0.15, 0.62, footprint);
  float lip = abs(fract(station) - 0.5);
  float cut = fade * (1.0 - smoothstep(0.015, 0.055 + footprint, lip));
  float edge = fade * (1.0 - smoothstep(0.0, 0.04 + footprint, abs(lip - 0.088)));
  diffuseColor.rgb *= vec3(0.48, 0.49, 0.52) * (1.0 - 0.63 * cut + 0.29 * edge);
  roughnessFactor = clamp(roughnessFactor + 0.19 * cut - 0.12 * edge - 0.04, 0.18, 0.86);
}
#endif
`;
const SEAM = /* glsl */ `
#ifndef USE_INSTANCING
{
  float station = vFinishPos.z * 4.4;
  float fade = 1.0 - smoothstep(0.12, 0.44, fwidth(station));
  float gap = smoothstep(0.31, 0.39, abs(fract(station) - 0.5));
  float spark = 1.0 - smoothstep(0.012, 0.055, abs(fract(station) - 0.23));
  float strip = mix(0.70, 0.66 - 0.59 * gap + 1.45 * spark, fade);
  totalEmissiveRadiance *= strip;
  diffuseColor.rgb *= strip;
}
#endif
`;
type Surface = 'casting' | 'carapace' | 'lightpipe';
const finished = new WeakSet<Material>();

function coat(material: Material, surface: Surface = 'casting'): void {
  if (
    material.userData.plating ||
    finished.has(material) ||
    material.transparent ||
    !(material as MeshStandardMaterial).isMeshStandardMaterial
  )
    return;
  finished.add(material);
  material.onBeforeCompile = (shader) => {
    applyFinish(shader);
    if (surface === 'carapace')
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>\n${CARAPACE}`,
      );
    if (surface === 'lightpipe')
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${SEAM}`,
      );
  };
  material.customProgramCacheKey = () => surface + '-2';
  material.needsUpdate = true;
}

/** Applied at model creation, never per frame. Repeated hulls share materials. */
export function finishHull(group: Object3D): void {
  // Register shared shell and light materials before traversal. The Axiom
  // uses the same skeleton with its own, deliberately brighter palette.
  const model = group.children.find((child) => child.name === 'reaper-model-root');
  if (model && !group.children.some((child) => child.name === 'axiom_dorsal_keel')) {
    const shell = model.getObjectByName('carapace') as Mesh;
    const seams = model.getObjectByName('seams') as Mesh;
    if (shell && !Array.isArray(shell.material)) coat(shell.material, 'carapace');
    if (seams && !Array.isArray(seams.material)) coat(seams.material, 'lightpipe');
  }
  group.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    if (Array.isArray(mesh.material)) mesh.material.forEach((material) => coat(material));
    else coat(mesh.material);
  });
}
