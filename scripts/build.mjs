import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const result = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  write: false,
  outdir: 'dist',
  legalComments: 'inline',
  loader: { '.woff2': 'dataurl', '.woff': 'dataurl', '.webp': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
const [js, css] = ['js', 'css'].map((ext) => result.outputFiles.find((f) => f.path.endsWith('.' + ext)).text)
const barlow = 'Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow)'
const credits = {
  '@fontsource/barlow': barlow,
  '@fontsource/barlow-condensed': barlow,
  '@fontsource/ibm-plex-mono': 'Copyright 2017 IBM Corp. All rights reserved.',
}
const licenses = await Promise.all(
  ['fflate', 'three', '@fontsource/barlow', '@fontsource/barlow-condensed', '@fontsource/ibm-plex-mono'].map(
    async (pkg) =>
      [pkg, credits[pkg], await readFile('node_modules/' + pkg + '/LICENSE', 'utf8')]
        .filter(Boolean)
        .join('\n'),
  ),
)
let html = (await readFile('index.html', 'utf8'))
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script type="module".*?<\/script>/,
    () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
html += '\n<!--\n' + licenses.join('\n').replaceAll('--', '—') + '\n-->\n'
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', html)
console.log('Standalone file built. ' + Buffer.byteLength(html) + ' bytes')
