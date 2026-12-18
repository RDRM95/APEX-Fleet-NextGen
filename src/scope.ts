import { Vector3 } from 'three'
import type { Stage } from './stage'
import type { Session } from './session'
import type { Vec } from './types'

const heading = new Vector3()
const r = 120
// Horizontal projection relative to the viewer. The sphere of contacts expands
// to the nearest 5 km so that a withdrawal remains discoverable from the line.
export class Scope {
  private ctx: CanvasRenderingContext2D
  private px = 0
  private pz = 0
  private sin = 0
  private cos = 1
  private scale = 1
  private position = new Float32Array(2 * 8192)
  constructor(
    readonly canvas: HTMLCanvasElement,
    software: boolean,
  ) {
    // On software WebGL, request a CPU-backed surface for the chart.
    // Otherwise Chromium may translate every small canvas path to Vulkan.
    this.ctx = canvas.getContext('2d', software ? { willReadFrequently: true } : undefined)!
    canvas.width = canvas.height = 512
    this.ctx.setTransform(2, 0, 0, 2, 256, 256)
  }
  draw(s: Session, stage: Stage) {
    const g = this.ctx
    const at = stage.tactical ? stage.center : s.ship
    this.px = at.x
    this.pz = at.z
    stage.camera.getWorldDirection(heading)
    const norm = Math.hypot(heading.x, heading.z) || 1
    this.sin = -heading.x / norm
    this.cos = -heading.z / norm
    let limit = 400
    for (const u of s.sim.ships) if (u.alive) limit = Math.max(limit, (u.x - at.x) ** 2 + (u.z - at.z) ** 2)
    const range = Math.ceil(Math.sqrt(limit) / 5) * 5
    this.scale = (r - 4) / range
    g.clearRect(-128, -128, 256, 256)
    g.lineWidth = 1.2
    g.strokeStyle = '#81a6c77d'
    g.fillStyle = '#06111dc9'
    g.beginPath()
    g.arc(0, 0, r, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    g.strokeStyle = '#87b1e054'
    for (let i = 1; i <= 3; i++) {
      g.beginPath()
      g.arc(0, 0, (i * r) / 4, 0, Math.PI * 2)
      g.stroke()
    }
    g.beginPath()
    g.moveTo(-r, 0)
    g.lineTo(r, 0)
    g.moveTo(0, -r)
    g.lineTo(0, r)
    g.stroke()
    g.fillStyle = '#98ceff0e'
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, r, -2.1, -1.04)
    g.fill()
    const mass = s.sim.ships.length > 1200
    for (const u of s.sim.ships) {
      if (!u.alive) continue
      const a = (u.x - at.x) * this.scale,
        b = (u.z - at.z) * this.scale
      const x = (this.position[u.id * 2] = a * this.cos - b * this.sin)
      const y = (this.position[u.id * 2 + 1] = a * this.sin + b * this.cos)
      g.fillStyle = s.selection.has(u.id) ? '#ffcf7e' : u.side ? '#fc7775' : '#71cfff'
      const size = mass ? 1.75 : u.wing === 0 ? 5 : u.wing === 4 ? 2.2 : 3.4
      g.fillRect(x - size / 2, y - size / 2, size, size)
    }
    for (const id of [s.focus, s.ship.target]) {
      if (!s.sim.ships[id]?.alive) continue
      g.strokeStyle = id === s.focus ? '#ffbf63' : '#fff'
      g.lineWidth = 1.8
      g.beginPath()
      g.arc(this.position[id * 2], this.position[id * 2 + 1], 7, 0, Math.PI * 2)
      g.stroke()
    }
    g.font = '500 15px "IBM Plex Mono", monospace'
    g.fillStyle = '#e1eeff'
    g.textAlign = 'center'
    g.fillText(range + ' km', 0, 107)
  }
  locate(x: number, y: number, s: Session): { point: Vec; id: number } | null {
    const rect = this.canvas.getBoundingClientRect()
    x = ((x - rect.left) * 256) / rect.width - 128
    y = ((y - rect.top) * 256) / rect.height - 128
    if (x * x + y * y > r * r) return null
    let dist = 9 * 9,
      id = -1
    for (const u of s.sim.ships)
      if (u.alive) {
        const d = (this.position[u.id * 2] - x) ** 2 + (this.position[u.id * 2 + 1] - y) ** 2
        if (d < dist) {
          id = u.id
          dist = d
        }
      }
    return {
      id,
      point: {
        x: this.px + (x * this.cos + y * this.sin) / this.scale,
        y: s.ship.y,
        z: this.pz + (y * this.cos - x * this.sin) / this.scale,
      },
    }
  }
}
