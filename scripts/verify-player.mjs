// Use the same extracted HTML a player double-clicks. No local web server.
import assert from 'node:assert/strict'
import { openGame } from './browser.mjs'

process.env.TEST_FILE ??= '1'
const { p, browser, check, next, snap } = await openGame(1280, 720, { stepped: true })
const click = (action) => p.locator('[data-action="' + action + '"]').evaluate((b) => b.click())
try {
  assert.match(await p.title(), /NextGen 1\.1 .* Codex Hulls/)
  await click('shipyard')
  await next()
  assert.equal(await p.locator('#model option').count(), 16)
  await p.locator('#model').selectOption('dreadnought')
  await click('yard-quarter')
  await next()
  await snap('player-yard')
  assert.match(await p.locator('.yard-design').innerText(), /888/)
  await click('yard-bow')
  await next()
  assert.equal(await p.locator('[data-action=yard-bow]').getAttribute('aria-pressed'), 'true')
  await click('yard-expand')
  await click('yard-stern')
  await p.locator('#model').selectOption('fighter')
  await next()
  assert.match(await p.locator('.yard-design').textContent(), /18/)
  await click('yard-expand')
  await click('operations')
  await click('deploy')
  await next()
  await next(230)
  await p.locator('.battle.Follow').waitFor()
  await check()
  console.log('Offline Shipyard, camera presets, model selection and battle passed.')
} finally {
  await browser.close()
}
