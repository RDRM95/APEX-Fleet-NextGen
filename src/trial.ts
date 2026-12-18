import type { Stage } from './stage'
import type { Session } from './session'

export function frameStats(times: number[]) {
  const sorted = [...times].sort((a, b) => a - b)
  const total = sorted.reduce((a, b) => a + b, 0)
  const percentile = (p: number) => sorted[Math.ceil(p * sorted.length) - 1]
  return { fps: (1000 * times.length) / total, p50: percentile(0.5), p95: percentile(0.95), total }
}

// Measured by the browser's actual animation callbacks, independent of
// simulation speed. No uploads. Use the same saved battle for comparisons.
export class Trial {
  private times: number[] = []
  private draws = 0
  private previous = 0
  private start = 0
  private first = 0
  private wasPaused: boolean
  private renderer: string
  private mode: string
  constructor(
    private s: Session,
    private stage: Stage,
  ) {
    this.wasPaused = s.paused
    s.paused = false
    const gl = stage.renderer.getContext()
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    this.renderer = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    this.mode = stage.mode
  }
  sample(time: number) {
    if (!this.previous) {
      this.start = this.previous = time
      this.first = this.s.sim.time
      return null
    }
    if (time <= this.previous) return null
    this.times.push(time - this.previous)
    this.previous = time
    this.draws += this.stage.renderer.info.render.calls
    if (time - this.start < 15000 && this.s.sim.winner === null) return null
    const { total, fps, p50, p95 } = frameStats(this.times)
    const plot = this.mode === 'Plot'
    const canvas = plot
      ? document.querySelector<HTMLCanvasElement>('#overlay')!
      : this.stage.renderer.domElement
    return {
      resolution: canvas.width + ' × ' + canvas.height,
      profile: plot ? 'Native' : this.stage.quality,
      device: plot ? 'Canvas 2D projection' : this.renderer,
      camera: this.mode,
      milliseconds: total,
      frames: this.times.length,
      fps,
      median: p50,
      p95,
      calls: this.draws / this.times.length,
      count: this.s.sim.ships.length,
      remaining: this.s.sim.alive[0] + this.s.sim.alive[1],
      simSeconds: this.s.sim.time - this.first,
      speed: this.s.speed,
      seed: this.s.sim.config.seed,
      scenario: this.s.sim.config.scenario,
      timeline: this.s.sim.config.timeline,
    }
  }
  remaining() {
    return Math.max(0, 15 - Math.floor((this.previous - this.start) / 1000))
  }
  stop() {
    this.s.paused = this.wasPaused
  }
}
