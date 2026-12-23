// Publish only the files we play and test. No npm install or Git needed on a player's PC.
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { channel, performanceChannel, digest, validateManifest } from './launcher.mjs';

const out = 'windows-build';
const candidate = process.argv[2] === '--performance';
const source = process.env.GITHUB_SHA || process.argv[candidate ? 3 : 2];
const sequence = Number(process.env.GITHUB_RUN_NUMBER || process.argv[candidate ? 4 : 3]);
const edition = candidate ? performanceChannel : channel;
const label = candidate ? 'P' + sequence : sequence;
const manifest = { format: 1, channel: edition, source, sequence, files: [] };
const index = (await readFile('dist/index.html', 'utf8'))
  .replace(/<meta name="apex-build" content="[^"]+" *\/?>/, "")
  .replace('</title>', ' · Atlas · Build ' + label + '</title>\n    <meta name="apex-build" content="' + label + '">');

async function collect(path = '') {
  for (const entry of await readdir(join('dist', path), { withFileTypes: true })) {
    const key = path + entry.name;
    if (entry.isDirectory()) await collect(key + '/');
    else if (entry.isFile()) {
      const data = key === 'index.html' ? Buffer.from(index) : await readFile(join('dist', key));
      manifest.files.push({ path: key, bytes: data.length, sha256: digest(data) });
    } else throw Error('Unexpected build entry ' + key);
  }
}
await collect();
validateManifest(manifest, edition);

// Require a fresh destination, so files from an older build cannot slip through.
await mkdir(out);
await mkdir(join(out, 'game', 'assets'), { recursive: true });
await mkdir(join(out, 'scripts'));
await mkdir(join(out, 'licenses'));
for (const file of manifest.files) {
  const dest = join(out, 'game', file.path);
  if (file.path === 'index.html') await writeFile(dest, index);
  else await copyFile(join('dist', file.path), dest);
}
await writeFile(join(out, 'game.json'), JSON.stringify(manifest, null, 2) + '\n');
await writeFile(join(out, '.gitattributes'), '* -text\n');
let batch = await readFile('PLAY_APEX_FLEET.cmd', 'utf8');
if (candidate) {
  batch = batch.replace('launcher.mjs %*', 'launcher.mjs --performance')
    .replaceAll('APEX Fleet - Atlas', 'APEX Fleet - Atlas Performance ' + label)
    .replace('atlas-live ZIP', 'performance ZIP');
  if (!batch.includes('launcher.mjs --performance')) throw Error('Missing candidate launch command');
}
await writeFile(join(out, candidate ? 'PLAY_ATLAS_PERFORMANCE.cmd' : 'PLAY_APEX_FLEET.cmd'), batch.replace(/\r?\n/g, '\r\n'));
await copyFile('scripts/launcher.mjs', join(out, 'scripts', 'launcher.mjs'));
const player = candidate ? `# Atlas performance build ${label}

Source revision ${source}. This is a separate test build of Atlas.

Extract the entire ZIP, then run **PLAY_ATLAS_PERFORMANCE.cmd** with Node.js 24 LTS installed.
Keep the terminal open while playing. The browser opens at http://127.0.0.1:5195/?profile=local-gpu.
This copy always runs the files in this folder. Your regular Atlas updater and saves on port 5194 stay separate.

For the large battle, select **Fleet builder → Prime APEX (12,351)**.
For a measured run, open **Settings → Benchmark → Four fleets** and keep the tab visible for one minute.
The simulation pace and frame rate measure different things. A pace of 1× means a second of battle takes a second on screen.

See [map credits](licenses/orbital-maps.md) and the other licences in this folder.
` : await readFile('docs/PLAYER.md', 'utf8');
await writeFile(join(out, 'README.md'), player.replace('(orbital/globes.md)', '(licenses/orbital-maps.md)'));
await copyFile('docs/orbital/globes.md', join(out, 'licenses', 'orbital-maps.md'));
for (const pkg of ['three', '@fontsource/barlow', '@fontsource/barlow-condensed', '@fontsource/ibm-plex-mono']) {
  await copyFile(join('node_modules', pkg, 'LICENSE'), join(out, 'licenses', pkg.split('/').at(-1) + '.txt'));
}
console.log('Packaged ' + manifest.files.length + ' game files for build ' + sequence + ' (' + source + ').');
