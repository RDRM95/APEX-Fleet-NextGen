import * as T from 'three'
import { sequence, makeField } from './cosmos/field'
import { skyFragment, skyVertex } from './cosmos/sky'
import { cacheSky } from './cosmos/cache'
import { debrisBelt } from './cosmos/belt'
import type { Config } from './types'

const unit = (x: number, y: number, z: number) => new T.Vector3(x, y, z).normalize()
const sol = {
  planet: unit(0.764, -0.613, -0.201),
  sun: unit(0.764, -0.095, -0.638),
  moon: unit(-0.302, 0.144, -1),
  radius: 0.634,
  moonRadius: 0.062,
  region: 0,
}
const systems = {
  sol,
  custom: sol,
  palaven: {
    planet: unit(-0.324, -0.116, -1),
    sun: unit(0.82, 0.17, -0.74),
    moon: unit(0.42, -0.201, -1),
    radius: 0.245,
    moonRadius: 0.062,
    region: 1,
  },
  veil: {
    planet: unit(0.384, 0.113, -1),
    sun: unit(-0.195, 0.24, -1),
    moon: unit(0.176, -0.085, -1),
    radius: 0.144,
    moonRadius: 0.027,
    region: 2,
  },
}

// The gallery is a different orbital vantage point from the battle itself.
const gallery = {
  ...systems,
  palaven: {
    ...systems.palaven,
    planet: unit(0.79, -0.096, -0.59),
    radius: 0.228,
    sun: unit(0.67, -0.095, -1),
    moon: unit(0.28, -0.037, -1),
    moonRadius: 0.041,
  },
  veil: {
    ...systems.veil,
    planet: unit(0.77, -0.112, -0.65),
    radius: 0.132,
    sun: unit(0.4, -0.1, -0.93),
    moon: unit(0.72, -0.084, -1),
  },
}

function starfield(uniforms: Record<string, T.IUniform>) {
  const random = sequence(404)
  const count = 61000
  const pos = new Float32Array(count * 3)
  const info = new Float32Array(count * 2)
  const tilt = new T.Quaternion().setFromUnitVectors(unit(0, 1, 0), unit(0.17, 0.976, -0.125))
  const tmp = new T.Vector3()
  for (let k = 0; k < count; ++k) {
    const theta = random() * 2 * Math.PI,
      diffuse = k < 39500
    const y = diffuse ? random() * 2 - 1 : (random() + random() + random() - 1.5) * 0.194
    const r = Math.sqrt(1 - y * y)
    tmp
      .set(r * Math.cos(theta), y, r * Math.sin(theta))
      .applyQuaternion(tilt)
      .toArray(pos, k * 3)
    info[k * 2] = Math.pow(random(), 6) * (diffuse ? 1 : 0.32)
    info[k * 2 + 1] = random()
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('luminosity', new T.BufferAttribute(info, 2))
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec2 luminosity;
      uniform vec3 planet, moon, sun, companion;
      uniform int region;
      uniform float radius, moonRadius, screen;
      varying vec3 tint;
      varying float light;
      void main() {
        vec3 v = mat3(viewMatrix)*position;
        if(v.z>=0. || dot(position,planet)>sqrt(1.-radius*radius)
          || (region==1 && dot(position,companion)>sqrt(1.-.033*.033))
          || dot(position,moon)>sqrt(1.-moonRadius*moonRadius)) {
          gl_Position = vec4(2.,2.,2.,1.);
          gl_PointSize = 1.;
          return;
        }
        vec4 clip = projectionMatrix*vec4(v,1.);
        gl_Position = clip.xyww;
        light = luminosity.x;
        float m = luminosity.y;
        tint = mix(vec3(.455,.661,1.),vec3(.89,.97,1.),m);
        tint = mix(tint,vec3(1.,.713,.41),smoothstep(.807,1.,m));
        tint *= (.212+light*.875)*smoothstep(.03,.21,distance(position,sun));
        gl_PointSize = (2.6+light*3.6+pow(light,12.)*7.)*screen;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 tint;
      varying float light;
      void main() {
        vec2 p = gl_PointCoord-.5;
        float d = length(p);
        float val = exp(-d*d*91.) + .18*exp(-d*8.);
        val += pow(light,7.)*.145*exp(-abs(p.x*p.y)*230.)*(1.-smoothstep(.08,.5,d));
        gl_FragColor = vec4(tint*val,1.);
      }`,
    blending: T.AdditiveBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const points = new T.Points(geo, material)
  points.frustumCulled = false
  const screen = new T.Vector2()
  points.onBeforeRender = (renderer) => {
    renderer.getDrawingBufferSize(screen)
    uniforms.screen.value = Math.max(0.72, screen.y / 910)
  }
  return points
}

export class Cosmos {
  readonly scene = new T.Scene()
  private sky = new T.Group()
  private cache = cacheSky(this.scene, this.sky)
  private eye = new T.Vector3()
  private uniforms = {
    noiseMap: { value: makeField() },
    screen: { value: 1 },
    spin: { value: 0 },
    sun: { value: sol.sun },
    planet: { value: sol.planet.clone() },
    radius: { value: sol.radius },
    moon: { value: sol.moon.clone() },
    companion: { value: unit(0.213, 0.15, -1) },
    moonRadius: { value: sol.moonRadius },
    region: { value: 0 },
  }
  private belt = debrisBelt(this.uniforms.noiseMap, this.uniforms.sun)
  constructor() {
    const material = new T.ShaderMaterial({
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      side: T.BackSide,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
    })
    const sky = new T.Mesh(new T.BoxGeometry(2, 2, 2), material)
    sky.frustumCulled = false
    this.sky.add(sky, starfield(this.uniforms), this.belt.group)
    this.scene.add(this.sky)
  }

  update(camera: T.PerspectiveCamera, time: number, scenario: Config['scenario'], showcase = false) {
    const s = (showcase ? gallery : systems)[scenario],
      u = this.uniforms
    this.cache(time, s.region + (showcase ? 3 : 0))
    this.belt.group.visible = s.region === 2
    this.belt.clock.value = time
    u.region.value = s.region
    // Local theatre units are kilometres. A finite world produces a slow
    // parallax shift during free flight. Distant stars keep fixed bearings.
    this.eye.copy(camera.position).clampLength(0, 1200)
    const world = u.planet.value
      .copy(s.planet)
      .multiplyScalar(6371 / s.radius)
      .sub(this.eye)
    u.radius.value = 6371 / world.length()
    world.normalize()
    u.sun.value = s.sun
    const moon = u.moon.value
      .copy(s.moon)
      .multiplyScalar(1740 / s.moonRadius)
      .sub(this.eye)
    u.moonRadius.value = 1740 / moon.length()
    moon.normalize()
    u.spin.value = time * 0.000025
  }
}
