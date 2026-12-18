// End-to-end frame intervals. Use an installed browser and real RAF timestamps,
// independently of the manual frame clock in verify.mjs.
import { openGame } from './browser.mjs'
import { writeFile } from 'node:fs/promises'
const width = Number(process.env.WIDTH || 1280)
const height = Math.round((width * 9) / 16)
const cpuCompositor = process.env.CPU_COMPOSITOR === '1'
const plot = process.argv.includes('--plot')
const frames = Number(process.env.FRAMES || (plot ? 120 : 20))
const { p, browser, check, snap } = await openGame(width, height, { software: !process.env.HARDWARE })
try {
  const details = await p.locator('#space').evaluate((canvas) => {
    const gl = canvas.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      agent: navigator.userAgent,
    }
  })
  console.log(details)
  const click = (id) => p.locator('[data-action="' + id + '"]').evaluate((b) => b.click())
  const capture = async (count, mode) => {
    await p.locator('#count').selectOption(String(count))
    if (plot) await p.locator('#count').blur()
    else await click('deploy')
    await p.keyboard.press(String(mode))
    const label = mode === 6 ? 'Plot' : mode === 1 ? 'Tactical' : 'Follow'
    await p.locator('.battle.' + label).waitFor()
    const result = await p.evaluate(async (frames) => {
      const values = []
      const wait = () => new Promise((resolve) => requestAnimationFrame(() => resolve(performance.now())))
      for (let i = 0; i < 5; i++) await wait()
      const start = document.querySelector('#clock').textContent
      let t = await wait()
      for (let i = 0; i < frames; i++) {
        const now = await wait()
        values.push(now - t)
        t = now
      }
      const sorted = [...values].sort((x, y) => x - y)
      const ms = values.reduce((sum, x) => sum + x, 0)
      const round = (x) => Number(x.toFixed(2))
      return {
        frames,
        start,
        end: document.querySelector('#clock').textContent,
        survivors: [0, 1].map((id) => document.querySelector('#n' + id).textContent),
        elapsedMs: round(ms),
        fps: round((frames * 1000) / ms),
        p50ms: round(sorted[Math.floor(0.5 * frames)]),
        p95ms: round(sorted[Math.ceil(0.95 * frames) - 1]),
        intervalsMs: values.map(round),
      }
    }, frames)
    await check()
    console.log(count, mode, result)
    await p.keyboard.press('Space')
    await p.keyboard.press('h')
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    await snap((plot ? 'plot-' : 'scene-') + count)
    await p.keyboard.press('h')
    await p.keyboard.press('Escape')
    await click('operations')
    return { count, camera: label, ...result }
  }
  const runs = []
  for (const count of (process.env.COUNTS || (plot ? '128,4096,8192' : '128,4096')).split(',').map(Number)) {
    runs.push(await capture(count, plot ? 6 : count > 128 ? 1 : 2))
    await writeFile(
      'artifacts/' + (plot ? 'plot' : 'frames') + (cpuCompositor ? '-cpu' : '') + '.json',
      JSON.stringify(
        {
          details: {
            ...details,
            compositor: cpuCompositor ? 'CPU (--disable-gpu-compositing)' : 'default',
            rendering: plot
              ? 'Canvas 2D projection of the 3D simulation, WebGL inactive during timing'
              : 'WebGL 2',
          },
          method:
            'Five warmup frames then real RAF intervals with native resolution and HUD. Includes simulation, rendering and UI. Headless browser, no manual clock.',
          runs,
        },
        null,
        2,
      ) + '\n',
    )
  }
} finally {
  await browser.close()
}
