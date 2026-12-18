// Reproduce the three opening shots from the same models used on the field.
// node scripts/operations-art.mjs [width] [earth|palaven|thessia]
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
const width = Number(process.argv[2] || 3840);
const { outputFiles } = await build({
  entryPoints: ['scripts/stage-operation.ts'],
  bundle: true,
  loader: { '.jpg': 'dataurl' },
  write: false,
  platform: 'browser',
  target: 'es2022',
});
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_EXECUTABLE_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
});
try {
  const page = await browser.newPage({
    viewport: { width, height: Math.round((width * 9) / 16) },
    serviceWorkers: 'block',
  });
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 350));
  });
  await page.route('**/*', (r) => r.abort());
  await page.addScriptTag({ content: outputFiles[0].text });
  for (const scene of ['earth', 'palaven', 'thessia']) {
    if (process.argv[3] && scene !== process.argv[3]) continue;
    const data = await page.evaluate((scene) => window.renderShot(scene), scene);
    if (!data.startsWith('data:image/webp;')) throw new Error('No WebP image');
    await writeFile('src/art/' + scene + '.webp', Buffer.from(data.split(',')[1], 'base64'));
    console.log(scene, width);
  }
} finally {
  await browser.close();
}
