// Cold, real-RAF menu startup. Build first, then node scripts/startup.mjs.
// GAME_HTML overrides dist/index.html. CPU_COMPOSITOR=1 disables GPU compositing.
// Set STARTUP_LIMIT_MS to enforce a local actionability budget on a stable host.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const file = process.env.GAME_HTML || 'dist/index.html'
const html = await readFile(file)
const url = 'http://127.0.0.1:3107/'
const cpu = process.env.CPU_COMPOSITOR === '1'
const software = process.env.HARDWARE_GL !== '1'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    process.env.CHROME_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  headless: true,
  args: [
    ...(software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []),
    ...(cpu ? ['--disable-gpu-compositing'] : []),
  ],
})
try {
  const viewport = { width: 1280, height: 720 }
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/*', (r) => {
    if (r.request().url() === url && r.request().isNavigationRequest())
      return r.fulfill({ body: html, contentType: 'text/html' })
    errors.push('Unexpected request: ' + r.request().url())
    return r.abort()
  })
  await page.addInitScript(() => {
    // Capture the actual DOM event independently from Playwright's polling latency.
    const observer = new MutationObserver((records) => {
      if (!records.some((r) => Array.from(r.removedNodes).some((n) => n.id === 'loading'))) return
      observer.disconnect()
      performance.mark('loaderGone')
      requestAnimationFrame(() => performance.mark('menuFrame'))
    })
    observer.observe(document, { childList: true, subtree: true })
  })
  const start = performance.now()
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.locator('#loading').waitFor({ state: 'detached' })
  const detachedMs = Math.round(performance.now() - start)
  const deploy = page.locator('[data-action=deploy]')
  // Trial waits for visibility, stability, enabled state and unobstructed pointer input.
  await deploy.click({ trial: true })
  const clickableMs = Math.round(performance.now() - start)
  const timings = await page.evaluate(() => {
    const time = (name) => Math.round(performance.getEntriesByName(name)[0]?.startTime) || null
    return {
      loaderGoneMs: time('loaderGone'),
      menuFrameMs: time('menuFrame'),
      firstContentfulPaintMs: time('first-contentful-paint'),
    }
  })
  console.log(
    JSON.stringify({
      file,
      bytes: html.length,
      viewport,
      software,
      cpu,
      detachedMs,
      clickableMs,
      ...timings,
    }),
  )
  assert.deepEqual(errors, [])
  assert.ok(timings.loaderGoneMs && timings.menuFrameMs, 'Missing menu frame following loader removal')
  assert.ok(await page.locator('#ui h1').isVisible(), 'Operation title missing')
  assert.match(await deploy.innerText(), /deploy/i)
  if (process.env.STARTUP_LIMIT_MS)
    assert.ok(clickableMs <= Number(process.env.STARTUP_LIMIT_MS), 'Menu actionability budget exceeded')
} finally {
  await browser.close()
}
