import * as T from 'three'
import { buildHull } from './shipyard'
import { buildAlien } from './alien'
import { sideOf } from './catalog'
import type { Kind, Ship, Vec } from './types'
import type { Effects } from './effects'

export const rotation = (ship: Pick<Ship, 'pitch' | 'roll' | 'yaw'>, q = new T.Quaternion()) =>
  q.setFromEuler(euler.set(ship.pitch, ship.yaw, ship.roll, 'YXZ'))
const euler = new T.Euler()
const position = new T.Vector3(),
  scale = new T.Vector3()
const matrix = new T.Matrix4(),
  info = new T.Color(),
  tip = new T.Vector3(),
  trail = new T.Vector3()

// All pigment and emission values are linear. InstanceColor is a compact
// per-vessel stream of integrity, phase and alien articulation weight.
function alloy() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { clock: { value: 0 }, flash: { value: new T.Vector4() }, warm: { value: 1 } },
    vertexShader: `
      attribute vec3 color, emissive;
      varying vec3 N, V, C, E, P, W;
      varying float integrity;
      uniform float clock;
      void main(){
        vec3 p=position;
        integrity=instanceColor.x;
        float phase=instanceColor.y;
        float s=instanceColor.z*smoothstep(-.05,.44,-p.z);
        p.xy *= 1.+s*(.065*sin(clock*1.8+phase+p.y*11.)+.08);
        p.y+=s*.016*cos(clock*1.2+phase*7.+p.x*14.);
        vec4 w=instanceMatrix*vec4(p,1.);
        W=w.xyz;
        V=cameraPosition-W;
        N=normalize(mat3(instanceMatrix)*normal);
        C=color;
        E=emissive*(1.+.085*sin(clock*3.+phase));
        P=position;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      varying vec3 N,V,C,E,P,W;
      varying float integrity;
      uniform vec4 flash;
      uniform float clock,warm;
      float hash(vec3 p) {
        p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      void main() {
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 v=normalize(V);
        vec3 l=normalize(vec3(.79,.48,-.61));
        vec3 sun=mix(vec3(.77,.85,1.), vec3(1.,.84,.65),warm);
        vec3 sky=vec3(.42,.61,.94);
        vec3 fill=normalize(vec3(-.46,.79,.42));
        float fres=pow(1.-max(0.,dot(n,v)),3.);
        float incidence=max(0.,dot(n,l));
        float bounce=.30+.22*n.y;
        float shine=pow(max(0.,dot(n,normalize(v+l))),53.);
        float cold=pow(max(0.,dot(n,normalize(fill+v))),27.);
        float cell=hash(floor(P*vec3(155.,130.,86.)));
        float detail=1.-smoothstep(.001,.006,length(fwidth(P)));
        vec3 base=C*(1.+(cell-.5)*.16*detail);
        vec3 rgb=base*(sky*(bounce+.42*max(0.,dot(n,fill)))+sun*(incidence*1.75)+vec3(.045,.055,.08));
        rgb+=(sun*(shine*.54+fres*incidence*.6)+sky*(cold*.18+fres*.25))*(.28+sqrt(max(0.,C.r+C.g+C.b)));
        rgb+=vec3(.01,.025,.05)*max(-n.y,0.);
        if (integrity<.92) {
          float f=smoothstep(.86,1.,hash(floor(P*vec3(53.,37.,42.))));
          rgb*=1.-.57*(1.-integrity);
          rgb+=vec3(1.,.135,.013)*f*(1.-integrity)*(1.+.5*sin(clock*19.+cell*4.));
        }
        vec3 delta=flash.xyz-W;
        rgb+=vec3(1.,.34,.09)*(base+.1)*max(dot(normalize(delta),n),.0)*flash.w/(.3+dot(delta,delta));
        rgb+=E;
        rgb=mix(rgb,vec3(.045,.08,.15),min(.35,length(V)*.0038));
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  })
}
type Lod = 0 | 1 | 2
type Batch = { mesh: T.InstancedMesh; engines: number[][] }
export class Fleet {
  private material = alloy()
  private batches = new Map<string, Batch>()
  private detail = 0
  private density = 0
  private camera = new T.PerspectiveCamera()
  private frustum = new T.Frustum()
  private sphere = new T.Sphere()
  private vp = new T.Matrix4()
  visible = 0
  constructor(
    private scene: T.Scene,
    private fx: Effects,
  ) {}
  begin(camera: T.PerspectiveCamera, time: number, quality: number, scenario: string) {
    this.visible = 0
    this.detail = 0
    this.density = (quality * 500) / Math.tan((0.5 * camera.fov * Math.PI) / 180)
    this.camera = camera
    this.frustum.setFromProjectionMatrix(
      this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const { mesh } of this.batches.values()) mesh.count = 0
    this.material.uniforms.clock.value = time
    this.material.uniforms.warm.value = scenario === 'veil' ? 0 : 1
    this.material.uniforms.flash.value.copy(this.fx.flash)
  }
  private batch(kind: Kind, lod: Lod) {
    const key = kind + lod
    let batch = this.batches.get(key)
    if (batch && batch.mesh.count < batch.mesh.instanceMatrix.count) return batch
    const old = batch?.mesh
    const g = old?.geometry ?? (sideOf(kind) ? buildAlien : buildHull)(kind, lod)
    const mesh = new T.InstancedMesh(g, this.material, old ? old.count * 2 : lod === 0 ? 4 : 64)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.count = 0
    mesh.setColorAt(0, info)
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
    if (old) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array)
      mesh.instanceColor!.array.set(old.instanceColor!.array)
      mesh.count = old.count
      this.scene.remove(old)
      old.dispose()
    }
    this.scene.add(mesh)
    batch = { mesh, engines: g.userData.engines ?? [] }
    this.batches.set(key, batch)
    return batch
  }
  draw(
    kind: Kind,
    at: Vec,
    orientation: T.Quaternion,
    size: number,
    id: number,
    integrity: number,
    drive: number,
    hero = false,
  ) {
    position.copy(at)
    const dist = Math.max(0.001, position.distanceTo(this.camera.position))
    if (!this.frustum.intersectsSphere(this.sphere.set(position, size * 0.86))) return
    const px = (size * this.density) / dist
    const lod = hero || (px > 115 && this.detail < 14) ? 0 : px > 32 ? 1 : 2
    if (lod === 0) this.detail++
    const { mesh, engines } = this.batch(kind, lod)
    const n = mesh.count++
    matrix.compose(position, orientation, scale.setScalar(size))
    mesh.setMatrixAt(n, matrix)
    mesh.setColorAt(
      n,
      info.setRGB(
        integrity,
        id % 113,
        kind === 'reaper' || kind === 'harbinger' || kind === 'destroyer' ? 1 : 0,
      ),
    )
    this.visible++
    if (sideOf(kind)) {
      if (px > 10) {
        if (kind === 'collector') tip.set(0, 0, -0.499)
        else if (kind === 'oculus') tip.set(0, 0, -0.46)
        else if (kind === 'destroyer') tip.set(0, -0.034, -0.051)
        else tip.set(0, -0.017, -0.156)
        tip.applyMatrix4(matrix)
        this.fx.light(
          tip,
          size * 0.33,
          kind === 'collector' || kind === 'harbinger' ? 0xffbb37 : 0xff392a,
          0.42,
        )
      }
    } else if (px > 38 && engines.length) {
      for (const [x, y, z, r] of engines) {
        tip.set(x, y, z + 0.001).applyMatrix4(matrix)
        trail.set(x, y, z + r * (2 + 9 * drive)).applyMatrix4(matrix)
        this.fx.light(tip, r * size * 7.5, 0x329aff, 0.64)
        this.fx.light(tip, r * size * 2.7, 0xa6ffff, 0.96)
        this.fx.line(tip, trail, size * r * 2.6, kind === 'phantom' ? 0xff914a : 0x3283ff, 0.58, 1)
        this.fx.line(tip, trail, size * r * 1.45, 0x96edff, 0.82, 1)
      }
    } else if (px > 1.8) {
      tip.set(0, 0, 0.47).applyMatrix4(matrix)
      this.fx.light(tip, size * 0.25, 0x76caff, 0.92)
    }
  }
  ship(s: Ship, at: Vec, hero: boolean, attitude: T.Quaternion) {
    this.draw(
      s.kind,
      at,
      attitude,
      s.spec.length,
      s.id,
      s.hull / s.spec.hull,
      Math.min(1, Math.hypot(s.vx, s.vy, s.vz) / s.spec.speed),
      hero,
    )
  }
  end() {
    for (const { mesh } of this.batches.values()) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      for (const a of [mesh.instanceMatrix, mesh.instanceColor!]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, a.itemSize * mesh.count)
        a.needsUpdate = true
      }
    }
  }
}

// Helm roll is normalised into [-π, π]. Crossing the boundary must keep
// turning through the short arc even at frame rates above the tick rate.
export function interpolateRoll(from: number, to: number, t: number) {
  const tau = 2 * Math.PI
  const delta = to - from
  return from + (delta - Math.round(delta / tau) * tau) * t
}
