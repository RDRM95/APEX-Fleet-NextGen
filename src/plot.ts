import { Matrix4 } from 'three'
import type { Stage } from './stage'
import type { Session } from './session'

const tau = Math.PI * 2
const sine = Float64Array.from({ length: 361 }, (_, i) => Math.sin((i * tau) / 360))
const cosine = Float64Array.from({ length: 361 }, (_, i) => Math.cos((i * tau) / 360))

/** A low-cost chart drawn on the theatre's y=0 datum. Its circles show
 * horizontal distances. A ship above that plane has its own altitude line. */
export class Plot {
  private matrix = new Matrix4()
  private backdrop?: HTMLCanvasElement

  private background(width: number, height: number) {
    const canvas = (this.backdrop ??= document.createElement('canvas'))
    const scale = Math.min(1, 1600 / width, 1000 / height)
    const w = Math.ceil(width * scale),
      h = Math.ceil(height * scale)
    if (canvas.width === w && canvas.height === h && canvas.dataset.ready) return canvas
    canvas.width = w
    canvas.height = h
    const g = canvas.getContext('2d', { alpha: false, willReadFrequently: true })!
    const gradient = g.createRadialGradient(w * 0.52, h * 0.4, 0, w * 0.52, h * 0.4, Math.hypot(w, h) * 0.55)
    gradient.addColorStop(0, '#0d2335')
    gradient.addColorStop(0.54, '#081625')
    gradient.addColorStop(1, '#030914')
    g.fillStyle = gradient
    g.fillRect(0, 0, w, h)
    let seed = 417
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    g.fillStyle = '#b6dfff'
    for (let i = 0; i < (w * h) / 1350; i++) {
      g.globalAlpha = 0.07 + 0.4 * random() ** 4
      const size = 0.65 + random() ** 3
      g.fillRect(random() * w, random() * h, size, size)
    }
    canvas.dataset.ready = '1'
    return canvas
  }

  draw(g: CanvasRenderingContext2D, stage: Stage, s: Session, extra: number): void {
    const width = innerWidth,
      height = innerHeight
    if (!width || !height) return
    g.save()
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
    g.drawImage(this.background(width, height), 0, 0, width, height)
    if (!stage.showGrid) {
      g.restore()
      return
    }

    const camera = stage.camera
    const m = this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements
    const near = Math.max(camera.near, stage.distance * 0.02)
    const w = width * 0.5,
      h = height * 0.5
    const depth = (x: number, z: number) => m[3] * x + m[11] * z + m[15]
    const px = (x: number, z: number, d: number) => (1 + (m[0] * x + m[8] * z + m[12]) / d) * w
    const py = (x: number, z: number, d: number) => (1 - (m[1] * x + m[9] * z + m[13]) / d) * h

    // Clip in homogeneous depth before dividing. Bounds rejection keeps long
    // off-screen grid lines and partially visible circles cheap at high zoom.
    const line = (x: number, z: number, u: number, v: number) => {
      let a = depth(x, z),
        b = depth(u, v)
      if (a < near && b < near) return
      if (a < near) {
        const t = (near - a) / (b - a)
        x += (u - x) * t
        z += (v - z) * t
        a = near
      } else if (b < near) {
        const t = (near - b) / (a - b)
        u += (x - u) * t
        v += (z - v) * t
        b = near
      }
      const x1 = px(x, z, a),
        x2 = px(u, v, b)
      if ((x1 < 0 && x2 < 0) || (x1 > width && x2 > width)) return
      const y1 = py(x, z, a),
        y2 = py(u, v, b)
      if ((y1 < 0 && y2 < 0) || (y1 > height && y2 > height)) return
      g.moveTo(x1, y1)
      g.lineTo(x2, y2)
    }

    // Snap the chart to metric 1 / 2 / 5 intervals independent of the focus.
    const focal = h * camera.projectionMatrix.elements[5]
    const ideal = Math.max(0.005, (62 * stage.distance) / focal)
    const unit = 10 ** Math.floor(Math.log10(ideal))
    const step = unit * (ideal < unit * 1.5 ? 1 : ideal < unit * 3.5 ? 2 : ideal < unit * 7.5 ? 5 : 10)
    const gx = Math.round(stage.center.x / step),
      gz = Math.round(stage.center.z / step)
    const count = Math.min(60, Math.ceil((stage.distance / step) * 1.65))
    g.lineWidth = 1
    g.setLineDash([])
    for (let major = 0; major <= 1; major++) {
      g.strokeStyle = major ? 'rgba(92,166,201,.20)' : 'rgba(97,158,198,.095)'
      g.beginPath()
      for (let k = -count; k <= count; k++) {
        if (((gx + k) % 5 === 0) === !!major)
          line((gx + k) * step, (gz - count) * step, (gx + k) * step, (gz + count) * step)
        if (((gz + k) % 5 === 0) === !!major)
          line((gx - count) * step, (gz + k) * step, (gx + count) * step, (gz + k) * step)
      }
      g.stroke()
    }

    const ship = s.ship
    if (!ship?.alive) {
      g.restore()
      return
    }
    const x = ship.x + ship.vx * extra,
      z = ship.z + ship.vz * extra
    const range = ship.spec.range,
      d = depth(x, z)
    const radius = (range * focal) / Math.max(near, d)
    const color = ship.side ? '255,144,118' : '99,211,243'
    const label = (angle: number, r: number, text: string) => {
      const u = x + sine[angle] * r,
        v = z - cosine[angle] * r
      const distance = depth(u, v)
      if (distance < near) return
      const a = px(u, v, distance),
        b = py(u, v, distance)
      if (a < 70 || b < 64 || a > width - 70 || b > height - 70) return
      const span = text.length * 6.6 + 12
      g.fillStyle = '#081725e6'
      g.fillRect(a - span / 2, b - 8, span, 16)
      g.fillStyle = `rgba(${color},.77)`
      g.fillText(text, a, b)
    }

    if (d + range > near && radius > 12) {
      const increment = radius > 600 ? 1 : radius > 150 ? 3 : 6
      g.font = '500 11px "IBM Plex Mono", monospace'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      for (const fraction of [0.25, 0.5, 0.75, 1]) {
        if (fraction < 1 && (radius < 110 || (radius < 240 && fraction !== 0.5))) continue
        const r = range * fraction
        g.strokeStyle = `rgba(${color},${fraction === 1 ? 0.5 : fraction === 0.5 ? 0.29 : 0.16})`
        g.beginPath()
        for (let i = 0; i < 360; i += increment) {
          const j = i + increment
          line(x + r * sine[i], z - r * cosine[i], x + r * sine[j], z - r * cosine[j])
        }
        g.stroke()
      }
      if (radius > 78) {
        g.strokeStyle = `rgba(${color},.58)`
        g.lineCap = 'round'
        g.beginPath()
        for (let i = 0; i < 360; i += radius > 265 ? 3 : 10) {
          const u = x + range * sine[i],
            v = z - range * cosine[i]
          const length = Math.min(range * 0.09, (Math.max(0, depth(u, v)) / focal) * (i % 30 ? 1 : 8))
          line(u, v, u + length * sine[i], v - length * cosine[i])
        }
        g.stroke()
        if (radius > 230 && Math.abs(camera.position.y) > stage.distance * 0.22)
          for (const angle of [0, 90, 180, 270])
            label(angle, range * 1.09, String(angle).padStart(3, '0') + '°')
        label(315, range, 'RNG  ' + range + ' KM')
        if (radius > 255) label(135, range * 0.5, range * 0.5 + ' KM')
      }
    }

    // Project the focus ship's heading onto the horizontal chart datum.
    g.strokeStyle = `rgba(${color},.64)`
    g.setLineDash([2, 5])
    const reach = Math.min(range, stage.distance * 0.36)
    g.beginPath()
    line(x, z, x - reach * Math.sin(ship.yaw), z - reach * Math.cos(ship.yaw))
    g.stroke()
    g.restore()
  }
}
