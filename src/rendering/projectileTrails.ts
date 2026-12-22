import * as THREE from 'three';

/**
 * The codex view of the Citadel (MEIMG-007) shows short, tapered white
 * tracks with cool blue-violet shoulders. Keep the APEX colour code at
 * the edge. A narrow spindle and wake share one draw with a small
 * end-on cue, visible only when the track collapses along the line of sight.
 * All three use one instance transform. Nothing persists independently of a round.
 */
export function projectileBatch(bolt: THREE.BufferGeometry, capacity: number): THREE.InstancedMesh {
  const p = bolt.getAttribute('position');
  const n = p.count;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    ...p.array,
    // Across the wake, from tail to nose. The shader faces it toward the eye.
    -1, 0, -.5, 1, 0, -.5, 1, 0, .5, -1, 0, .5,
    // End-on coverage when the track is foreshortened to a point.
    -1, -1, .46, 1, -1, .46, 1, 1, .46, -1, 1, .46,
  ], 3));
  const layer = new Float32Array(n + 8);
  layer.fill(1, n, n + 4);
  layer.fill(2, n + 4);
  geometry.setAttribute('layer', new THREE.BufferAttribute(layer, 1));
  geometry.setIndex([
    ...bolt.index!.array,
    n, n+1, n+2, n, n+2, n+3,
    n+4, n+5, n+6, n+4, n+6, n+7,
  ]);
  const material = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true,
    vertexShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float layer;
      varying vec3 vTint;
      varying vec4 vTrack;
      void main() {
        mat4 frame = modelViewMatrix * instanceMatrix;
        float width = length(frame[0].xyz);
        float weight = smoothstep(.17, 1.15, width);
        vec3 centre = frame[3].xyz + frame[2].xyz * position.z;
        float depth = max(.001, -centre.z);
        // Bound both sub-pixel flicker at fleet scale and glare when riding
        // the round. A light tracer stays finer than a main-battery shot.
        float focal = projectionMatrix[1][1];
        float radius = clamp(width * .32, depth * mix(.0025, .005, weight) / focal, depth * .013 / focal);
        float age = .5 - position.z;
        float span = max(.001, length(frame[2].xyz));
        float head = min(.42, 5. * width / span);
        if (layer < .5) {
          // Keep the solid core narrow and wholly behind the simulated tip.
          // It must not make a second, bright shoulder at long range.
          centre += frame[2].xyz * age * (1. - head);
          centre += mat3(frame) * vec3(position.xy, 0.) * min(.41, depth * .014 / (width * focal));
        } else {
          vec3 across = cross(frame[2].xyz, -frame[3].xyz);
          float area = dot(across, across);
          if (layer < 1.5) {
            across *= inversesqrt(max(1.e-12, area));
            centre += across * position.x * radius;
          } else {
            // A broadside track carries no camera-facing flare. Only the
            // remnant of a track shorter than two widths needs help.
            float projected = sqrt(area / max(.00001, dot(frame[3].xyz,frame[3].xyz)));
            float axial = 1. - smoothstep(.28, 2.1, projected / radius);
            centre += frame[2].xyz * (age - head * .2);
            centre.xy += position.xy * radius * (.62 * axial);
          }
        }
        vTrack = vec4(position.x, layer < 1.5 ? age : position.y, layer, weight);
        vTint = instanceColor;
        gl_Position = projectionMatrix * vec4(centre, 1.);
        #include <logdepthbuf_vertex>
      }
    `,
    fragmentShader: /* glsl */`
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec3 vTint;
      varying vec4 vTrack;
      void main() {
        #include <logdepthbuf_fragment>
        float t = vTrack.y;
        float heavy = vTrack.w;
        float power = mix(.62, 1., heavy);
        vec3 light;
        float opacity;
        if (vTrack.z < .5) {
          light = mix(vTint, vec3(.97,.99,1.), .78);
          opacity = (.68 - .26 * t) * (1. - smoothstep(.1, 1., t));
        } else if (vTrack.z < 1.5) {
          // A white-hot stroke fading into a restrained blue-violet rim.
          // Its peak lies along the shaft, not in a sphere at the tip.
          float fade = (1. - smoothstep(.08, .98, t)) * smoothstep(0., .065, t);
          float r2 = vTrack.x * vTrack.x;
          float width = mix(.135, .054, t);
          float span = width + min(.66, fwidth(vTrack.x) * .4);
          float strand = exp2(-r2 / (span * span)) * sqrt(width / span);
          float veil = exp2(-r2 * 9.) * (.115 + .112 * heavy);
          vec3 field = mix(mix(vTint, vec3(.10,.34,1.),.67), vec3(.29,.14,.86), t);
          vec3 metal = mix(vTint, vec3(.92,.97,1.), .52);
          light = mix(field, metal, strand * (1. - .68*t));
          opacity = power * fade * (strand + veil);
        } else {
          float r2 = dot(vTrack.xy, vTrack.xy);
          light = mix(vTint, vec3(.80, .92, 1.), .69);
          opacity = power * .56 * exp2(-r2 * 8.);
        }
        gl_FragColor = vec4(light, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.name = 'Mass accelerator trails';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // Supply the attribute even if the first frame has no shots.
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  return mesh;
}
