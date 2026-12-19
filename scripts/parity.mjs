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
// The independent Atlas fork changes geometry, fleet rendering and the
// matching assertions. Keep its hashes separate from both previous layers.
const atlas = new Map([
  ['src/rendering/ships/asari.ts', '083428399369adb2cd5f595a44bd373fa7fe0c96e8f10a9af7c863bed4cda9ad'],
  ['src/rendering/ships/auHumanity.ts', '36052c77cce56ac114dae9a05d6759209236bde1277edb01202ab42764029753'],
  ['src/rendering/ships/crossover.ts', 'bddc2ce8740ea41a2b7da79c0b5ecbd123d2863f90b3626cca2873ce0cf535bb'],
  ['src/rendering/ships/expansion.ts', 'fdc051a98e8bab6fe9ab505f670a0c9d9af540a1aa8418cb50936769727776ab'],
  ['src/rendering/ships/geth.ts', '46a805bccbe86f0b609aeaa7158524aaea382d5ee933941ae79014080fff0ee0'],
  ['src/rendering/ships/halo.ts', '60f77e5c41775a20be8ec4080e94ed357d7078bb671f5acdd257769856baab9e'],
  ['src/rendering/ships/haloCovenant.ts', '2603f69c2caa920bf3a32c0f4b7f5b5058b3263579ba24f232dc3ad9bf5ff7a9'],
  ['src/rendering/ships/haloUnsc.ts', '96ed836cd4da27f96ec0e86a7688ff50949945fdecc5ca0ef6f87b8b21b8fcc5'],
  ['src/rendering/ships/humanLine.ts', '3be344105f4faf060384b9f32744c48b707b775e458104d75301874190202cf3'],
  ['src/rendering/ships/oculus.ts', '318802b4535a88ce4668692ca0d0c670387c9f6ce86b41fc09060c7018fcb60b'],
  ['src/rendering/ships/quarian.ts', '37fbdd46aff5254c2419b24aa8a865a97b370ea3a2cc77527130ebc98b8c45ed'],
  ['src/rendering/ships/reaper.ts', '098540e365e1cf4582724b4e5a4818ba21f6db6b9cdd0a07cbabd5759de85c52'],
  ['src/rendering/ships/reaperAuxiliary.ts', '015d088f057da3a0bbf247960050a69f45480725ba308cb22231fba9e40810a2'],
  ['src/rendering/ships/salarian.ts', 'a17c5130b9dc7393003013684f7665c292eb6b82707b7c2c3d8c66a16cfcb989'],
  ['src/rendering/ships/turian.ts', '2132a82146faf515bc4454286ea53e07d851188a25b59a1463b1df8964323dde'],
  ['tests/alliance-hulls.test.ts', '8364c2af5cb4b4068e7c8c6684f91a2c2f401ce5e82c7696b56f03895b9fa7e5'],
  ['tests/apex-dual-omaha.test.ts', '6c0c9e1f98a5d51ec4b5b865ae20376eb3cdaeb91f8e2861988866a5c758a243'],
  ['tests/breakup.test.ts', '5f6894a3dd7ccf7d52c8341d3f4ab1a83b58e7c0cdfd0e5e410ef4c2d0d96783'],
  ['tests/capital-hulls.test.ts', 'a3b46e50798d6e816e96995b1376514adea0cc8238a3ee95e3b4ac11c027b86a'],
  ['tests/hyper-dreadnought.test.ts', '80484a6ae509ba5a582ff414d23886a1e1b830781caf15954165033df36148ed'],
  ['tests/instanced-template-batch.test.ts', '422ab521e044b1cb349ca015bc71994f285f56f8e2133012ca27795b328ef428'],
  ['tests/new-ships-20261207.test.ts', '39be361b3541ab45bf8c3255f23bcc701c9b57609197defe31d9bf07ca047c5d'],
  ['tests/visual-models.test.ts', 'c40c1a7f46647e18067ec5e3a976fd7c567db8313f5510922d23fab7958e2e77'],
])
let checkedRevisions = 0
let failures = 0
for (const entry of entries) {
  const [expected, path] = entry.split('  ')
  try {
    const revision = revised.get(path) ?? convergence.get(path) ?? atlas.get(path)
    if (revision) checkedRevisions++
    if (hash(read('../' + path)) === (revision ?? expected)) continue
    console.error('Changed', path)
  } catch (error) {
    console.error(error.code || 'Unreadable', path)
  }
  failures++
}

if (checkedRevisions !== revised.size + convergence.size + atlas.size) throw Error('A revision is missing from the original manifest.')
if (failures) {
  console.error(`${failures} of ${entries.length} tracked files failed verification.`)
  process.exitCode = 1
} else {
  console.log(`Verified ${entries.length - checkedRevisions} files identical to edd9068 with ${revised.size} pinned simulation revisions, ${convergence.size} Convergence revisions and ${atlas.size} Atlas revisions.`)
}
