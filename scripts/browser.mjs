import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { readFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

export async function openGame(width, height, { stepped = false, software = true } = {}) {
  const executablePath =
    process.env.CHROMIUM_PATH ||
    process.env.CHROME_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      ...(software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []),
      ...(process.env.CPU_COMPOSITOR === '1' ? ['--disable-gpu-compositing'] : []),
    ],
  })
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  const failures = [],
    requests = []
  p.on('pageerror', (e) => {
    failures.push(String(e))
    console.error(e)
  })
  p.on('console', (msg) => {
    if (msg.type() === 'error') {
      failures.push(msg.text())
      console.log(msg.text().slice(0, 700))
    }
  })
  p.setDefaultTimeout(90000)
  await mkdir('artifacts', { recursive: true })
  if (stepped) {
    // Only the functional suite controls frame timing. No game state is exposed or modified.
    await p.addInitScript(() => {
      let callbacks = [],
        t = 1000
      window.requestAnimationFrame = (f) => callbacks.push(f)
      window.advanceFrame = (ms) => {
        const waiting = callbacks
        callbacks = []
        t += ms
        waiting.forEach((f) => f(t))
      }
    })
  }
  const file = process.env.GAME_HTML || 'dist/index.html'
  const url = process.env.TEST_FILE === '1' ? pathToFileURL(file).href : 'http://127.0.0.1:3107/'
  const html = await readFile(file, 'utf8')
  await p.route('**/*', (r) => {
    if (r.request().url() === url)
      return url.startsWith('file:') ? r.continue() : r.fulfill({ body: html, contentType: 'text/html' })
    requests.push(r.request().url())
    return r.abort()
  })
  const next = (ms = 150) => p.evaluate((t) => window.advanceFrame(t), ms)
  const check = async () => {
    assert.deepEqual(failures, [])
    assert.deepEqual(requests, [])
    assert.equal(await p.locator('#space').evaluate((c) => c.getContext('webgl2').isContextLost()), false)
  }
  const snap = async (name) => {
    await check()
    await p.screenshot({ path: 'artifacts/' + name + '.png' })
    console.log('Captured ' + name)
  }
  try {
    await p.goto(url)
    if (stepped) {
      await next()
      await next()
    }
    await p.locator('#loading').waitFor({ state: 'detached' })
    await p.evaluate(() => document.fonts.ready)
    await check()
  } catch (e) {
    await browser.close()
    throw e
  }
  return { p, browser, snap, next, check }
}
