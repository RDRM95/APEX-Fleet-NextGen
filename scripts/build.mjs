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
  loader: { '.woff2': 'dataurl', '.woff': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
const [js, css] = ['js', 'css'].map((ext) => result.outputFiles.find((f) => f.path.endsWith('.' + ext)).text)
const licenses = await Promise.all(
  ['three', '@fontsource/barlow', '@fontsource/barlow-condensed', '@fontsource/ibm-plex-mono'].map(
    async (pkg) => pkg + '\n' + (await readFile('node_modules/' + pkg + '/LICENSE', 'utf8')),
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
