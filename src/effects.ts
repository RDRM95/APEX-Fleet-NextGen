import * as T from 'three'
import { designs, drawingLength, hullDimensions } from './codex/catalogue'
import type { SimEvent, Simulation, Vec } from './types'

// One additive, depth-tested batch. Ribbons are extruded in view space.
// Signed mode distinguishes circular flashes, shock fronts and axial trails.
const limit = 16384
const attitude = new T.Euler()
const rgb = new T.Color(),
  p = new T.Vector3(),
  v = new T.Vector3(),
  a = new T.Vector3(),
  b = new T.Vector3()
type Particle = { e: SimEvent; time: number; duration: number; seed: number }
export class Effects {
  private g = new T.InstancedBufferGeometry()
  private buffer = new T.InstancedInterleavedBuffer(new Float32Array(limit * 12), 12)
  private instances = 0
  private active: Particle[] = []
  private time = 0
  private shell: T.InstancedMesh
  private debris: T.InstancedMesh
  private debrisTransform = new T.Object3D()
  readonly flash = new T.Vector4(0, 0, 0, 0)
  constructor(scene: T.Scene) {
    const plane = new T.PlaneGeometry(2, 2)
    this.g.setIndex(plane.index)
    this.g.setAttribute('position', plane.getAttribute('position'))
    this.buffer.setUsage(T.DynamicDrawUsage)
    ;['start', 'finish', 'tint'].forEach((name, i) =>
      this.g.setAttribute(name, new T.InterleavedBufferAttribute(this.buffer, 4, i * 4)),
    )
    const material = new T.ShaderMaterial({
      vertexShader: `
        attribute vec4 start,finish,tint;
        varying vec2 coord;
        varying vec4 value;
        varying float mode;
        void main(){
          coord=position.xy; value=tint; mode=finish.w;
          vec3 a=(viewMatrix*vec4(start.xyz,1.)).xyz;
          vec3 b=(viewMatrix*vec4(finish.xyz,1.)).xyz;
          vec3 c=a;
          float r=.5*start.w;
          if(mode<0.){
            c.xy+=position.xy*max(-a.z*.0018,r);
          } else {
            if(a.z>-.0001 && b.z>-.0001){gl_Position=vec4(2.,2.,2.,1.);return;}
            if(a.z>-.0001)a=mix(a,b,(-.0001-a.z)/(b.z-a.z));
            if(b.z>-.0001)b=mix(b,a,(-.0001-b.z)/(a.z-b.z));
            vec2 tangent=normalize(b.xy/(-b.z)-a.xy/(-a.z)+vec2(1e-8));
            c=mix(a,b,coord.x*.5+.5);
            c.xy+=vec2(-tangent.y,tangent.x)*coord.y*max(-c.z*.00085,r);
          }
          gl_Position=projectionMatrix*vec4(c,1.);
        }`,
      fragmentShader: `
        varying vec2 coord;
        varying vec4 value;
        varying float mode;
        void main(){
          float d=length(coord);
          float f=0.;
          if(mode< -1.5) f=exp(-abs(d-.84)*48.)+.12*exp(-abs(d-.84)*13.);
          else if(mode<0.) f=exp(-d*d*5.)*.36+exp(-d*d*34.);
          else {
            float w=mode>.5?1.-.86*(coord.x*.5+.5):1.;
            float h=abs(coord.y)/w;
            f=(exp(-h*h*4.)*.4+exp(-h*h*51.))*(mode>.5?pow(1.-(coord.x*.5+.5),1.42):1.);
          }
          gl_FragColor=vec4(value.rgb,value.a*f);
        }`,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    })
    material.forceSinglePass = true
    const sprites = new T.Mesh(this.g, material)
    sprites.frustumCulled = false
    sprites.renderOrder = 5
    this.shell = new T.InstancedMesh(
      new T.SphereGeometry(1, 20, 12),
      new T.ShaderMaterial({
        vertexShader: `
        varying vec3 P,N,V,K;
        void main(){
          P=position; K=instanceColor;
          vec4 w=instanceMatrix*vec4(position,1.);
          N=normalize(mat3(instanceMatrix)*normal);
          V=cameraPosition-w.xyz;
          gl_Position=projectionMatrix*viewMatrix*w;
        }`,
        fragmentShader: `
        varying vec3 P,N,V,K;
        void main(){
          float edge=pow(1.-abs(dot(normalize(V),normalize(N))),2.);
          float ripple=pow(.5+.5*cos(P.z*15.+K.g*18.),9.);
          vec3 c=mix(vec3(.12,.67,1.),vec3(1.,.22,.11),K.b);
          gl_FragColor=vec4(c,(.08+edge+.24*ripple)*(1.-K.g));
        }`,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      96,
    )
    this.shell.frustumCulled = false
    this.shell.setColorAt(0, new T.Color())
    this.debris = new T.InstancedMesh(new T.DodecahedronGeometry(1), new T.MeshBasicMaterial(), 1024)
    this.debris.frustumCulled = false
    scene.add(sprites, this.shell, this.debris)
  }
  line(s: Vec, t: Vec, w: number, color: number, strength: number, mode = 0) {
    if (this.instances >= limit) return
    rgb.setHex(color, T.LinearSRGBColorSpace)
    const data = this.buffer.array
    let i = this.instances++ * 12
    data[i++] = s.x
    data[i++] = s.y
    data[i++] = s.z
    data[i++] = w
    data[i++] = t.x
    data[i++] = t.y
    data[i++] = t.z
    data[i++] = mode
    data[i++] = rgb.r
    data[i++] = rgb.g
    data[i++] = rgb.b
    data[i] = strength
  }
  light(at: Vec, size: number, color: number, strength: number) {
    this.line(at, at, size, color, strength, -1)
  }
  clear() {
    this.active.length = 0
    this.flash.w = 0
  }
  add(events: SimEvent[], time: number, sim: Simulation) {
    for (const event of events) {
      let e = event
      // Attach the visual launch to the actual model, without rewriting
      // the event consumed by audio, the plot or replay.
      const s = sim.ships[e.from]
      if (s && (e.type === 'beam' || e.type === 'bolt' || e.type === 'rail')) {
        const light = designs[s.kind].light
        if (light) {
          v.fromArray(light)
            .multiplyScalar(drawingLength(s.kind))
            .applyEuler(attitude.set(s.pitch, s.yaw, s.roll, 'YXZ'))
            .add(s)
          e = { ...event, x: v.x, y: v.y, z: v.z }
        }
      }
      if (e.type === 'launch') continue
      const duration = {
        death: 3.8,
        shield: 0.42,
        impact: 0.32,
        rail: 0.28,
        beam: 0.38,
        missile: 0.45,
        bolt: 0.25,
      }[e.type]
      this.active.push({ e, time, duration, seed: e.to * 1.7 + time })
    }
    if (this.active.length > 3200) this.active.splice(0, this.active.length - 3200)
  }
  begin(sim: Simulation | null, clock: number) {
    this.time = clock
    this.instances = 0
    this.shell.count = this.debris.count = 0
    this.flash.w = 0
    let n = 0
    for (const f of this.active) {
      const { e, time, duration } = f,
        age = clock - time,
        u = Math.max(age / duration, 0)
      if (u >= 1) continue
      this.active[n++] = f
      const size = Math.max(0.05, e.size)
      if (e.type === 'death') {
        this.burst(f, size, u)
        continue
      }
      if (e.type === 'shield' || e.type === 'impact') {
        const s = sim?.ships[e.to]
        if (e.type === 'shield' && s && this.shell.count < 96) {
          const d = this.debrisTransform
          d.position.copy(s)
          d.rotation.set(s.pitch, s.yaw, s.roll, 'YXZ')
          const [width, height] = hullDimensions[s.kind]
          d.scale
            .set(Math.max(0.43, width * 0.73), Math.max(0.34, height * 0.73), 0.59)
            .multiplyScalar(drawingLength(s.kind) * (1 + u * 0.21))
          d.updateMatrix()
          this.shell.setMatrixAt(this.shell.count, d.matrix)
          this.shell.setColorAt(this.shell.count++, rgb.setRGB(1, u, s.side))
        }
        this.light(e.end, size * (0.32 + u * 0.55), e.type === 'impact' ? 0xff852e : 0x61caff, 1.65 * (1 - u))
        continue
      }
      const beam = e.type === 'beam',
        rail = e.type === 'rail'
      const color =
        beam && sim?.ships[e.from]?.kind === 'collector'
          ? 0x8dffb0
          : rail
            ? 0x53ffbf
            : e.type === 'missile'
              ? 0xffaf51
              : e.side
                ? 0xff3324
                : beam
                  ? 0x40bcff
                  : 0x9fe6ff
      a.copy(e)
      b.copy(e.end)
      if (beam) {
        const s = sim?.ships[e.from],
          t = sim?.ships[e.to]
        if (s) a.addScaledVector(v.set(s.vx, s.vy, s.vz), age)
        if (t) b.addScaledVector(v.set(t.vx, t.vy, t.vz), age)
      } else {
        a.lerp(e.end, Math.max(0, u - (rail ? 0.48 : 0.13)))
        b.copy(e).lerp(e.end, u)
      }
      const w = (beam ? 0.033 : rail ? 0.06 : 0.013) * Math.sqrt(size)
      const brightness = beam ? 1 - u * u : 0.94
      this.line(a, b, w * 4, color, 0.35 * brightness)
      this.line(a, b, w, color, brightness)
      this.light(beam ? a : b, size * 0.28, color, 1.2 * brightness)
      this.light(b, w * 8, 0xfff4cb, brightness)
    }
    this.active.length = n
  }
  private burst(f: Particle, r: number, u: number) {
    const at = f.e.end
    const power = 1 - Math.min(1, u * 2)
    if (power * r > this.flash.w) this.flash.set(at.x, at.y, at.z, power * r)
    if (power > 0) {
      this.light(at, r * (0.65 + 4 * Math.sqrt(u)), 0xff4511, power ** 2 * 2)
      this.light(at, r * (0.45 + 1.5 * u), 0xffd096, 1.75 * power)
      if (r > 0.3) this.line(at, at, r * (0.5 + u * 6), 0xffc875, power * 0.49, -2)
    }
    const d = this.debrisTransform
    for (let i = 0; i < (r > 0.4 ? 26 : 8) && this.debris.count < 1024; i++) {
      const k = i * 331.71 + f.seed
      v.set(Math.sin(k), Math.cos(k * 5.3), Math.sin(k * 9))
      p.copy(at).addScaledVector(v, r * (0.073 + u * (0.25 + Math.abs(v.x))))
      d.position.copy(p)
      d.rotation.set(k + u * 7, k * 3 + u * 4, k * 2)
      d.scale.set(0.024, 0.036, 0.086).multiplyScalar(r * (1 - u) * (0.65 + Math.sin(k) * 0.5))
      d.updateMatrix()
      this.debris.setMatrixAt(this.debris.count, d.matrix)
      this.debris.setColorAt(
        this.debris.count++,
        rgb.setRGB(0.026 + power * 0.8, 0.039 + power ** 4 * 0.3, 0.058),
      )
      if (power > 0.1) this.light(p, r * 0.18, 0xff771c, power)
    }
  }
  end() {
    this.g.instanceCount = this.instances
    this.buffer.clearUpdateRanges()
    this.buffer.addUpdateRange(0, this.instances * 12)
    this.buffer.needsUpdate = true
    for (const m of [this.shell, this.debris]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
