import * as T from 'three'
import { buildHull } from './shipyard'
import { buildAlien } from './alien'
import { sideOf } from './catalog'
import { designs, drawingLength } from './codex/catalogue'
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
      attribute vec2 coating;
      attribute vec4 mount,coupler;
      varying vec2 finish;
      varying vec3 N, V, C, E, P, W;
      varying float integrity;
      uniform float clock;
      // Swing rigid limb sections around the authored joints. The elbow
      // moves with its parent, and the central shell never breathes or warps.
      vec3 swing(vec3 p,vec3 axis,float angle){
        float c=cos(angle);
        return p*c+cross(axis,p)*sin(angle)+axis*dot(p,axis)*(1.-c);
      }
      void main(){
        vec3 p=position, normalLocal=normal;
        integrity=instanceColor.x;
        float phase=instanceColor.y;
        finish=coating;
        if(instanceColor.z>0. && mount.w!=0.) {
          vec3 axis=normalize(vec3(mount.y,-mount.x,.00001));
          float wave=clock*1.23+phase+abs(mount.w)*1.17;
          if(coupler.w>0.){
            float bend=.083*sin(wave-.7);
            p=coupler.xyz+swing(p-coupler.xyz,axis,bend);
            normalLocal=swing(normalLocal,axis,bend);
          }
          float angle=mount.w<0.?.11*sin(wave*1.38):.042*sin(wave);
          p=mount.xyz+swing(p-mount.xyz,axis,angle);
          normalLocal=swing(normalLocal,axis,angle);
        }
        vec4 w=instanceMatrix*vec4(p,1.);
        W=w.xyz;
        V=cameraPosition-W;
        N=normalize(mat3(instanceMatrix)*normalLocal);
        C=color;
        E=emissive*(1.+.085*sin(clock*3.+phase));
        P=position;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      varying vec3 N,V,C,E,P,W;
      varying vec2 finish;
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
        float fres=pow(clamp(1.-dot(n,v),0.,1.),3.);
        float incidence=max(0.,dot(n,l));
        float bounce=.30+.22*n.y;
        float footprint=length(fwidth(P));
        float detail=1.-smoothstep(.001,.006,footprint);
        float cell=hash(floor(P*vec3(155.,130.,86.)));
        float grain=detail*(hash(floor(P*vec3(340.,340.,31.)))-.5);
        float rough=clamp(finish.x+grain*.12,.16,1.);
        float metal=finish.y;
        float shine=pow(max(0.,dot(n,normalize(v+l))),mix(142.,18.,rough));
        float cold=pow(max(0.,dot(n,normalize(fill+v))),mix(58.,10.,rough));
        vec3 base=C*(1.+(cell-.5)*.135*detail+grain*.11);
        vec3 rgb=base*(sky*(bounce+.42*max(0.,dot(n,fill)))+sun*(incidence*1.75)+vec3(.045,.055,.08));
        vec3 specular=mix(vec3(1.),sqrt(max(C,vec3(0.))),metal*.48);
        float lustre=.31+metal*.6+.52*(1.-rough);
        rgb+=(sun*(shine*.61+fres*incidence*.6)+sky*(cold*.22+fres*.28))*specular*lustre*(.32+sqrt(max(0.,C.r+C.g+C.b)));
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
        lod === 0 && (kind === 'reaper' || kind === 'harbinger' || kind === 'destroyer') ? 1 : 0,
      ),
    )
    this.visible++
    const design = designs[kind]
    if (sideOf(kind)) {
      if (px > 10 && design.light) {
        tip.fromArray(design.light).applyMatrix4(matrix)
        this.fx.light(tip, size * (kind === 'oculus' ? 0.47 : 0.26), design.glow, 0.56)
      }
    } else if (px > 32 && engines.length) {
      for (const [x, y, z, r] of engines) {
        tip.set(x, y, z + 0.001).applyMatrix4(matrix)
        trail.set(x, y, z + r * (2 + 10 * drive)).applyMatrix4(matrix)
        this.fx.light(tip, r * size * 8, design.glow, 0.64)
        this.fx.light(tip, r * size * 2.9, 0xa6ffff, 0.96)
        this.fx.line(tip, trail, size * r * 2.8, design.glow, 0.63, 1)
        this.fx.line(tip, trail, size * r * 1.43, 0xc7f6ff, 0.84, 1)
      }
    } else if (px > 1.8) {
      tip.set(0, 0, 0.47).applyMatrix4(matrix)
      this.fx.light(tip, size * 0.25, design.glow, 0.92)
    }
  }
  ship(s: Ship, at: Vec, hero: boolean, attitude: T.Quaternion) {
    this.draw(
      s.kind,
      at,
      attitude,
      drawingLength(s.kind),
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
