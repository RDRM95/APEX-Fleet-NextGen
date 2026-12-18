import assert from 'node:assert/strict'
import { openGame } from './browser.mjs'
const { p, browser, snap, next } = await openGame(3840, 2160, { stepped: true })
try {
  const check = async () => {
    const pixels = await p.locator('#space').evaluate((c) => {
      const gl = c.getContext('webgl2')
      return [gl.drawingBufferWidth, gl.drawingBufferHeight]
    })
    assert.deepEqual(pixels, [3840, 2160])
  }
  await check()
  await p.locator('[data-action=deploy]').evaluate((b) => b.click())
  await p.keyboard.press('h')
  await next()
  await next(240)
  await next(245)
  await check()
  await snap('flight-4k')
  await p.keyboard.press('3')
  await next(210)
  await check()
  await snap('bridge-4k')
} finally {
  await browser.close()
}
