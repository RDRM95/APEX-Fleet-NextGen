import { instrument } from './synth'

const beat = 60 / 72
// Long asymmetric phrases in F# minor, with the fourth held over chord changes.
// Each row holds a foundation, three sustained notes and a glass melody.
const bars = [
  [30, 49, 56, 57, 73, 80, 78],
  [26, 50, 54, 61, 76, 0, 73],
  [33, 49, 52, 59, 0, 71, 73],
  [28, 47, 54, 56, 68, 0, 71],
  [30, 49, 57, 61, 73, 0, 80],
  [35, 47, 54, 57, 81, 78, 0],
  [26, 45, 52, 54, 76, 73, 69],
  [25, 44, 51, 54, 68, 0, 0],
]

/** The transport runs on audio time. Quiet bars continue under the pause menu,
 * and real-time engagement intensity fades in a 3+2+2 percussion figure. */
export class Score {
  private readonly strings: PeriodicWave
  private readonly mallet: PeriodicWave
  private readonly pulse: AudioBuffer
  private readonly accents: GainNode
  private next: number
  private tick = 0
  private lastStrength = -1
  constructor(
    private ctx: BaseAudioContext,
    private bus: GainNode,
  ) {
    const wave = (harmonics: number[]) =>
      ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics))
    this.strings = wave([0, 1, 0.42, 0.19, 0.075, 0.056, 0.029, 0.013])
    this.mallet = wave([0, 1, 0.07, 0, 0.14, 0, 0, 0.023])
    this.pulse = instrument(ctx, 'pulse')
    this.accents = ctx.createGain()
    this.accents.gain.value = 0
    this.accents.connect(bus)
    this.next = ctx.currentTime + 0.02
  }

  private note(at: number, midi: number, duration: number, amplitude: number, pan: number, bell = false) {
    const osc = this.ctx.createOscillator()
    osc.setPeriodicWave(bell ? this.mallet : this.strings)
    osc.frequency.value = 440 * 2 ** ((midi - 69) / 12)
    osc.detune.setValueAtTime(bell ? 2 : pan * 6, at)
    osc.detune.linearRampToValueAtTime(bell ? -2 : -pan * 4, at + duration)
    const gain = this.ctx.createGain()
    const env = gain.gain
    env.setValueAtTime(0, at)
    env.linearRampToValueAtTime(amplitude, at + (bell ? 0.018 : 1.7))
    if (!bell) env.linearRampToValueAtTime(0.83 * amplitude, at + duration - 2.2)
    env.exponentialRampToValueAtTime(0.00001, at + duration)
    const stereo = this.ctx.createStereoPanner()
    stereo.pan.value = pan
    osc.connect(gain).connect(stereo).connect(this.bus)
    osc.start(at)
    osc.stop(at + duration)
  }

  update(strength: number) {
    const now = this.ctx.currentTime
    if (Math.abs(this.lastStrength - strength) > 0.015) {
      this.accents.gain.setTargetAtTime(strength * 0.076, now, 0.48)
      this.lastStrength = strength
    }
    // A background tab may skip hours. Never schedule a backlog.
    if (this.next < now) this.next = now + 0.01
    while (this.next < now + 0.8) {
      const bar = Math.floor(this.tick / 7)
      const chord = bars[bar % bars.length]
      const step = this.tick % 7
      const at = this.next
      if (step === 0) {
        const duration = beat * 7 + 2.79
        this.note(at, chord[0], duration, 0.036, 0)
        this.note(at, chord[1], duration, 0.017, -0.5)
        this.note(at + 0.12, chord[2], duration, 0.015, 0.55)
        this.note(at + 0.25, chord[3], duration, 0.012, -0.2)
        this.note(at + 0.42, chord[3], duration, 0.009, 0.72)
      }
      if (step === 0 || step === 3 || step === 5) {
        const hit = this.ctx.createBufferSource()
        hit.buffer = this.pulse
        hit.playbackRate.value = step === 0 ? 0.84 : 1.17
        hit.connect(this.accents)
        hit.start(at)
        const melody = chord[step === 0 ? 4 : step === 3 ? 5 : 6]
        if (melody) {
          const alternate = bar % (2 * bars.length) >= bars.length
          this.note(at + beat / 2, melody - (alternate ? 12 : 0), 3.8, 0.015, step === 3 ? -0.46 : 0.46, true)
        }
      }
      this.tick++
      this.next += beat
    }
  }
}
