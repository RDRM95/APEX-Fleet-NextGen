import { Quaternion, Vector3, type PerspectiveCamera } from 'three'
import type { EventType, Ship, SimEvent } from './types'
import { Mix } from './sound/mix'

type Feedback = 'select' | 'order' | 'alert' | 'start' | 'pause'
type Voice = { importance: number; level: number; cooldown: number }
const voices: Record<EventType, Voice> = {
  beam: { importance: 1.23, level: 0.165, cooldown: 0.51 },
  bolt: { importance: 0.83, level: 0.19, cooldown: 0.139 },
  rail: { importance: 1.53, level: 0.29, cooldown: 0.61 },
  missile: { importance: 0.66, level: 0.15, cooldown: 0.33 },
  impact: { importance: 0.78, level: 0.14, cooldown: 0.16 },
  shield: { importance: 0.82, level: 0.148, cooldown: 0.235 },
  death: { importance: 1.58, level: 0.31, cooldown: 0.41 },
  launch: { importance: 0.62, level: 0.17, cooldown: 0.69 },
}

const unit = (x: number) => Math.max(0, Math.min(1, x))

/**
 * The sound field is a shipboard sensor interpretation. Its position follows
 * the game camera. The console, bridge and score live independently of it.
 */
export class Sound {
  private ctx?: AudioContext
  private mix?: Mix
  private volume = 0.7
  private music = true
  private position = new Vector3()
  private rotation = new Quaternion()
  private right = new Vector3()
  private forward = new Vector3()
  private ready: Partial<Record<EventType, number>> = {}
  private candidates = new Map<EventType, { event: SimEvent; priority: number; own: boolean }>()
  private budget = 4
  private last = 0
  private tension = 0
  private consoleTime = 0
  private breachTime = 0
  private flybyTime = 0
  private selectTime = 0

  /** Call on a real click or keypress. All controls work before activation. */
  unlock() {
    if (typeof AudioContext === 'undefined') return
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' })
      this.mix = new Mix(this.ctx)
      this.mix.volume(this.volume)
      this.mix.setMusic(this.music)
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {})
  }

  setVolume(value: number) {
    this.volume = Number.isFinite(value) ? unit(value) : 0
    this.mix?.volume(this.volume)
  }

  setMusic(enabled: boolean) {
    this.music = enabled
    this.mix?.setMusic(enabled)
  }

  ui(cue: Feedback) {
    const mix = this.mix
    if (!mix || !this.volume) return
    const now = mix.ctx.currentTime
    switch (cue) {
      case 'select':
        if (now < this.selectTime) return
        this.selectTime = now + 0.065
        mix.play('switch', 0.14, 0, 0.98, 0, 'ui')
        break
      case 'order':
        mix.play('chime', 0.2, 0, 1, 0, 'ui')
        break
      case 'alert':
        mix.play('breach', 0.21, 0, 1.13, 0, 'ui')
        break
      case 'pause':
        mix.play('chime', 0.145, 0, 0.665, 0, 'ui')
        break
      case 'start':
        mix.play('pulse', 0.23, 0, 0.86, 0, 'ui')
        mix.play('chime', 0.19, 0, 0.5, 0, 'ui', 0.035)
        mix.play('chime', 0.14, 0, 0.75, 0, 'ui', 0.152)
        break
    }
  }

  update(
    camera: PerspectiveCamera,
    ship: Ship | undefined,
    events: SimEvent[],
    bridge: boolean,
    paused: boolean,
    dt: number,
  ) {
    const mix = this.mix
    if (!mix || !this.volume) return
    const t = mix.ctx.currentTime
    camera.getWorldPosition(this.position)
    camera.getWorldQuaternion(this.rotation)
    this.right.set(1, 0, 0).applyQuaternion(this.rotation)
    this.forward.set(0, 0, -1).applyQuaternion(this.rotation)

    const focused = ship?.alive ? ship : undefined
    const distance = focused
      ? Math.hypot(focused.x - this.position.x, focused.y - this.position.y, focused.z - this.position.z)
      : Infinity
    const proximity = focused ? 1 / (1 + distance / Math.max(0.5, focused.spec.length * 5)) : 0
    const thrust = focused ? unit(Math.hypot(focused.vx, focused.vy, focused.vz) / focused.spec.speed) : 0
    const danger = !!focused && focused.hull < 0.28 * focused.spec.hull
    this.tension = unit(
      this.tension * Math.exp(-Math.max(0, dt) / 4) + (!paused ? Math.min(0.04 * events.length, 0.28) : 0),
    )
    mix.update(thrust, proximity, bridge && !!focused, paused, this.tension)
    if (paused) return
    if (bridge && focused && t >= this.consoleTime) {
      this.consoleTime = t + 3 + Math.random() * 6 - this.tension * 2.1
      mix.play('switch', 0.054, Math.random() - 0.5, 0.57 + Math.random() * 0.4, 0, 'interior')
    }
    if (bridge && danger && t >= this.breachTime) {
      mix.play('breach', 0.14, -0.3, 0.91, 0, 'interior')
      this.breachTime = t + 5
    }

    // A bounded voice budget prevents massed salvos from stalling the display
    // or producing a solid wall of noise. Refill in wall time even on fast-forward.
    this.budget = Math.min(4, this.budget + Math.max(0, t - this.last) * 14)
    this.last = t
    if (events.length === 0 || this.budget < 1) return
    this.candidates.clear()
    const eye = this.position
    for (const e of events) {
      const contact = e.type === 'impact' || e.type === 'shield' || e.type === 'death'
      const own = (contact ? e.to : e.from) === ship?.id && (bridge || proximity > 0.26)
      if (t < (this.ready[e.type] ?? 0) - (own ? 0.07 : 0)) continue
      const d2 = (eye.x - e.x) ** 2 + (eye.y - e.y) ** 2 + (eye.z - e.z) ** 2
      const priority =
        (voices[e.type].importance * (1 + Math.min(e.size, 2))) / (1 + d2 / 110) + (own ? 5 : 0)
      if (priority > (this.candidates.get(e.type)?.priority ?? 0)) {
        this.candidates.set(e.type, { event: e, priority, own })
      }
    }
    const ranked = [...this.candidates.values()].sort((a, b) => b.priority - a.priority)
    for (const { event: e, own } of ranked) {
      if (this.budget < 1) break
      const x = e.x - eye.x,
        y = e.y - eye.y,
        z = e.z - eye.z
      const d = Math.max(0.001, Math.hypot(x, y, z))
      const pan = own ? 0 : (0.94 * (x * this.right.x + y * this.right.y + z * this.right.z)) / d
      const back = unit(-(x * this.forward.x + y * this.forward.y + z * this.forward.z) / d)
      const depth = own ? 0 : unit(d / (d + 13) + back * 0.24)
      const size = Math.min(1.5, Math.sqrt(e.size))
      const scale = own ? 1.23 : (0.35 + 0.54 * size) * (1 - depth * 0.84)
      const pitch = (1.425 - 0.42 * size) * (0.931 + Math.random() * 0.138)
      const voice = voices[e.type]
      const cue = e.type === 'beam' && e.side === 0 ? 'ribbon' : e.type
      mix.play(
        cue,
        voice.level * scale,
        pan,
        pitch,
        depth,
        own && bridge ? 'interior' : 'field',
        own ? 0 : Math.min(0.14, d * 0.004) + Math.random() * 0.02,
      )
      this.ready[e.type] = t + voice.cooldown
      this.budget--
      // An incoming pass crossing close to the camera gets a moving stereo tail.
      if (this.budget >= 1 && t >= this.flybyTime && (e.type === 'bolt' || e.type === 'missile') && d > 2) {
        const dx = e.end.x - e.x,
          dy = e.end.y - e.y,
          dz = e.end.z - e.z
        const f = unit(-(x * dx + y * dy + z * dz) / Math.max(0.0001, dx * dx + dy * dy + dz * dz))
        const miss = Math.hypot(x + dx * f, y + dy * f, z + dz * f)
        if (miss < 1.5 && f > 0 && f < 1) {
          mix.play('thruster', 0.109 * (1 - miss / 2), pan >= 0 ? 0.88 : -0.88, 1.72, 0, 'field')
          this.flybyTime = t + 1.55
          this.budget--
        }
      }
    }
  }

  dispose() {
    if (this.ctx) void this.ctx.close().catch(() => {})
    this.ctx = undefined
    this.mix = undefined
    this.ready = {}
    this.candidates.clear()
    this.last = this.breachTime = this.consoleTime = this.flybyTime = this.selectTime = 0
    this.tension = 0
    this.budget = 4
  }
}
