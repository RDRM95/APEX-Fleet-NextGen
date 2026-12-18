// Render a first frame from each live theatre for startup and slow systems.
// Run from the repository root. The isolated page contains only the stage.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
const code = await build({
  stdin: {
    contents: `
      import { Stage } from './src/stage'
      const canvas = document.createElement('canvas')
      const stage = new Stage(canvas)
      stage.resize('native')
      window.renderOrbit = scene => {
        stage.showcase(0,scene,null)
        return canvas.toDataURL('image/webp',.94)
      }
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    process.env.CHROME_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' })
  await page.route('**/*', (r) => r.abort())
  await page.addScriptTag({ content: code.outputFiles[0].text })
  for (const region of ['sol', 'palaven', 'veil']) {
    const data = await page.evaluate((s) => window.renderOrbit(s), region)
    if (!data.startsWith('data:image/webp;base64,')) throw new Error('WebP unavailable')
    const bytes = Buffer.from(data.split(',')[1], 'base64')
    await writeFile('src/orbits/' + region + '.webp', bytes)
    console.log(region, bytes.length)
  }
} finally {
  await browser.close()
}
