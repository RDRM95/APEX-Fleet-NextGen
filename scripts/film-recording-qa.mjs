/**
 * Run node scripts/film-recording-qa.mjs after npm ci and npx playwright install chromium.
 * Set CHROMIUM_EXECUTABLE_PATH to test a local browser build. The take and
 * download are temporary. No audio input, desktop capture or server is used.
 */
import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export { FilmRecorder } from './src/ui/director/recorder';
      export { audio } from './src/audio/engine';`,
  },
  target: 'es2022', platform: 'browser', bundle: true, write: false, format: 'iife', globalName: 'studio',
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--autoplay-policy=no-user-gesture-required'],
});
try {
  const page = await browser.newPage({ acceptDownloads: true });
  page.setDefaultTimeout(60_000);
  page.on('console', message => { if (message.type() === 'info') console.log(message.text()); });
  await page.setContent(`<canvas width="640" height="360"></canvas>
    <button style="position:absolute;top:1px;left:1px;width:90px;height:48px;background:lime">Start</button><input type="file">`);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(async () => {
    const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
    const { FilmRecorder, audio } = window.studio;
    // Match a running game: submit at least one painted frame before the
    // first user gesture, including on a busy software compositor.
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = 'red';
      ctx.fillRect(0, 0, 640, 360);
      await new Promise(requestAnimationFrame);
    }
    const film = new FilmRecorder(canvas, message => console.info(message));
    window.result = [];
    document.querySelector('button').onclick = () => {
      // A green DOM layer covers the corner of the render surface. It
      // should never appear in the film, even when it has keyboard focus.
      audio.init();
      audio.startAmbience();
      const start = performance.now();
      const draw = () => {
        const t = performance.now() - start;
        ctx.fillStyle = t < 1400 ? 'red' : 'blue';
        ctx.fillRect(0, 0, 640, 360);
        ctx.fillStyle = 'white';
        ctx.fillRect(120 + .1 * t, 220, 24, 32);
        if (t < 3100) requestAnimationFrame(draw);
        else { window.result.push(film.elapsed); film.stop(); }
      };
      window.result.push(film.start());
      draw();
      setTimeout(() => audio.play('ma_large', 0, .9, -.8), 1100);
    };
  });
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('button').click()]);
  assert.match(file.suggestedFilename(), /^APEX-Fleet-.*\.(webm|mp4)$/);
  const [started, elapsed] = await page.evaluate(() => window.result);
  assert.ok(started && elapsed >= 2.5);
  await page.locator('input').setInputFiles({
    name: file.suggestedFilename(), buffer: await readFile(await file.path()),
    mimeType: file.suggestedFilename().endsWith('.mp4') ? 'video/mp4' : 'video/webm',
  });
  const playback = await page.evaluate(async () => {
    const film = document.querySelector('input').files[0];
    const v = document.createElement('video'), sample = document.createElement('canvas').getContext('2d');
    const rgb = () => { sample.drawImage(v, 12, 12, 4, 4, 0, 0, 1, 1); return [...sample.getImageData(0, 0, 1, 1).data]; };
    v.src = URL.createObjectURL(film);
    v.muted = true;
    await v.play();
    await new Promise(resolve => setTimeout(resolve, 320));
    const first = rgb();
    const seeked = new Promise(resolve => v.addEventListener('seeked', resolve, { once: true }));
    v.currentTime = 1.95;
    await seeked;
    const last = rgb();
    const sound = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await film.arrayBuffer());
    const rms = (a, b) => {
      const part = sound.getChannelData(0).subarray(a * sound.sampleRate, b * sound.sampleRate);
      return Math.sqrt(part.reduce((sum, x) => sum + x * x, 0) / part.length);
    };
    URL.revokeObjectURL(v.src);
    return { width: v.videoWidth, height: v.videoHeight, duration: v.duration, first, last,
      channels: sound.numberOfChannels, music: rms(.45, .95), action: rms(1.12, 1.8) };
  });
  console.log(file.suggestedFilename(), playback);
  assert.equal(playback.width, 640);
  assert.equal(playback.height, 360);
  assert.ok(Math.abs(playback.duration - elapsed) < .5);
  assert.ok(playback.first[0] > 150 && playback.first[1] < 65);
  assert.ok(playback.last[2] > 150 && playback.last[1] < 65);
  assert.equal(playback.channels, 2);
  assert.ok(playback.music > .0001 && playback.action > .0001);
} finally {
  await browser.close();
}
