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
// The upstream manifest remains intact. Pin each deliberate simulation
// revision independently, including the worker clock and spatial changes.
// Both further edits and a silent reversion to the baseline must fail.
const revised = new Map([
  ['src/simulation/ai.ts', '5210e0f61b29e025e3c4ff90ab0c03a64dade41e1563c08be1e9d9ea3ebd3023'],
  ['src/simulation/battle.ts', '4c82f665abbbef230fe6f439a58dbef0972dc8d8098ca27ce7b2fe30bede1dd3'],
  ['src/simulation/fireControl.ts', '9cb612c9b482db59b55fa2e5dda31a70347a79f463c7df53ddf19f2c75f5699f'],
  ['src/simulation/projectileBroadphase.ts', 'd712f782befbd74b644f53f65e9d8c70de9e633c1d9afc804f3484fcecb3136d'],
  ['src/simulation/remoteBattle.ts', 'cc7e2f3e42f3e2516472771a001aee50a4eb0441fefe623b8222e8ea4afe9693'],
  ['src/simulation/separation.ts', '3389b630fae45249241084e86111419a37849c6c1fcc077117112e06e3a87b02'],
  ['src/simulation/simWorker.ts', '14c47c2b999303ce2edc9a4cf4de243a076fefe081330852b2af287e04fc55ea'],
  ['src/simulation/simWorkerCore.ts', '1d136394aa255a7e00d4953dc5d9b2b7f4566315278cde6cb1ced248e5508562'],
  ['src/simulation/snapshot.ts', 'fc65e3f32fb0752910cc95768971cfd280281bfc3dc39e87a5870149db112ee5'],
  ['src/simulation/weaponTargetField.ts', '01306aa3fdd5d2abf58aa59ed439a1b64f990ace103a07af6e173adfe4212463'],
])
// Changes to the crossover catalogue, roster, mission registration and callsigns.
const convergence = new Map([
  ['src/data/crossover.ts', '3de518da44cf60286ad7fc462e0f6c54efe054d2821bc131fcd20ea574fbe545'],
  ['src/data/factions.ts', '290cac00e41be4a612bbbec2a65b07ac90e8fd6cb6cea736f0bb071a06fb28ea'],
  ['src/data/types.ts', '5be894dd82398d755c4d24d6e183bf67ee4eef8333ec5842789dddc2c18f6578'],
  ['src/rendering/ships/index.ts', 'eba5ac9e77d6fa90d1c5dd2b5113fae355198ec63469b06aca47b4845d256a78'],
  ['src/scenarios/index.ts', 'f321c7eb47d6b588dd0636aa0849a7a3c400b1c3f26895e4ddb46b2b4af03ad2'],
  ['src/simulation/shipNames.ts', '40e4c0283d6f958eacb6cb6a15badb7c3f1dc1967a6b48cfb13b31324088bef6'],
  ['src/timelines/presets.ts', 'a4e12f29c68e9a74330cb39e7b793d81891e65277d56b282236a484b4e2f3073'],
  ['tests/crossover-catalogue.test.ts', '3e7f147e07a2e27944a9b6791bddde6860444663ed1926e190b43b1f1df1a625'],
  ['tests/faction-theme.test.ts', '9934e773eed0db0437868402ed9611fe1c95bdeec61e451b5b07a690a9177cb6'],
])
// Pin the V3 hull program key and the four-seed cruiser rate fixture.
const visualTests = new Map([
  ['tests/destruction.test.ts', '391cbd2f2536f41408511239b58dc502e3ea6c9384a78696eb52783af07e6aff'],
  ['tests/combat-engagement.test.ts', '47b7b4ac998729c1414f134e60987faf6abe90e8978a2a0ed9910ec08ed5b6ab'],
])
let checkedRevisions = 0
let failures = 0
for (const entry of entries) {
  const [expected, path] = entry.split('  ')
  try {
    const revision = visualTests.get(path) ?? revised.get(path) ?? convergence.get(path)
    if (revision) checkedRevisions++
    if (hash(read('../' + path)) === (revision ?? expected)) continue
    console.error('Changed', path)
  } catch (error) {
    console.error(error.code || 'Unreadable', path)
  }
  failures++
}

if (checkedRevisions !== visualTests.size + revised.size + convergence.size) throw Error('A revision is missing from the original manifest.')
if (failures) {
  console.error(`${failures} of ${entries.length} tracked files failed verification.`)
  process.exitCode = 1
} else {
  console.log(`Verified ${entries.length - checkedRevisions} files identical to edd9068 with ${revised.size} pinned simulation revisions and ${convergence.size} pinned Convergence revisions and two pinned test revisions.`)
}
