import type { EventType } from '../types'

/** Short, original mono instruments. Frequency sweeps use phase accumulation so
 * varying pitch never introduces phase discontinuities. These are built once per
 * mix, not once per firing ship. All amplitudes are linear. */
export type Cue = EventType | 'ribbon' | 'thruster' | 'breach' | 'chime' | 'switch' | 'pulse'
const rate = 24000
const tau = 2 * Math.PI

function stream(seed: number) {
  let s = seed
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return s / 0x80000000
  }
}

class Instrument {
  data: Float32Array
  random = stream(199489)
  constructor(duration: number) {
    this.data = new Float32Array(Math.ceil(rate * duration))
  }

  /** Exponentially settling chirp with an optional inharmonic FM sideband.
   * Attack and decay are measured in seconds. */
  tone(at: number, duration: number, hz: number, end: number, amp: number,
       attack = .003, decay = duration / 5, fm = 0, ratio = 1.414) {
    const start = Math.round(at * rate)
    const n = Math.min(Math.round(duration * rate), this.data.length - start)
    const settle = Math.exp(-5 / n)
    const fade = Math.exp(-1 / (rate * decay))
    let delta = hz - end, phase = 0, env = 1
    for (let i = 0; i < n; i++) {
      phase += (end + delta) * tau / rate
      const shape = Math.min(1, i / (attack * rate), (n - i) / (rate * .016))
      const side = fm ? Math.sin(phase * ratio) * fm * env : 0
      this.data[start+i] += amp * env * shape * Math.sin(phase + side)
      delta *= settle
      env *= fade
    }
  }

  /** A band of turbulence, formed by the difference of two one-pole filters.
   * The compensation keeps sub rumbles audible at a low cutoff. */
  wind(at: number, duration: number, low: number, high: number, amp: number,
       attack = .004, decay = duration / 5) {
    const start = Math.round(at * rate)
    const n = Math.min(Math.round(duration * rate), this.data.length - start)
    const a = 1 - Math.exp(-tau * low / rate)
    const b = 1 - Math.exp(-tau * high / rate)
    const fade = Math.exp(-1 / (rate * decay))
    let slow = 0, fast = 0, env = amp / Math.sqrt(b)
    for (let i = 0; i < n; i++) {
      const v = this.random()
      slow += (v - slow) * a
      fast += (v - fast) * b
      const shape = Math.min(1, i / (attack * rate), (n - i) / (rate * .016))
      this.data[start+i] += (fast - slow) * env * shape
      env *= fade
    }
  }
}

const durations: Record<Cue,number> = {
  bolt: .54, rail: 1.75, beam: 1.46, missile: 1.15, impact: .6, shield: .92,
  death: 2.8, launch: 1.38, ribbon: .87, thruster: 1.85, breach: .9, chime: .45, switch: .16, pulse: .9
}

export function instrument(ctx: BaseAudioContext, cue: Cue): AudioBuffer {
  const s = new Instrument(durations[cue])
  switch (cue) {
    case 'bolt':
      s.tone(0, .34, 355, 58, .56, .002, .073, .58)
      s.tone(.014, .51, 108, 48, .44)
      s.wind(0, .136, 1250, 8800, .69, .0008)
      s.wind(.012, .43, 70, 700, .66)
      s.tone(.005, .27, 1778, 400, .13)
      break
    case 'rail':
      s.tone(0, .145, 130, 920, .17, .114, .35, 1.8)
      s.wind(0, .148, 600, 7900, .5, .114, .3)
      s.wind(.12, .165, 1250, 8500, .95, .001)
      s.wind(.132, .95, 100, 2000, .86)
      s.tone(.12, .6, 290, 38, .83, .001, .105, .56)
      s.tone(.18, 1.35, 81, 36, .66, .026)
      for (const hz of [443, 673, 1050, 1789]) {
        s.tone(.14, 1.61, hz * 1.26, hz, .078, .01, .36)
      }
      break
    case 'beam':
      // The voice of the Harvest is a pair of descending, drifting reeds.
      for (const hz of [57, 57.9, 85.5]) {
        s.tone(0, 1.4, hz * 1.62, hz, .35, .091, .43, 3, 1.998)
      }
      s.tone(.032, .6, 730, 115, .18, .041, .29, 1.45)
      s.wind(.026, .25, 560, 5250, .44)
      s.wind(.09, 1.35, 170, 1050, .39, .116, .54)
      break
    case 'ribbon':
      s.tone(.005, .61, 108, 84, .51, .011, .23)
      s.wind(0, .84, 900, 5100, .63, .044, .26)
      s.tone(.02, .68, 364, 139, .32, .032, .26, 1.14, 3.03)
      s.tone(.028, .58, 1764, 923, .11, .06, .22)
      break
    case 'missile':
      s.wind(0, .18, 120, 2200, .83)
      s.tone(0, .32, 220, 70, .56)
      s.tone(.078, .49, 166, 790, .14, .096)
      s.wind(.05, 1.08, 90, 1500, .68, .13, .26)
      break
    case 'impact':
      s.wind(0, .085, 900, 7200, .78, .0006)
      s.tone(0, .32, 145, 52, .57)
      s.wind(.006, .34, 67, 680, .78)
      for (const hz of [245, 496, 831, 1360]) {
        s.tone(.002, .57, hz * 1.07, hz, .12, .001, .11, .4)
      }
      break
    case 'shield':
      s.tone(0, .56, 163, 63, .52)
      s.tone(.01, .54, 318, 804, .19, .008, .12, 1.82)
      s.wind(.005, .45, 730, 6100, .65)
      for (let i = 0; i < 6; ++i) {
        const hz = 1439 + 610 * s.random()
        s.tone(.027 * i, .74, hz * 1.04, hz, .047, .032)
      }
      break
    case 'death':
      s.tone(0, .68, 210, 38, .66, .004, .167, .5)
      s.wind(0, .22, 560, 7400, .81, .001)
      s.wind(.012, 1.33, 104, 1300, .82)
      s.wind(.023, 2.73, 27, 166, 1.23, .068, .64)
      s.tone(.14, 1.36, 64, 29, .42, .028)
      for (let i = 0; i < 22; i++) {
        const t = .08 + Math.pow(.5 + .5 * s.random(), 2) * 1.76
        s.wind(t, .1, 480, 6300, .4 * (1 - t / 2), .001)
        s.tone(t, .25, 380 + s.random() * 213, 68, .14)
      }
      break
    case 'launch':
      s.wind(0, 1.3, 170, 2600, .87, .24, .4)
      s.tone(.008, 1.16, 90, 331, .29, .19, .37, 1.57)
      s.tone(.128, 1.23, 520, 112, .31, .145)
      break
    case 'thruster':
      // A distant flyby. Its pan sweeps across the listener during playback.
      s.wind(.02, 1.82, 50, 1650, 1.03, .75, 1.3)
      s.tone(.09, 1.68, 179, 71, .52, .65, 1.02, 1.64)
      s.tone(.21, 1.43, 739, 301, .164, .5, .9)
      break
    case 'breach':
      for (const i of [0,.36]) {
        s.tone(i, .47, 247, 246, .26, .036, .18, 1.22, 2)
        s.tone(i, .47, 372, 369, .2, .036, .18)
      }
      break
    case 'chime':
      s.tone(0, .23, 739, 739, .32)
      s.tone(.056, .35, 1108, 1108, .24)
      s.wind(0, .071, 1700, 6600, .15)
      break
    case 'switch':
      s.wind(0, .052, 1560, 8300, .37, .001)
      s.tone(0, .149, 980, 932, .27, .001)
      break
    case 'pulse':
      s.tone(0, .89, 133, 55, .67, .006, .154)
      s.wind(0, .58, 135, 600, .39)
  }
  const buffer = ctx.createBuffer(1, s.data.length, rate)
  const out = buffer.getChannelData(0)
  for (let i = 0; i < out.length; ++i) out[i] = Math.tanh(s.data[i])
  return buffer
}

/** A decorrelated stereo tail with discrete early reflections and dark decay.
 * Normalize by energy here so WebAudio's convolution gain isn't sample-rate dependent. */
export function reflection(ctx: BaseAudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate
  const ir = ctx.createBuffer(2, Math.ceil(sampleRate * 1.85), sampleRate)
  const random = stream(2811)
  for (let side = 0; side < 2; side++) {
    const d = ir.getChannelData(side)
    let last = 0, energy = 0, envelope = 1
    const decay = Math.exp(-3.4 / sampleRate)
    for (let i = Math.floor(.036 * sampleRate); i < d.length; ++i) {
      last += (random() - last) * .29
      d[i] = last * envelope
      envelope *= decay
      energy += d[i] * d[i]
    }
    const gain = .86 / Math.sqrt(energy)
    for (let i = 0; i < d.length; i++) d[i] *= gain
    d[Math.floor((.017 + side * .009) * sampleRate)] = .29
    d[Math.floor((.049 - side * .015) * sampleRate)] = -.18
  }
  return ir
}

export function air(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(2, rate * 3, rate)
  const random = stream(813)
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side)
    for (let i = 0; i < data.length; i++) data[i] = random()
  }
  return buffer
}
