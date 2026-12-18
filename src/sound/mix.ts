import { air, instrument, reflection, type Cue } from './synth'
import { Score } from './score'

/** Avoid scheduling thousands of redundant automation points on a fast display. */
const target = (param: AudioParam, value: number, t: number, tau = 0.09) =>
  param.setTargetAtTime(value, t, tau)

export class Mix {
  private readonly master: GainNode
  private readonly music: GainNode
  private readonly scene: BiquadFilterNode
  private readonly field: GainNode
  private readonly interior: GainNode
  private readonly output: DynamicsCompressorNode
  private readonly reverb: ConvolverNode
  private readonly sounds = new Map<Cue, AudioBuffer>()
  private readonly score: Score
  private readonly drive: GainNode
  private readonly airFlow: GainNode
  private readonly turbine: OscillatorNode[]
  private readonly airFilter: BiquadFilterNode
  private bedUpdate = -1
  private oldPause = false
  private oldBridge = false
  private musicOn = true
  private lastTension = 0

  constructor(readonly ctx: BaseAudioContext) {
    const bus = (output: AudioNode, gain = 1) => {
      const b = ctx.createGain()
      b.gain.value = gain
      b.connect(output)
      return b
    }
    this.master = bus(ctx.destination, 0)
    this.output = ctx.createDynamicsCompressor()
    this.output.threshold.value = -15
    this.output.knee.value = 12
    this.output.attack.value = 0.002
    this.output.release.value = 0.24
    this.output.ratio.value = 8
    this.output.connect(this.master)
    this.reverb = ctx.createConvolver()
    this.reverb.normalize = false
    this.reverb.buffer = reflection(ctx)
    this.reverb.connect(this.output)
    this.scene = ctx.createBiquadFilter()
    this.scene.frequency.value = 15400
    this.scene.Q.value = -0.5
    this.scene.connect(this.output)
    this.scene.connect(bus(this.reverb, 0.29))
    this.field = bus(this.scene)
    this.music = bus(this.output)
    this.music.connect(bus(this.reverb, 0.48))
    this.score = new Score(ctx, this.music)
    this.interior = bus(this.output)
    this.interior.connect(bus(this.reverb, 0.14))

    // Two contra-rotating turbine tones and a slowly filtered air circuit.
    this.drive = bus(this.interior, 0)
    this.turbine = [1, 0.53, 0.22].map((amount, i) => {
      const osc = ctx.createOscillator()
      osc.frequency.value = [47, 94.36, 187.5][i]
      osc.connect(bus(this.drive, amount))
      osc.start()
      return osc
    })
    const ventilation = ctx.createBufferSource()
    ventilation.buffer = air(ctx)
    ventilation.loop = true
    this.airFilter = ctx.createBiquadFilter()
    this.airFilter.frequency.value = 340
    this.airFilter.Q.value = -4
    this.airFlow = bus(this.interior, 0)
    ventilation.connect(this.airFilter).connect(this.airFlow)
    ventilation.start()
  }

  volume(value: number) {
    target(this.master.gain, value, this.ctx.currentTime, 0.018)
  }

  setMusic(on: boolean) {
    this.musicOn = on
    target(
      this.music.gain,
      on ? (this.oldPause ? 0.36 : 0.8 - 0.25 * this.lastTension) : 0,
      this.ctx.currentTime,
      0.13,
    )
  }

  update(thrust: number, proximity: number, bridge: boolean, paused: boolean, tension: number) {
    const t = this.ctx.currentTime
    if (this.oldPause !== paused) {
      this.oldPause = paused
      target(this.field.gain, paused ? 0 : 1, t, 0.048)
      target(this.interior.gain, paused ? 0 : 1, t, 0.1)
      this.setMusic(this.musicOn)
    } else if (Math.abs(tension - this.lastTension) > 0.045) {
      this.lastTension = tension
      if (this.musicOn && !paused) target(this.music.gain, 0.8 - 0.25 * tension, t, 0.25)
    }
    if (this.oldBridge !== bridge) {
      this.oldBridge = bridge
      target(this.scene.frequency, bridge ? 1350 : 15400, t, 0.14)
    }
    if (this.bedUpdate > t) return
    this.bedUpdate = t + 0.05
    if (this.musicOn) this.score.update(paused ? 0 : tension)
    const power = bridge ? 1 : proximity
    target(this.drive.gain, power * (0.008 + 0.012 * thrust), t, 0.29)
    target(this.airFlow.gain, (bridge ? 0.037 : 0.007 * power) + power * thrust * 0.022, t, 0.23)
    target(this.airFilter.frequency, (bridge ? 760 : 250) + thrust * 380, t, 0.23)
    this.turbine.forEach((osc, i) =>
      target(osc.frequency, [47, 94.36, 187.5][i] * (1 + 0.47 * thrust), t, 0.34),
    )
  }

  /** A stereo image for each selected source, filtered according to depth. */
  play(
    cue: Cue,
    level: number,
    pan: number,
    pitch: number,
    depth: number,
    route: 'ui' | 'interior' | 'field',
    delay = 0,
  ) {
    const ctx = this.ctx
    let sample = this.sounds.get(cue)
    if (!sample) {
      sample = instrument(ctx, cue)
      this.sounds.set(cue, sample)
    }
    const at = ctx.currentTime + delay
    const src = ctx.createBufferSource()
    src.buffer = sample
    src.playbackRate.value = pitch
    const gain = ctx.createGain()
    gain.gain.value = level
    src.connect(gain)
    if (route === 'ui') {
      gain.connect(this.output)
    } else {
      const panner = ctx.createStereoPanner()
      panner.pan.value = pan
      if (cue === 'thruster') {
        panner.pan.setValueAtTime(pan, at)
        panner.pan.linearRampToValueAtTime(-pan, at + sample.duration / pitch)
      }
      if (depth > 0.025) {
        const filter = ctx.createBiquadFilter()
        filter.frequency.value = 1200 + 10500 * (1 - depth) ** 2
        filter.Q.value = -0.6
        gain.connect(filter).connect(panner)
      } else {
        gain.connect(panner)
      }
      panner.connect(route === 'interior' ? this.interior : this.field)
    }
    src.start(at)
  }
}
