import * as THREE from 'three';

/**
 * The codex view of the Citadel (MEIMG-007) shows short, tapered white
 * tracks with cool blue-violet shoulders. Keep the APEX colour code at
 * the head. The volume, thin wake and end-on glint share one draw and
 * one instance transform. Nothing persists independently of a round.
 */
export function projectileBatch(bolt: THREE.BufferGeometry, capacity: number): THREE.InstancedMesh {
  const p = bolt.getAttribute('position');
  const n = p.count;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    ...p.array,
    // Across the wake, from tail to nose. The shader faces it toward the eye.
    -1, 0, -.5, 1, 0, -.5, 1, 0, .5, -1, 0, .5,
    // A faint glint on the shoulder just behind the leading point.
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
        float radius = clamp(width * .46, depth * mix(.00172, .0032, weight), depth * .016);
        float age = .5 - position.z;
        // Even on a very long rail streak the glint hugs the physical tip.
        float head = min(.24, 3. * width / max(.001, length(frame[2].xyz)));
        if (layer < .5) {
          centre += frame[2].xyz * age * (1. - head);
          centre += mat3(frame) * vec3(position.xy, 0.) * min(1., depth * .035 / width);
        } else if (layer < 1.5) {
          vec3 across = cross(frame[2].xyz, -frame[3].xyz);
          across *= inversesqrt(max(1.e-12, dot(across, across)));
          centre += across * position.x * radius;
        } else {
          centre += frame[2].xyz * (age - head * .2);
          centre.xy += position.xy * radius * 1.35;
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
          light = mix(vTint, vec3(1.), .62 * (1. - t));
          opacity = (1. - t*t) * .94;
        } else if (vTrack.z < 1.5) {
          float fade = (1. - t) * (1. - t) * smoothstep(0., .049, t);
          float r2 = vTrack.x * vTrack.x;
          // Approximate a pixel footprint across the strand. Far from the
          // action the core spreads out and loses intensity together.
          float span = .096 + min(.65, fwidth(vTrack.x) * .42);
          float strand = exp2(-r2 / (span * span)) * sqrt(.096 / span);
          float veil = exp2(-r2 * 7.) * (.16 + .16 * heavy);
          vec3 field = mix(vec3(.045,.27,1.), vec3(.36,.08,1.), t);
          light = mix(vTint, field, smoothstep(.01, .45, t));
          light = mix(light, vec3(1.), .38 * strand);
          opacity = power * fade * (strand + veil);
        } else {
          float r2 = dot(vTrack.xy, vTrack.xy);
          light = mix(vTint, vec3(.72, .88, 1.), .46);
          opacity = power * (.53 * exp2(-r2 * 32.) + .18 * exp2(-r2 * 6.5));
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
