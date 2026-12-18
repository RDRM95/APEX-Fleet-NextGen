import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Euler,
  SRGBColorSpace,
  Vector3,
} from 'three'
import type { Ship, Simulation } from '../types'
import type { Point } from './fabrication'

type XYWH = [number, number, number, number]
const panels = {
  scope: [0, 0, 768, 768],
  condition: [768, 0, 512, 256],
  nav: [768, 256, 512, 256],
  tracking: [768, 512, 512, 256],
  title: [0, 768, 1280, 128],
  compass: [0, 896, 1280, 128],
  signals: [1280, 0, 256, 128],
  flight: [1280, 128, 256, 128],
  telemetry: [1280, 256, 256, 128],
  power: [1280, 384, 256, 128],
} satisfies Record<string, XYWH>
const width = 1536,
  height = 1024
const white = '#e7fbff',
  blue = '#57d5ff',
  warm = '#ffb658',
  coral = '#ff5b46',
  dim = '#739ebc'
const turn = 2 * Math.PI
const fraction = (a: number, b: number) => Math.min(1, Math.max(0, b > 0 ? a / b : 0))
const percent = (value: number) => Math.round(value * 100) + '%'
const bearing = (a: number) => String(((Math.round(a) % 360) + 360) % 360).padStart(3, '0')
const speed = (s: Ship) => Math.hypot(s.vx, s.vy, s.vz)
const local = new Quaternion(),
  contact = new Vector3()

/** Instruments share a single live atlas and draw call. Placement is in cabin
 * space, so turning one's head changes both foreshortening and occlusion. */
export class Plot {
  private ctx: CanvasRenderingContext2D
  private map: CanvasTexture
  private positions: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  private lastTime = -1
  private traces: number[][] = []
  private ship: Ship | undefined
  private sim: Simulation | undefined
  constructor() {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    this.ctx = canvas.getContext('2d')!
    this.map = new CanvasTexture(canvas)
    this.map.colorSpace = SRGBColorSpace
    this.map.minFilter = LinearMipmapLinearFilter
    this.map.anisotropy = 2
  }
  screen(name: keyof typeof panels, frame: Matrix4, [x, y, z]: Point, w: number, h: number) {
    const [u, v, a, b] = panels[name]
    const start = this.positions.length / 3
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const p = new Vector3(x + (i - 0.5) * w, y + (j - 0.5) * h, z).applyMatrix4(frame)
      this.positions.push(p.x, p.y, p.z)
      this.uv.push((u + 1 + i * (a - 2)) / width, 1 - (v + 1 + (1 - j) * (b - 2)) / height)
    }
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  mesh() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    const m = new Mesh(
      g,
      new MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, toneMapped: false }),
    )
    m.renderOrder = 4
    return m
  }
  private region(name: keyof typeof panels, draw: () => void) {
    const c = this.ctx,
      [x, y, w, h] = panels[name]
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(1, 1, w - 2, h - 2)
    c.clip()
    draw()
    c.restore()
  }
  private text(
    str: string,
    x: number,
    y: number,
    size: number,
    color = white,
    align: CanvasTextAlign = 'left',
    maxWidth?: number,
  ) {
    const c = this.ctx
    c.font = '600 ' + size + 'px "IBM Plex Mono", monospace'
    c.textAlign = align
    c.fillStyle = color
    c.fillText(str.toUpperCase(), x, y, maxWidth ?? 1200)
  }
  private stroke(x: number, y: number, w: number, h: number, color: string) {
    this.ctx.fillStyle = color
    this.ctx.fillRect(x, y, w, h)
  }
  private screenTitle(title: string, aside: string, color: string) {
    const c = this.ctx
    const g = c.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, '#153648')
    g.addColorStop(1, '#061322')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 256)
    this.stroke(0, 0, 512, 4, color)
    this.stroke(19, 46, 474, 2, '#387492')
    this.text(title, 18, 34, 24, color)
    this.text(aside, 492, 34, 22, white, 'right', 235)
    for (let i = 0; i < 6; i++) this.stroke(18 + i * 10, 237, 6, 6, color)
  }
  private gauge(x: number, y: number, w: number, value: number, color: string, n = 24, h = 12) {
    for (let i = 0; i < n; i++)
      this.stroke(x + (i * w) / n, y, w / n - 2, h, value * n > i ? color : '#214057')
  }
  private radar(s: Ship, sim: Simulation, target: Ship | undefined, time: number) {
    const c = this.ctx
    c.translate(384, 384)
    function arc(radius: number, start: number, end: number, weight: number, color: string) {
      c.beginPath()
      c.arc(0, 0, radius, start, end)
      c.lineWidth = weight
      c.strokeStyle = color
      c.stroke()
    }
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 375)
    g.addColorStop(0, '#062838e6')
    g.addColorStop(0.8, '#034564c0')
    g.addColorStop(0.98, '#1a638ada')
    g.addColorStop(1, '#18567c00')
    c.fillStyle = g
    c.fillRect(-384, -384, 768, 768)
    for (const r of [82, 164, 246]) arc(r, 0, turn, 2.5, '#419dc6')
    for (const r of [312, 347, 358]) arc(r, 0, turn, r === 347 ? 5 : 2, r === 347 ? blue : '#418fb8')
    arc(363, Math.PI * 1.42, Math.PI * 1.58, 8, warm)
    const sweep = (time * 0.64) % turn
    arc(317, sweep - 0.8, sweep, 3, '#dbfdff')
    for (let i = 0; i < 120; i++) {
      this.stroke(-1.5, -341, 3, i % 5 ? 9 : 21, '#91e6ff')
      if (i % 15 === 0) this.stroke(-1, -312, 2, 287, '#56badd80')
      c.rotate(turn / 120)
    }

    const range = Math.max(12, Math.ceil(s.spec.range / 10) * 10)
    this.text(range + ' KM', 0, -360, 20, white, 'center')
    local.setFromEuler(new Euler(s.pitch, s.yaw, s.roll, 'YXZ')).invert()
    // Logarithmic compression leaves the close escort visible at long range.
    const radial = 291 / Math.log1p(range)
    for (const p of sim.ships) {
      if (!p.alive || p === s || p === target) continue
      contact.set(p.x - s.x, p.y - s.y, p.z - s.z)
      const d = contact.length()
      if (d > range || d < 0.0001) continue
      contact.applyQuaternion(local)
      const scale = (radial * Math.log1p(d)) / d
      const r = p.spec.length > 0.75 ? 5 : 2.8
      this.stroke(
        contact.x * scale - r,
        contact.z * scale - r,
        r * 2,
        r * 2,
        p.side === s.side ? '#8bf8ff' : '#ff6a49',
      )
    }
    if (target) {
      contact.set(target.x - s.x, target.y - s.y, target.z - s.z).applyQuaternion(local)
      const d = Math.max(0.001, contact.length())
      contact.multiplyScalar(Math.min(291, radial * Math.log1p(d)) / d)
      c.save()
      c.translate(contact.x, contact.z)
      c.rotate(Math.PI / 4)
      this.stroke(-6, -6, 12, 12, white)
      c.lineWidth = 6
      c.strokeStyle = coral
      c.strokeRect(-16, -16, 32, 32)
      c.restore()
    }
    this.stroke(-128, 159, 256, 70, '#021b2ee0')
    this.text(sim.alive[s.side] + ' LINKED', 0, 185, 25, blue, 'center')
    this.text(sim.alive[1 - s.side] + ' HOSTILE', 0, 215, 25, '#ff8c72', 'center')
    c.beginPath()
    c.moveTo(0, -21)
    c.lineTo(14, 18)
    c.lineTo(0, 10)
    c.lineTo(-14, 18)
    c.closePath()
    c.fillStyle = white
    c.fill()
  }
  update(s: Ship, sim: Simulation, time: number) {
    if (this.ship === s && this.sim === sim && time >= this.lastTime && time - this.lastTime < 0.1) return
    if (this.ship !== s || time < this.lastTime) this.traces = []
    this.ship = s
    this.sim = sim
    this.lastTime = time
    const t = sim.ships[s.target]?.alive ? sim.ships[s.target] : undefined
    const hull = fraction(s.hull, s.spec.hull),
      shield = fraction(s.barrier, s.spec.barrier)
    const course = (-s.yaw * 360) / turn
    const faction = s.spec.faction
    const c = this.ctx
    c.clearRect(0, 0, width, height)
    this.region('scope', () => this.radar(s, sim, t, time))
    this.region('condition', () => {
      this.screenTitle('01  /  Integrity', s.power + ' power', blue)
      const stats = [
        ['Barrier', shield, blue],
        ['Armour', fraction(s.armor, s.spec.armor), warm],
        ['Hull', hull, hull < 0.35 ? coral : white],
      ] as const
      for (const [i, [name, n, color]] of stats.entries()) {
        this.text(name, 18, 93 + i * 49, 26, white)
        this.gauge(147, 73 + i * 49, 252, n, color, 22, 20)
        this.text(percent(n), 492, 94 + i * 49, 29, color, 'right')
      }
      this.text(s.order, 492, 240, 22, blue, 'right')
    })
    this.region('nav', () => {
      this.screenTitle('02  /  Flight', bearing(course) + '°', warm)
      this.text(speed(s).toFixed(2), 18, 117, 66)
      this.text('km/s', 192, 116, 27, blue)
      this.text('Pitch', 490, 81, 21, dim, 'right')
      this.text(Math.round((s.pitch * 360) / turn) + '°', 490, 119, 35, white, 'right')
      this.gauge(20, 137, 472, fraction(speed(s), s.spec.speed), blue, 42, 14)
      this.text('Heat', 18, 201, 26, white)
      this.gauge(115, 182, 284, s.heat, s.heat > 0.8 ? coral : warm, 24, 20)
      this.text(percent(s.heat), 492, 202, 28, warm, 'right')
      this.text('Drive telemetry', 492, 241, 20, dim, 'right')
    })
    this.region('tracking', () => {
      this.screenTitle('03  /  Tracking', t ? 'Locked' : 'Scanning', t ? warm : blue)
      this.text(t?.name ?? 'No contact', 18, 98, 39, white, 'left', 474)
      if (t) {
        this.text(Math.hypot(s.x - t.x, s.y - t.y, s.z - t.z).toFixed(2) + ' km', 18, 147, 32, warm)
        this.gauge(18, 166, 474, fraction(t.hull, t.spec.hull), coral, 36, 24)
      }
      this.text(s.cooldown <= 0 ? 'Ready' : s.cooldown.toFixed(1) + ' s', 492, 240, 24, white, 'right')
    })
    this.traces.push([shield, hull, fraction(speed(s), s.spec.speed), s.heat])
    if (this.traces.length > 95) this.traces.shift()
    this.region('telemetry', () => {
      this.stroke(0, 0, 256, 128, '#071a2b')
      this.text('Telemetry', 9, 21, 16, blue)
      this.stroke(8, 30, 240, 1, dim)
      for (const value of [0, 1, 2, 3]) {
        const color = [blue, white, warm, coral][value]
        this.text(['KB', 'HP', 'V', 'T'][value], 12, 51 + value * 22, 13, color)
        this.stroke(45, 50 + value * 22, 192, 1, '#245974')
        c.beginPath()
        for (let n = 0; n < this.traces.length; n++) {
          const x = 236 - 2 * (this.traces.length - 1 - n)
          c.lineTo(x, 53 + value * 22 - 14 * this.traces[n][value])
        }
        c.lineWidth = 2
        c.strokeStyle = color
        c.stroke()
      }
    })
    this.region('signals', () => {
      this.stroke(0, 0, 256, 128, '#191926')
      this.text('Operation', 9, 20, 15, warm)
      this.text(sim.config.scenario, 245, 20, 15, white, 'right')
      const max = Math.max(...sim.alive, 1)
      for (const other of [0, 1]) {
        const count = sim.alive[other === 0 ? s.side : 1 - s.side]
        const color = other === 0 ? blue : coral
        this.text(other === 0 ? 'Allied' : 'Hostile', 12, 49 + other * 46, 16, color)
        this.text(String(count), 245, 49 + other * 46, 19, white, 'right')
        this.gauge(12, 56 + other * 46, 234, count / max, color, 20, 11)
      }
    })
    this.region('flight', () => {
      this.stroke(0, 0, 256, 128, '#071a2b')
      this.text('Attitude', 10, 19, 14, blue)
      this.text('Yaw', 164, 49, 13, dim)
      this.text('Pitch', 164, 76, 13, dim)
      this.text('Roll', 164, 103, 13, dim)
      this.text(bearing(course) + '°', 247, 49, 14, white, 'right')
      this.text(Math.round((s.pitch * 360) / turn) + '°', 247, 76, 14, white, 'right')
      this.text(Math.round((s.roll * 360) / turn) + '°', 247, 103, 14, white, 'right')
      c.translate(84, 72)
      c.beginPath()
      c.arc(0, 0, 47, 0, turn)
      c.clip()
      this.stroke(-48, -48, 96, 96, '#107aab')
      c.save()
      c.rotate(s.roll)
      const line = s.pitch * 30
      this.stroke(-72, line, 144, 128, '#5a3425')
      this.stroke(-72, line, 144, 2, white)
      for (let i = -2; i <= 2; i++) if (i) this.stroke(-12, line + i * 13, 24, 1, white)
      c.restore()
      this.stroke(-40, -2, 27, 4, warm)
      this.stroke(13, -2, 27, 4, warm)
      this.stroke(-2, -2, 4, 4, warm)
    })
    this.region('power', () => {
      this.stroke(0, 0, 256, 128, '#1c1d2d')
      this.text('Power', 12, 22, 16, warm)
      this.text(s.power, 244, 22, 15, white, 'right')
      this.text('Heat', 12, 53, 15, dim)
      this.text(percent(s.heat), 244, 53, 17, white, 'right')
      this.gauge(12, 61, 232, s.heat, coral)
      this.text('Recharge', 12, 95, 15, dim)
      this.text(s.cooldown <= 0 ? 'Ready' : s.cooldown.toFixed(1) + ' s', 244, 95, 17, white, 'right')
      this.gauge(12, 104, 232, 1 - fraction(s.cooldown, s.spec.cooldown), warm)
    })
    this.region('title', () => {
      this.text(s.name, 640, 73, 74, white, 'center', 1170)
      this.text(faction + '   /   ' + s.spec.name, 640, 119, 34, blue, 'center', 1160)
    })
    this.region('compass', () => {
      c.shadowColor = '#051328'
      c.shadowBlur = 4
      for (let i = Math.floor(course) - 64; i < course + 64; i++) {
        const x = 640 + (i - course) * 10
        this.stroke(x, 36, 2, i % 5 === 0 ? 27 : 13, '#d0efffcc')
        if (i % 10 === 0 && Math.abs(x - 640) > 70) this.text(bearing(i), x, 96, 27, '#d8f5ff', 'center')
      }
      this.stroke(572, 25, 136, 78, '#031723bc')
      this.stroke(572, 25, 136, 4, warm)
      this.text(bearing(course), 640, 83, 46, white, 'center')
    })
    this.map.needsUpdate = true
  }
}
