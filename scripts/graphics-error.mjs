// Build first. GAME_HTML overrides the local dist/index.html under test.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const html = await readFile(process.env.GAME_HTML || 'dist/index.html')
const url = 'http://127.0.0.1:3107/'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    process.env.CHROME_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  headless: true,
})
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  const errors = []
  // A caught renderer diagnostic is expected. Uncaught errors fail the test.
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.route('**/*', (route) => {
    const req = route.request()
    if (req.url() === url && req.isNavigationRequest())
      return route.fulfill({ body: html, contentType: 'text/html' })
    errors.push('Unexpected request: ' + req.url())
    return route.abort()
  })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    window.deniedContexts = 0
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') {
        window.deniedContexts++
        return null
      }
      return original.call(this, type, ...args)
    }
  })
  await page.goto(url)
  const panel = page.locator('#loading').filter({ hasText: /(?:chrome|edge):\/\/gpu/i })
  await panel.waitFor({ state: 'visible', timeout: 15000 })
  const message = await panel.innerText()
  assert.ok(await page.evaluate(() => window.deniedContexts > 0), 'No WebGL 2 request was denied')
  assert.match(message, /webgl\s*2/i)
  assert.match(message, /unavailable|not available|disabled|blocked|needs?|requir|failed|could not|cannot|can['’]t|couldn['’]t|unable/i)
  assert.match(message, /(?:chrome|edge):\/\/gpu/i)
  assert.deepEqual(errors, [])
  console.log('WebGL 2 denial displayed recovery instructions:', message)
} finally {
  await browser.close()
}
