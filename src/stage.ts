import * as T from 'three'
import { Cosmos } from './cosmos'
import { Fleet, rotation, interpolateRoll } from './fleet'
import { DT } from './sim'
import { Bridge } from './bridge'
import { Effects } from './effects'
import { sideOf } from './catalog'
import { hullDimensions, drawingLength } from './codex/catalogue'
import type { Ship, Simulation, Config, Kind, Vec } from './types'

export const views = ['Tactical', 'Follow', 'Bridge', 'Director', 'Free', 'Plot'] as const
export type View = (typeof views)[number]
export const yardViews = ['quarter', 'top', 'side', 'bow', 'stern'] as const
export type YardView = (typeof yardViews)[number]
export type Scale = 'native' | 'ultra' | 'balanced' | 'eco'
const orbit = new T.Vector3(),
  right = new T.Vector3(),
  dir = new T.Vector3()
const local = new T.Vector3(),
  q = new T.Quaternion(),
  pos = new T.Vector3()
const clamp = T.MathUtils.clamp
const up = new T.Vector3(0, 1, 0)
const pi = Math.PI

function arm(turn: number, elevation: number, distance: number) {
  return orbit.setFromSphericalCoords(distance, pi / 2 - elevation, turn)
}
function predict(s: Ship, f: number, out: T.Vector3) {
  return out.set(s.x + s.vx * f, s.y + s.vy * f, s.z + s.vz * f)
}
export class Stage {
  // Preserve the last pair of attitudes. All cameras and meshes sample
  // the same short arc without writing display state into the simulation.
  private previous?: Simulation
  private angles = new Float64Array(0)
  private blend = 1
  private matrixAngles = new T.Euler()
  private displayed = new T.Quaternion()
  beforeStep(sim: Simulation) {
    this.previous = sim
    if (this.angles.length < sim.ships.length * 3) this.angles = new Float64Array(sim.ships.length * 3)
    for (const s of sim.ships) {
      const i = s.id * 3
      this.angles[i] = s.pitch
      this.angles[i + 1] = s.yaw
      this.angles[i + 2] = s.roll
    }
  }
  attitude(s: Ship, out: T.Quaternion) {
    if (this.blend === 1) return rotation(s, out)
    const i = s.id * 3,
      a = this.angles,
      t = this.blend
    return out.setFromEuler(
      this.matrixAngles.set(
        a[i] + (s.pitch - a[i]) * t,
        a[i + 1] + (s.yaw - a[i + 1]) * t,
        interpolateRoll(a[i + 2], s.roll, t),
        'YXZ',
      ),
    )
  }
  readonly camera = new T.PerspectiveCamera(40, 1, 0.001, 5000)
  readonly scene = new T.Scene()
  private background?: Cosmos
  private get sky() {
    return (this.background ??= new Cosmos())
  }
  readonly fx = new Effects(this.scene)
  readonly fleet = new Fleet(this.scene, this.fx)
  readonly renderer: T.WebGLRenderer
  readonly software: boolean
  private bridge?: Bridge
  private shot = -1
  private subject = 0
  mode: View = 'Follow'
  get tactical() {
    return this.mode === 'Tactical' || this.mode === 'Plot'
  }
  center = new T.Vector3()
  distance = 1.55
  turn = -0.45
  elevation = 0.26
  yaw = 0
  pitch = 0
  zoom = 1
  yardView: YardView | null = null
  yardSpin = true
  yardScale = 1
  yardFrame?: DOMRect
  private yardAngle = 0
  private yardTilt = 0.34
  private inspection = new T.PerspectiveCamera()
  private yardRotation = new T.Euler()

  setYardView(view: YardView | null, kind: Kind) {
    this.yardView = view
    this.yardSpin = view === null
    this.yardScale = 1
    const angles: Record<YardView, [number, number]> = {
      quarter: [sideOf(kind) ? 2.22 : 0.96, 0.34],
      top: [0, pi / 2],
      side: [pi / 2, 0],
      bow: [pi, 0],
      stern: [0, 0],
    }
    const [angle, tilt] = angles[view ?? 'quarter']
    this.yardAngle = angle
    this.yardTilt = tilt
  }
  turnYard(dx: number, dy: number) {
    this.yardView = null
    this.yardAngle += dx
    this.yardTilt = clamp(this.yardTilt + dy, -pi / 2, pi / 2)
  }
  private frameHull(kind: Kind, photo: boolean) {
    const frame = photo ? undefined : this.yardFrame
    const [beam, depth] = hullDimensions[kind]
    const end = this.yardView === 'bow' || this.yardView === 'stern'
    const top = this.yardView === 'top'
    const side = this.yardView === 'side'
    // Keep the base framing stable during rotation. End views fit the smaller
    // cross-section so the engines and bow can be inspected at native scale.
    const span = top || end ? beam : side ? 1 : Math.hypot(1, beam)
    const rise = top
      ? 1
      : end || side
        ? depth
        : Math.abs(Math.sin(this.yardTilt)) * span + Math.cos(this.yardTilt) * depth
    const width = frame?.width || innerWidth
    const height = frame?.height || innerHeight
    const x = (frame?.x ?? 0) + width / 2
    const y = (frame?.y ?? 0) + height / 2
    const length = Math.min(width / span, height / rise) * (end ? 0.75 : 0.86) * this.yardScale
    // Project the ship directly down its inspection axis. Moving the projection
    // centre instead of the mesh keeps the two sides symmetric in a bow view.
    const view = this.inspection,
      distance = 2.75
    view.position.copy(this.camera.position).setLength(distance)
    view.quaternion.copy(this.camera.quaternion)
    view.fov = T.MathUtils.radToDeg(2 * Math.atan(innerHeight / (2 * distance * length)))
    view.setViewOffset(
      innerWidth,
      innerHeight,
      innerWidth / 2 - x,
      innerHeight / 2 - y,
      innerWidth,
      innerHeight,
    )
    view.updateMatrixWorld()
    q.copy(view.quaternion).multiply(
      this.displayed.setFromEuler(this.yardRotation.set(this.yardTilt, this.yardAngle, 0, 'XYZ')),
    )
    return view
  }
  quality: Scale = 'native'
  showGrid = true
  private floor: T.GridHelper
  private rays = new T.Raycaster()
  private plane = new T.Plane(up)
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    })
    const gl = this.renderer.getContext()
    const details = gl.getExtension('WEBGL_debug_renderer_info')
    this.software = /SwiftShader|llvmpipe|software|WARP/i.test(
      gl.getParameter(details ? details.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
    )
    this.renderer.autoClear = false
    this.renderer.info.autoReset = false
    this.floor = new T.GridHelper(120, 60, 0x6dbfff, 0x437bad)
    const m = this.floor.material as T.Material
    m.transparent = true
    m.opacity = 0.19
    m.depthWrite = false
    this.scene.add(this.floor)
  }
  resize(quality: Scale) {
    this.quality = quality
    const ratio =
      quality === 'ultra'
        ? 2160 / innerHeight
        : quality === 'eco'
          ? 0.62
          : quality === 'balanced'
            ? 0.85
            : devicePixelRatio
    const k = Math.min(2 ** 24 / (innerWidth * innerHeight * ratio * ratio), 1)
    this.renderer.setSize(
      Math.round(innerWidth * ratio * Math.sqrt(k)),
      Math.round(innerHeight * ratio * Math.sqrt(k)),
      false,
    )
    this.camera.aspect = innerWidth / innerHeight
  }
  setView(view: View, count: number) {
    const c = this.camera
    const preserveOrbit = this.tactical && this.mode !== view
    this.mode = view
    this.zoom = 1
    this.pitch = 0
    this.yaw = 0
    if (view === 'Follow') {
      this.turn = -0.48
      this.elevation = 0.26
      this.distance = 1.6
    }
    if (view === 'Director') this.shot = -1
    if (this.tactical && !preserveOrbit) {
      this.center.set(0, 0, 0)
      this.turn = -0.62
      this.elevation = 0.67
      this.distance = 26 + Math.cbrt(count) * 1.5
    }
    if (view === 'Free') {
      const e = new T.Euler().setFromQuaternion(c.quaternion, 'YXZ')
      this.yaw = e.y
      this.pitch = e.x
    }
  }
  rotate(dx: number, dy: number) {
    if (this.mode === 'Bridge' || this.mode === 'Free') {
      this.yaw -= dx * 0.004 * this.zoom
      if (this.mode === 'Bridge') this.yaw = T.MathUtils.euclideanModulo(this.yaw + pi, pi * 2) - pi
      this.pitch = clamp(this.pitch - dy * 0.004 * this.zoom, -1.22, 1.22)
    } else {
      this.turn -= dx * 0.005
      this.elevation = clamp(this.elevation + dy * 0.005, -1.52, 1.52)
    }
  }
  wheel(delta: number) {
    const k = Math.exp(clamp(delta, -250, 250) * 0.0015)
    if (this.mode === 'Follow') this.distance = clamp(this.distance * k, 0.72, 38)
    else if (this.tactical) this.distance = clamp(this.distance * k, 0.12, 160)
    else this.zoom = clamp(this.zoom * k, 0.22, 1.3)
  }
  pan(x: number, y: number, z: number, dt: number) {
    const c = this.camera
    if (this.mode === 'Free') {
      c.translateX(x * dt * 7)
      c.translateZ(z * dt * 7)
      c.position.y += y * dt * 7
    } else if (this.tactical) {
      dir.set(x, y, z).applyAxisAngle(up, this.turn)
      this.center.addScaledVector(dir, dt * this.distance * 0.55)
    }
  }
  destination(x: number, y: number, height: number) {
    this.plane.constant = -height
    this.rays.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), this.camera)
    const hit = this.rays.ray.intersectPlane(this.plane, new T.Vector3())
    if (!hit || hit.length() > 110) return null
    return hit
  }
  private begin(
    time: number,
    scenario: Config['scenario'],
    sim: Simulation | null,
    modelCamera = this.camera,
  ) {
    const c = this.camera
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.floor.visible = !!sim && this.mode === 'Tactical' && this.showGrid
    this.sky.update(c, time, scenario, !sim)
    this.fx.begin(sim, time)
    this.fleet.begin(
      modelCamera,
      time,
      this.quality === 'eco' ? 0.55 : this.quality === 'ultra' ? 1.5 : 1,
      scenario,
    )
  }
  private draw(bridge = false, modelCamera = this.camera) {
    this.fleet.end()
    this.fx.end()
    const r = this.renderer
    r.info.reset()
    r.clear()
    r.render(this.sky.scene, this.camera)
    r.clearDepth()
    r.render(this.scene, modelCamera)
    if (bridge && this.bridge) {
      r.clearDepth()
      r.render(this.bridge.scene, this.bridge.camera)
    }
  }
  showcase(time: number, scenario: Config['scenario'], yard: Kind | null, photo = false) {
    const c = this.camera
    c.clearViewOffset()
    c.near = 0.002
    c.fov = 40
    c.up.copy(up)
    c.position.set(-0.74, 0.45, 1.27)
    c.lookAt(0, 0, 0)
    if (yard) {
      const inspection = this.frameHull(yard, photo)
      this.begin(time, scenario, null, inspection)
      // The simulation origin follows the design axis. Orbit the physical
      // centre instead, keeping an asymmetric hull inside its end view.
      const centre = local.set(0, -hullDimensions[yard][2], 0).applyQuaternion(q)
      this.fleet.draw(yard, centre, q, 1, 0, 1, 0.32, true)
      this.draw(false, inspection)
      return
    }
    const wide = c.aspect > 1.1
    // Maintain the sunrise's bearing. Offset the ship in the image plane.
    const base = local.set(0, 0, 0)
    right.set(1, 0, 0).applyQuaternion(c.quaternion)
    dir.set(0, 1, 0).applyQuaternion(c.quaternion)
    base.addScaledVector(right, wide ? 0.158 * c.aspect : 0.035)
    base.addScaledVector(dir, wide ? 0.028 + 0.007 * Math.sin(time * 0.32) : 0.155)
    const size = wide ? Math.min(1.18, c.aspect / 1.78) : 0.75 * c.aspect
    this.begin(time, scenario, null)
    // Escort flypast. Positions are staged in camera basis at different depths.
    const hero = scenario === 'veil' ? 'phantom' : scenario === 'palaven' ? 'turian' : 'dreadnought'
    q.setFromEuler(
      new T.Euler(0.065, 0.22 + 0.046 * Math.sin(time * 0.12), -0.095 + 0.034 * Math.sin(time * 0.21), 'YXZ'),
    )
    this.fleet.draw(hero, base, q, size, 0, 1, 0.66, true)
    const flank = (kind: Kind, x: number, y: number, z: number, s: number, id: number) => {
      pos
        .set(x + 0.019 * Math.sin(0.17 * time + id), y + 0.006 * Math.sin(0.24 * time + id), -z)
        .applyQuaternion(c.quaternion)
      this.fleet.draw(kind, pos, q, s, id, 1, 0.84)
    }
    flank('cruiser', 0.08, 0.288, 0.32, 0.265, 1)
    flank('frigate', -0.19, 0.21, 0.18, 0.13, 2)
    flank(hero, 0.78, -0.408, 0.47, 0.28, 3)
    flank('fighter', 0.34, -0.235, 0.09, 0.091, 4)
    flank('fighter', 0.21, -0.269, 0.12, 0.072, 5)
    flank('fighter', 0.1, -0.254, 0.18, 0.056, 6)
    this.draw()
  }
  private direct(sim: Simulation, time: number) {
    const cut = Math.floor(time / 9)
    if (cut !== this.shot || !sim.ships[this.subject]?.alive) {
      this.shot = cut
      let score = -Infinity
      for (const s of sim.ships) {
        if (!s.alive) continue
        const weight =
          (s.side === cut % 2 ? 8 : 0) +
          Math.min(s.spec.length, 1.2) * 3 +
          Math.sin(s.id * 2.38 + cut) +
          (s.target >= 0 ? 2 : 0)
        if (weight > score) {
          this.subject = s.id
          score = weight
        }
      }
    }
    const s = sim.ships[this.subject]
    const t = sim.ships[s.target]
    const c = this.camera
    const u = time / 9 - cut
    const r = drawingLength(s.kind)
    pos.copy(s)
    c.fov = (38 + 4 * Math.sin(u * pi)) * this.zoom
    if (t?.alive && cut % 3 === 1) {
      local.copy(t).sub(pos)
      const gap = local.length()
      right.crossVectors(local, up).normalize()
      c.position
        .copy(pos)
        .addScaledVector(local, 0.26 + u * 0.48)
        .addScaledVector(right, Math.max(r * 1.55, gap * 0.86))
        .addScaledVector(up, 0.14 * gap)
      c.lookAt(pos.addScaledVector(local, 0.5))
    } else {
      const a = cut % 3 === 2 ? 1.86 : -0.78
      c.position
        .copy(pos)
        .add(arm(a + u * 0.66, 0.26 - 0.18 * u, r * (1.95 - 0.5 * u)).applyQuaternion(this.attitude(s, q)))
      c.lookAt(pos.addScaledVector(dir.set(0, 0, -1).applyQuaternion(q), r * 0.19))
    }
    return s
  }
  battle(sim: Simulation, focus: Ship, extra: number, helm: boolean, photo = false) {
    const c = this.camera
    const time = sim.time + extra
    this.blend = this.previous === sim ? Math.min(1, extra / DT) : 1
    let s = focus
    predict(s, extra, pos)
    c.up.copy(up)
    c.near = 0.001
    c.fov = 48
    switch (this.mode) {
      case 'Plot':
      case 'Tactical':
        c.position.copy(this.center).add(arm(this.turn, this.elevation, this.distance))
        c.lookAt(this.center)
        c.near = Math.max(0.001, this.distance * 0.001)
        break
      case 'Follow':
        c.position
          .copy(pos)
          .add(
            arm(
              helm ? 0 : this.turn,
              helm ? 0.19 : this.elevation,
              this.distance * drawingLength(s.kind),
            ).applyQuaternion(this.attitude(s, q)),
          )
        c.up.applyQuaternion(q)
        c.lookAt(
          helm
            ? pos.addScaledVector(dir.set(0, 0, -1).applyQuaternion(q), drawingLength(s.kind) * 1.85)
            : pos,
        )
        c.near = Math.max(0.0001, drawingLength(s.kind) * 0.003)
        break
      case 'Bridge':
        this.bridge ??= new Bridge()
        this.bridge.update(s, sim, time, this.yaw, this.pitch, c.aspect)
        c.fov = 60 * this.zoom
        c.position.copy(pos)
        c.quaternion
          .copy(this.attitude(s, q))
          .multiply(new T.Quaternion().setFromEuler(new T.Euler(this.pitch, this.yaw, 0, 'YXZ')))
        c.near = 0.0006
        break
      case 'Free':
        c.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
        c.fov = 55 * this.zoom
        break
      case 'Director':
        s = this.direct(sim, time)
        break
    }
    if (this.mode === 'Plot' && !photo) {
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
      this.renderer.info.reset()
      this.fleet.visible = 0
      return s
    }
    this.begin(time, sim.config.scenario, sim)
    for (const unit of sim.ships) {
      if (!unit.alive || (unit === s && this.mode === 'Bridge')) continue
      this.fleet.ship(
        unit,
        predict(unit, extra, pos),
        s === unit && !this.tactical,
        this.attitude(unit, this.displayed),
      )
    }
    this.draw(this.mode === 'Bridge')
    return s
  }
}
