// The selected source and test trees at 0fd2f9b were checked against
// RDRM95/reaperwarCodexBuild@edd906838759c17e68e02791430a5a91085547ba.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

// Accept Windows checkouts while retaining every other whitespace difference.
const read = relative => readFileSync(new URL(relative, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const hash = content => createHash('sha256').update(content).digest('hex')
const manifest = read('./parity.sha256')
if (hash(manifest) !== '04ec405d62a82a36e5a1ad4505895e509c779f11721a0868169f8a181ac14b1f') {
  throw new Error('The original parity manifest changed. Restore scripts/parity.sha256 before checking the remaster.')
}

const entries = manifest.trimEnd().split('\n')
// Keep the upstream manifest intact. The only intentional revisions to those
// files are the canon target/convoy logic (dd49768) and clearance grid (9aa3dcf).
// Both further edits and a silent reversion to the baseline must fail.
const revised = new Map([
  ['src/simulation/ai.ts', 'd8565908eb26163b54a002c2d27f2b069f5d406c5fed79d88054d41c1113b37b'],
  ['src/simulation/battle.ts', 'ed781341db9d9db99c63ef87128e34e7585436a6e65bd2915f08a30692374599'],
  ['src/simulation/separation.ts', '908d3dbff6a5bd43d6614577b1703cd56d9b2154cb1fcfb1a840db059c5d90ac'],
])
let checkedRevisions = 0
let failures = 0
for (const entry of entries) {
  const [expected, path] = entry.split('  ')
  try {
    const revision = revised.get(path)
    if (revision) checkedRevisions++
    if (hash(read('../' + path)) === (revision ?? expected)) continue
    console.error('Changed', path)
  } catch (error) {
    console.error(error.code || 'Unreadable', path)
  }
  failures++
}

if (checkedRevisions !== revised.size) throw Error('A revision is missing from the original manifest.')
if (failures) {
  console.error(`${failures} of ${entries.length} tracked files failed verification.`)
  process.exitCode = 1
} else {
  console.log(`Verified ${entries.length - checkedRevisions} files identical to edd9068 and ${checkedRevisions} pinned simulation revisions.`)
}
