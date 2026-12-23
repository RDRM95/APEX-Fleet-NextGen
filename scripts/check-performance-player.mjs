// Smoke-test the extracted player, with no dev server or update service.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium, expect } from '@playwright/test';

const url = 'http://127.0.0.1:5195/?profile=local-gpu';
const manifest = JSON.parse(await readFile('windows-build/game.json', 'utf8'));
assert.equal(manifest.channel, 'atlas-performance');
if (process.env.GITHUB_SHA) assert.equal(manifest.source, process.env.GITHUB_SHA);
for (let i = 0; i < 60; i++) {
  const res = await fetch(url, { method: 'HEAD' }).catch(() => undefined);
  if (res?.ok) {
    assert.equal(res.headers.get('x-apex-channel'), manifest.channel);
    assert.equal(res.headers.get('x-apex-source'), manifest.source);
    break;
  }
  if (i === 59) throw Error('The packaged performance player did not start');
  await wait(500);
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url, { timeout: 90000 });
  await expect(page.locator('[data-atlas-edition]')).toContainText('Build P' + manifest.sequence, { timeout: 90000 });
  await page.locator('[data-menu="custom-battle"]').click();
  await page.locator('[data-action="preset-four-fleets"]').click();
  await expect(page.locator('[data-action="deployment-count"]')).toContainText('12,351 vessels');
  await expect(page.locator('[data-action="fleet-summary"]')).toContainText('5,000 FIGHTERS');
  if (process.env.APEX_SCREENSHOT) await page.screenshot({ path: process.env.APEX_SCREENSHOT });
  assert.deepEqual(errors, []);
  console.log('Windows performance player P' + manifest.sequence, manifest.source, 'verified on port 5195');
} finally {
  await browser.close();
}
