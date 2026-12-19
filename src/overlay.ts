import { drawingLength } from './codex/catalogue'
import { Vector3, Matrix4, Quaternion } from 'three'
import type { Stage } from './stage'
import type { Session } from './session'
import { Plot } from './plot'
import { Traces } from './traces'
import type { SimEvent, Vec } from './types'
const attitude = new Quaternion(),
  p = new Vector3(),
  proj = new Matrix4()
const amber = '#ffc76e',
  blue = '#6fdcff',
  red = '#ff8072'
export type Box = { x: number; y: number; w: number; h: number }
export class Overlay {
  private chart = new Plot()
  private traces = new Traces()
  ctx: CanvasRenderingContext2D
  box?: Box
  hover = -1
  private x = new Float32Array(8192)
  private y = new Float32Array(8192)
  private radius = new Float32Array(8192)
  constructor(
    private canvas: HTMLCanvasElement,
    software: boolean,
  ) {
    // On software WebGL, request a CPU-backed surface for the chart.
    // Otherwise Chromium may translate every small canvas path to Vulkan.
    this.ctx = canvas.getContext('2d', software ? { willReadFrequently: true } : undefined)!
  }
  resize() {
    this.canvas.width = Math.round(innerWidth * devicePixelRatio)
    this.canvas.height = Math.round(innerHeight * devicePixelRatio)
    this.ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
  }
  clear() {
    this.ctx.clearRect(0, 0, innerWidth, innerHeight)
  }
  pick(s: Session, x: number, y: number, enemy = false) {
    let id = -1,
      score = Infinity
    for (const ship of s.sim.ships) {
      const i = ship.id
      if (!ship.alive || !this.radius[i] || (enemy && ship.side === s.ship.side)) continue
      const d = Math.hypot(x - this.x[i], y - this.y[i])
      if (d < Math.max(13, this.radius[i]) && d < score) {
        score = d
        id = i
      }
    }
    return id
  }
  area(s: Session, box: Box) {
    const { x, y, w, h } = box
    return s.sim.ships
      .filter(
        ({ id, alive, side }) =>
          alive &&
          !side &&
          this.radius[id] &&
          (this.x[id] - x) * (this.x[id] - x - w) <= 0 &&
          (this.y[id] - y) * (this.y[id] - y - h) <= 0,
      )
      .map((s) => s.id)
  }
  paint(s: Session, stage: Stage, extra: number, hidden: boolean, marker: Vec | null, events: SimEvent[]) {
    const g = this.ctx,
      w = innerWidth,
      h = innerHeight,
      c = stage.camera
    const tactical = stage.tactical,
      plot = stage.mode === 'Plot',
      helm = s.helm
    const focal = h * 0.5 * c.projectionMatrix.elements[5]
    this.clear()
    this.radius.fill(0)
    if (stage.mode === 'Director') return
    proj.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    if (plot) {
      this.chart.draw(g, stage, s, extra)
      this.traces.draw(g, proj, events, s.sim.time + extra)
    }
    const n = s.sim.ships.length
    let labels = 0
    g.lineWidth = 1.4
    g.font = '500 12px "IBM Plex Mono",monospace'
    const target = s.sim.ships[helm && s.lock >= 0 ? s.lock : s.ship.target]
    for (const u of s.sim.ships) {
      if (!u.alive || (u.id === s.focus && (stage.mode === 'Bridge' || stage.mode === 'Follow'))) continue
      const i = u.id
      p.set(u.x + extra * u.vx, u.y + extra * u.vy, u.z + extra * u.vz).applyMatrix4(proj)
      if (p.z > 1 || p.z < -1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) continue
      const x = (this.x[i] = ((p.x + 1) * w) / 2),
        y = (this.y[i] = ((1 - p.y) * h) / 2)
      const r = (this.radius[i] = Math.max(
        3,
        (drawingLength(u.kind) * focal * 0.5) / c.position.distanceTo(u),
      ))
      const selected = s.selection.has(i),
        primary = i === s.focus || i === this.hover || u === target
      if ((!plot && hidden) || (!primary && !tactical)) continue
      const color = selected ? amber : u.side ? red : blue
      if (plot) {
        // Distant craft remain individually pickable. For larger ships plot
        // their true elevation and project a short vector along the bow.
        if (!primary && n > 900 && (!selected || s.selection.size > 300)) {
          const d = u.wing === 0 ? 3.5 : u.wing === 4 ? 1.55 : 2.4
          if (g.fillStyle !== color) g.fillStyle = color
          g.fillRect(x - d / 2, y - d / 2, d, d)
          continue
        }
        if (stage.showGrid && (primary || n < 310 || selected)) {
          p.set(u.x + u.vx * extra, 0, u.z + u.vz * extra).applyMatrix4(proj)
          if (p.z <= 1 && p.z >= -1) {
            const a = (p.x + 1) * w * 0.5,
              b = (1 - p.y) * h * 0.5
            g.strokeStyle = color + (primary ? 'a9' : '48')
            g.lineWidth = 1
            g.beginPath()
            g.moveTo(x, y)
            g.lineTo(a, b)
            g.stroke()
            g.fillStyle = color + '87'
            g.fillRect(a - 1, b - 1, 2, 2)
          }
        }
        const size = primary ? 8 : u.wing === 0 ? 6.5 : u.wing === 4 ? 2.3 : 4.4
        p.set(0, 0, -0.08).applyQuaternion(stage.attitude(u, attitude)).add(u)
        p.x += u.vx * extra
        p.y += u.vy * extra
        p.z += u.vz * extra
        p.applyMatrix4(proj)
        const a = (p.x + 1) * w * 0.5 - x,
          b = (1 - p.y) * h * 0.5 - y
        const length = Math.hypot(a, b)
        const dx = length > 1e-7 ? (size * a) / length : 0,
          dy = length > 1e-7 ? (size * b) / length : -size
        g.fillStyle = color
        g.beginPath()
        g.moveTo(x + dx * 1.45, y + dy * 1.45)
        g.lineTo(x - dx * 0.8 - dy * 0.74, y - dy * 0.8 + dx * 0.74)
        g.lineTo(x - dx * 0.46, y - dy * 0.46)
        g.lineTo(x - dx * 0.8 + dy * 0.74, y - dy * 0.8 - dx * 0.74)
        g.closePath()
        g.fill()
        if (!primary || hidden) continue
        g.lineWidth = 1.4
      }
      g.strokeStyle = g.fillStyle = color
      const scale = primary
        ? plot
          ? 15
          : Math.max(10, Math.min(r + 4, 38))
        : selected
          ? 5
          : n > 900
            ? 1.5
            : u.wing === 4
              ? 2
              : 3.5
      if (scale < 3) {
        g.fillRect(x - scale / 2, y - scale / 2, scale, scale)
        continue
      }
      if (!primary && r > 14 && !selected) continue
      g.beginPath()
      if (u.side) {
        g.moveTo(x - scale, y)
        g.lineTo(x, y - scale)
        g.lineTo(x + scale, y)
        g.lineTo(x, y + scale)
        g.closePath()
      } else if (primary || selected) {
        for (const j of [-1, 1])
          for (const k of [-1, 1]) {
            g.moveTo(x + j * scale * 0.44, y + k * scale)
            g.lineTo(x + j * scale, y + k * scale)
            g.lineTo(x + j * scale, y + k * scale * 0.44)
          }
      } else {
        g.moveTo(x - scale, y + scale)
        g.lineTo(x, y - scale)
        g.lineTo(x + scale, y + scale)
      }
      g.stroke()
      if (primary && labels++ < 4) {
        const txt =
          u.name +
          (plot
            ? '  Y ' + (u.y >= 0 ? '+' : '') + u.y.toFixed(1)
            : '  ' + c.position.distanceTo(u).toFixed(1)) +
          ' km'
        const len = g.measureText(txt).width
        const lx = Math.max(4, Math.min(w - len - 12, x + scale + 4))
        g.fillStyle = '#040b15d9'
        g.fillRect(lx, y - 16, len + 10, 23)
        g.fillStyle = color
        g.fillText(txt, lx + 5, y - 1)
        g.fillRect(lx, y + 5, len * Math.max(0, u.hull / u.spec.hull), 2)
      }
    }
    if (hidden) return
    if (helm) {
      p.set(0, 0, -1)
        .applyQuaternion(stage.attitude(s.ship, attitude))
        .multiplyScalar(100)
        .add(c.position)
        .applyMatrix4(proj)
      if (p.z <= 1) {
        g.strokeStyle = amber
        g.beginPath()
        const x = w * (1 + p.x) * 0.5,
          y = h * (1 - p.y) * 0.5
        g.arc(x, y, 12, 0, Math.PI * 2)
        g.moveTo(x - 24, y)
        g.lineTo(x - 6, y)
        g.moveTo(x + 24, y)
        g.lineTo(x + 6, y)
        g.stroke()
      }
    }
    if (tactical) {
      const dest = marker ?? s.ship.point
      if (dest) {
        p.copy(dest).applyMatrix4(proj)
        const x = (p.x + 1) * w * 0.5,
          y = (1 - p.y) * h * 0.5
        if (p.z <= 1) {
          g.strokeStyle = g.fillStyle = amber
          if (this.radius[s.focus]) {
            g.setLineDash([4, 5])
            g.beginPath()
            g.moveTo(this.x[s.focus], this.y[s.focus])
            g.lineTo(x, y)
            g.stroke()
            g.setLineDash([])
          }
          g.beginPath()
          g.arc(x, y, 9, 0, Math.PI * 2)
          g.stroke()
          g.fillText('Y ' + dest.y.toFixed(1) + ' km', x + 13, y + 14)
        }
      }
      if (this.box) {
        const { x, y, w, h } = this.box
        g.fillStyle = '#6edfff27'
        g.strokeStyle = blue
        g.fillRect(x, y, w, h)
        g.strokeRect(x, y, w, h)
      }
    }
  }
}
