import { Vector3, type Matrix4 } from 'three'
import type { SimEvent } from './types'

// The plot uses the same event stream as the 3D effects. Limit simultaneous
// trails so a heavy volley cannot obscure every contact on the chart.
export class Traces {
  private a = new Vector3()
  private b = new Vector3()
  private list: { start: number; event: SimEvent }[] = []
  private last = 0
  draw(g: CanvasRenderingContext2D, m: Matrix4, events: SimEvent[], clock: number) {
    if (clock < this.last || clock - this.last > 1) this.list.length = 0
    this.last = clock
    const list = this.list
    let n = 0
    for (const p of list) if (clock - p.start < (p.event.type === 'death' ? 0.8 : 0.25)) list[n++] = p
    list.length = n
    for (const event of events) {
      if (
        event.type === 'death' ||
        (list.length < 110 &&
          (event.type === 'rail' ||
            event.type === 'beam' ||
            event.type === 'bolt' ||
            event.type === 'missile'))
      )
        list.push({ event, start: clock })
    }
    if (list.length > 160) list.splice(0, list.length - 160)
    const w = innerWidth / 2,
      h = innerHeight / 2
    g.save()
    for (const { start, event } of list) {
      const a = this.a.copy(event).applyMatrix4(m)
      if (a.z < -1 || a.z > 1) continue
      const death = event.type === 'death'
      const t = (clock - start) / (death ? 0.8 : 0.25)
      g.lineWidth = death ? 2 : event.type === 'rail' ? 1.6 : 1
      g.strokeStyle = death ? '#ffc373' : event.side ? '#ff7566' : '#73e3ff'
      g.globalAlpha = (1 - t) * (death ? 0.92 : 0.58)
      g.beginPath()
      const x = (1 + a.x) * w,
        y = (1 - a.y) * h
      if (death) g.arc(x, y, 2 + t * 14, 0, Math.PI * 2)
      else {
        const b = this.b.copy(event.end).applyMatrix4(m)
        if (b.z < -1 || b.z > 1 || Math.abs(a.x) > 5 || Math.abs(b.x) > 5) continue
        const vx = (b.x - a.x) * w,
          vy = (a.y - b.y) * h,
          beam = event.type === 'beam'
        const u = beam ? 0 : Math.max(0, t - 0.16),
          v = beam ? 1 : t
        g.moveTo(x + u * vx, y + u * vy)
        g.lineTo(x + v * vx, y + v * vy)
      }
      g.stroke()
    }
    g.restore()
  }
}
