import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { zipSync } from 'fflate'

const directory = 'dist/windows'
const archive = 'APEX-Fleet-NextGen-Windows.zip'
await mkdir(directory, { recursive: true })
await copyFile('dist/index.html', directory + '/APEX Fleet.html')
await copyFile('Play.cmd', directory + '/Play.cmd')
const instructions = await readFile('WINDOWS.txt', 'utf8')
await writeFile(directory + '/Read me.txt', instructions.replace(/\r?\n/g, '\r\n'))
const zip = {}
for (const name of ['APEX Fleet.html', 'Read me.txt', 'Play.cmd']) {
  const bytes = await readFile(directory + '/' + name)
  zip[name] = [new Uint8Array(bytes), { mtime: new Date(2026, 0, 1, 0, 0, 0) }]
}
const bytes = zipSync(zip, { level: 9 })
await writeFile('dist/' + archive, bytes)
const result = createHash('sha256').update(bytes).digest('hex') + '  ' + archive + '\n'
await writeFile('dist/SHA256SUMS.txt', result)
console.log(result)
