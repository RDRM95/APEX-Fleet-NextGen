import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { openGame } from './browser.mjs'
const { p, browser, snap, next, check: verify } = await openGame(3840, 2160, { stepped: true })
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
  // A 2160p export from a lower resolution must restore the previous buffer.
  await p.setViewportSize({ width: 1280, height: 720 })
  await next()
  await p.waitForFunction(() => document.querySelector('#space').width === 1280, null, { polling: 100 })
  const capture = p.waitForEvent('download')
  await p.keyboard.press('p')
  await next()
  const file = await capture
  assert.match(file.suggestedFilename(), /^APEX-\d+\.png$/)
  const png = await readFile(await file.path())
  assert.equal(png.readUInt32BE(0), 0x89504e47)
  assert.equal(png.readUInt32BE(16), 3840)
  assert.equal(png.readUInt32BE(20), 2160)
  await next()
  assert.equal(await p.locator('#space').evaluate((c) => c.width), 1280)
  await verify()
  console.log('2160p PNG download verified, previous resolution restored')
} finally {
  await browser.close()
}
