import * as T from 'three'
import { sequence } from './field'

/** A torus of slowly tumbling fragments well outside the engagement volume.
 * Two instanced LODs, a shared field for mineral streaks, and no CPU per-rock work. */
export function debrisBelt(noiseMap: T.IUniform, sun: T.IUniform) {
  const random = sequence(486021)
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { noiseMap, sun, clock },
    // Draw after the optical star pass, before the main scene clears depth.
    transparent: true,
    blending: T.NoBlending,
    vertexShader: /* glsl */ `
      varying vec3 worldPos, local;
      uniform float clock;
      void main() {
        float seed = instanceMatrix[3].x*.028;
        float spin = clock*(.014+.035*cos(seed));
        float s = sin(spin), c = cos(spin);
        vec3 p = position;
        // A non-separable displacement keeps the shards irregular at all angles.
        p *= 1.+.176*cos(dot(p,vec3(3.,2.,5.))+seed)+.148*sin(p.y*9.-seed);
        local = p + seed;
        p.xz = mat2(c,s,-s,c)*p.xz;
        worldPos = (modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
        vec4 mv = viewMatrix*vec4(worldPos,1.);
        gl_Position = projectionMatrix*mv;
        // Depth local to this background pass. Preserve precision at belt range.
        gl_Position.z = gl_Position.w*(1.-2./max(1.,-mv.z));
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D noiseMap;
      uniform vec3 sun;
      varying vec3 worldPos, local;
      void main() {
        vec3 n = normalize(cross(dFdx(worldPos),dFdy(worldPos)));
        vec3 v = normalize(cameraPosition-worldPos);
        vec3 rock = texture2D(noiseMap, .7*local.xy+.45*local.z).rgb;
        float fleck = (.49*rock.b+.4*rock.g+.11*rock.r);
        float lit = max(0.,dot(normalize(sun+vec3(-.24,.39,.19)),n));
        float edge = pow(1.-max(0.,dot(v,n)),2.);
        vec3 color = vec3(.014,.025,.041)+vec3(.111,.176,.249)*max(0.,n.y)*fleck;
        color += vec3(.84,.734,.55)*lit*fleck*(1.+edge*.39);
        gl_FragColor = vec4(color,1.);
      }`,
  })
  const group = new T.Group()
  const o = new T.Object3D()
  for (const large of [false, true]) {
    const count = large ? 140 : 1350
    const geo = new T.IcosahedronGeometry(1, large ? 2 : 0)
    const belt = new T.InstancedMesh(geo, material, count)
    for (let i = 0; i < count; ++i) {
      const theta = random() * Math.PI * 2
      const radius = 530 + random() * 240
      const x = radius * Math.sin(theta),
        z = radius * Math.cos(theta)
      const scatter = (random() + random() + random() - 1.5) * (large ? 88 : 57)
      const y = -0.18 * x + 0.136 * z + scatter
      o.position.set(x, y, z)
      o.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI)
      const size = large ? 2.1 + random() ** 4 * 6.5 : 0.3 + random() ** 2 * 1.7
      o.scale.set(size, size * (0.5 + random() * 0.5), size * (0.72 + random() * 0.74))
      o.updateMatrix()
      belt.setMatrixAt(i, o.matrix)
    }
    belt.renderOrder = 1
    group.add(belt)
  }
  return { group, clock }
}
