import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

// Bundle the real modules into a blank document. No server, device or game
// data required. Chromium's audio graph does the DSP, including convolution.
const bundle = await build({
  stdin: {
    contents: `
      import { Sound } from './src/sound'
      import { Battle, DT } from './src/sim'
      import { Mix } from './src/sound/mix'
      import { instrument } from './src/sound/synth'
      import { PerspectiveCamera } from 'three'
      Object.assign(window, { Sound, Mix, PerspectiveCamera, instrument, Battle, DT })
    `,
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  bundle: true,
  write: false,
  format: 'iife',
})
const executablePath =
  process.env.CHROMIUM_PATH ||
  process.env.CHROME_PATH ||
  (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setContent('<button>Enable audio</button>')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const { instruments, scenes } = await page.evaluate(async () => {
    function meter(buffer, channel = 0) {
      const data = buffer.getChannelData(channel)
      let power = 0,
        peak = 0,
        dc = 0
      for (let i = 0; i < data.length; i++) {
        const sample = data[i]
        power += sample * sample
        peak = Math.max(peak, Math.abs(sample))
        dc += sample
      }
      return { peak, rms: Math.sqrt(power / data.length), dc: dc / data.length }
    }

    const types = ['beam', 'bolt', 'rail', 'missile', 'impact', 'shield', 'death', 'launch']
    const cues = [...types, 'thruster', 'ribbon', 'breach', 'chime', 'switch', 'pulse']
    const scratch = new OfflineAudioContext(2, 44100, 44100)
    const instruments = cues.map((cue) => ({ cue, ...meter(instrument(scratch, cue)) }))
    const ship = {
      alive: true,
      hull: 1000,
      spec: { length: 0.9, hull: 1500, speed: 0.58 },
      vx: 0.5,
      vy: 0.16,
      vz: 0.13,
      x: 0,
      y: 0,
      z: -0.75,
      id: 0,
    }
    const event = (type, x, z = -1, from = 2) => ({
      type,
      from,
      to: from + 1,
      x,
      y: 0,
      z,
      end: { x: -2, y: 0, z: 1 },
      size: 1,
      side: type === 'beam' ? 1 : 0,
    })
    const realContext = window.AudioContext
    const realRandom = Math.random
    const play = Mix.prototype.play

    async function render(mode, seconds, sampleRate) {
      let seed = 12143,
        starts = 0,
        passes = 0
      const ctx = new OfflineAudioContext(2, sampleRate * seconds, sampleRate)
      // Isolated test document. Control the clock and pitch variations so the
      // sample metrics can be compared from run to run.
      window.AudioContext = function () {
        return ctx
      }
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      Mix.prototype.play = function (cue, ...args) {
        starts++
        if (cue === 'thruster') passes++
        play.call(this, cue, ...args)
      }
      const battle =
        mode === 'battle'
          ? new Battle({ count: 192, seed: 47, timeline: 'apex', scenario: 'sol' })
          : undefined
      const sound = new Sound()
      const camera = new PerspectiveCamera()
      sound.setVolume(mode === 'mute' ? 0 : 1)
      sound.setMusic(['score', 'stress', 'toggle'].includes(mode))
      sound.unlock()
      function frame(i) {
        const events = []
        if (battle) {
          while (battle.time + DT / 2 < (i + 1) / 10 && battle.winner === null) {
            battle.step()
            events.push(...battle.events)
          }
          const flagship = battle.ships[0]
          camera.position.set(flagship.x, flagship.y + 0.3, flagship.z + 1)
          sound.update(camera, flagship, events, i >= 50, false, 0.1)
          return
        }
        if (mode === 'right' || mode === 'rotate') {
          if (mode === 'rotate') camera.rotation.y = Math.PI
          if (i === 0) events.push({ ...event('bolt', 3), end: { x: 8, y: 0, z: -2 } })
        }
        if (mode === 'pass' && i === 0) events.push(event('bolt', 3))
        if (mode === 'ui' && i < 5) sound.ui(['select', 'order', 'alert', 'pause', 'start'][i])
        const load = ['stress', 'mute', 'toggle'].includes(mode)
        if (load) {
          for (let k = 0; k < 4096; ++k) {
            events.push(event(types[k % 8], 1.5 - 3 * Math.random(), -0.35 - 7 * Math.random(), k))
          }
        }
        if (mode === 'toggle') {
          if (i === 15) sound.setVolume(0)
          if (i === 20) sound.setMusic(false)
          if (i === 25) sound.setVolume(0.5)
        }
        const bridge = mode === 'bridge' || (mode === 'stress' && i > 30)
        sound.update(
          camera,
          load || bridge ? ship : undefined,
          events,
          bridge,
          mode === 'toggle' && i >= 28,
          0.1,
        )
      }
      frame(0)
      const changes = []
      for (let i = 1; i < seconds * 10; i++) {
        changes.push(
          ctx.suspend(i / 10).then(() => {
            frame(i)
            return ctx.resume()
          }),
        )
      }
      const output = await ctx.startRendering()
      await Promise.all(changes)
      const left = meter(output),
        right = meter(output, 1)
      return {
        mode,
        seconds,
        sampleRate,
        starts,
        passes,
        peak: Math.max(left.peak, right.peak),
        rmsLeft: left.rms,
        rmsRight: right.rms,
      }
    }
    const scenes = {}
    for (const mode of [
      'right',
      'rotate',
      'pass',
      'ui',
      'bridge',
      'score',
      'mute',
      'stress',
      'battle',
      'toggle',
    ]) {
      const seconds = { stress: 10, battle: 10, score: 13, toggle: 5 }[mode] ?? 2
      scenes[mode] = await render(mode, seconds, mode === 'stress' ? 44100 : 48000)
    }
    window.AudioContext = realContext
    Math.random = realRandom
    Mix.prototype.play = play
    return { instruments, scenes }
  })

  console.table(Object.values(scenes))
  for (const { cue, peak, rms, dc } of instruments) {
    assert.ok(peak <= 1 && rms > 0.01 && rms < 0.35 && Math.abs(dc) < 0.01, cue)
  }
  for (const { mode, peak, starts, seconds, rmsLeft, rmsRight } of Object.values(scenes)) {
    assert.ok(peak <= 1 && starts <= 4 + seconds * 15, mode)
    assert.ok(mode === 'mute' ? peak === 0 : rmsLeft > 0 && rmsRight > 0, mode)
  }
  assert.equal(scenes.pass.passes, 1)
  assert.ok(scenes.battle.starts > 10)
  assert.ok(scenes.right.rmsRight > 1.65 * scenes.right.rmsLeft)
  assert.ok(scenes.rotate.rmsLeft > 1.65 * scenes.rotate.rmsRight)

  // Prove real-time contexts work too, and that a second activation can follow disposal.
  await page.evaluate(() => {
    const sound = new Sound()
    window.activations = []
    const NativeContext = window.AudioContext
    window.AudioContext = class extends NativeContext {
      constructor(options) {
        super(options)
        window.activations.push(this)
      }
    }
    document.querySelector('button').onclick = () => {
      sound.dispose()
      sound.unlock()
      sound.ui('start')
    }
  })
  for (const expected of [1, 2]) {
    await page.click('button')
    await page.waitForFunction(
      (n) => window.activations.length === n && window.activations.at(-1).state === 'running',
      expected,
      { timeout: 5000 },
    )
  }
  assert.deepEqual(errors, [])
  console.log(
    `${instruments.length} instruments, ${Object.keys(scenes).length} stereo scenes and two activations passed in Chromium ${browser.version()}`,
  )
} finally {
  await browser.close()
}
