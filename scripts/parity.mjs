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
  ['src/simulation/ai.ts', '81ca5ecf2f340ac2392eb989686abe64bc7434b6b15eb4e528e1590a6fbcf0dc'],
  ['src/simulation/battle.ts', '521a6e263651bfa8767732afa7193733e9b079c4d24e1e7cdeda31cbb658e26c'],
  ['src/simulation/fireControl.ts', '9cb612c9b482db59b55fa2e5dda31a70347a79f463c7df53ddf19f2c75f5699f'],
  ['src/simulation/projectileBroadphase.ts', 'd712f782befbd74b644f53f65e9d8c70de9e633c1d9afc804f3484fcecb3136d'],
  ['src/simulation/remoteBattle.ts', 'ce7f0571ce76776dc576f421b0d56b6ce2acbe946212e4c81a8eb88f77cfda32'],
  ['src/simulation/separation.ts', '2c5a27a82a0c899c11863e85dc294cf9c3152b72782a31bd77f633ccfe728555'],
  ['src/simulation/simWorker.ts', '14c47c2b999303ce2edc9a4cf4de243a076fefe081330852b2af287e04fc55ea'],
  ['src/simulation/simWorkerCore.ts', '1d136394aa255a7e00d4953dc5d9b2b7f4566315278cde6cb1ced248e5508562'],
  ['src/simulation/snapshot.ts', '7d787813533a8eeaf08b7cafa2c200b83c5aa438234fe4170a6fde9c4158e556'],
  ['src/simulation/weaponTargetField.ts', '01306aa3fdd5d2abf58aa59ed439a1b64f990ace103a07af6e173adfe4212463'],
])
// Changes to the crossover catalogue, roster, mission registration and callsigns.
const convergence = new Map([
  ['src/data/crossover.ts', '3de518da44cf60286ad7fc462e0f6c54efe054d2821bc131fcd20ea574fbe545'],
  ['src/data/factions.ts', '290cac00e41be4a612bbbec2a65b07ac90e8fd6cb6cea736f0bb071a06fb28ea'],
  ['src/data/types.ts', '5be894dd82398d755c4d24d6e183bf67ee4eef8333ec5842789dddc2c18f6578'],
  ['src/rendering/ships/index.ts', '050ea9874dbf0fb12abfdd8b18cedc5daef0c069cc36a25d9dfc128d160ef654'],
  ['src/scenarios/index.ts', '35f21cd1e478f408deb362ab71155a27de4935283809cb71f00cfc751c4ba600'],
  ['src/simulation/shipNames.ts', '4d711130201a3bc953b03b82ae19f1b7bc2a12141175737995b7cb40cda2edbb'],
  ['src/timelines/presets.ts', 'a4e12f29c68e9a74330cb39e7b793d81891e65277d56b282236a484b4e2f3073'],
  ['tests/crossover-catalogue.test.ts', '3e7f147e07a2e27944a9b6791bddde6860444663ed1926e190b43b1f1df1a625'],
  ['tests/faction-theme.test.ts', '9934e773eed0db0437868402ed9611fe1c95bdeec61e451b5b07a690a9177cb6'],
])
// Atlas also changes geometry, fleet rendering, deployment, seed controls and tests.
const atlas = new Map([
  ['e2e/clean-interface.spec.ts', '8bca5e6b350bcee224cdf91441832abbd46468486f3b098071259ba36b22b185'],
  ['src/simulation/motion.ts', 'cff5685817bbb835b1bb8986fcd5bc1554e224936bab5f072f4227880b1ac498'],
  ['src/rendering/ships/cerberus.ts', 'f7aab9ddedbc7b5fb62b19f1a57929bd56f5a62e715927c66655c069edc41d1e'],
  ['src/rendering/ships/alliance.ts', '56b2ff4c232a5f50ef869abec78e7d3d1e170e68d957a224f150eb19ab2b4d95'],
  ['src/campaign/engine.ts', 'd6c43b99adaab7ec27b6f0fb8063f5b5379cfb305c5af8eb491ddeb70ca9153c'],
  // Preserve both the 400-second attrition verdict and the later end by elimination.
  ['tests/nuclear-battery.test.ts', 'c51bc50d74652efdd346ec7737f2595e8c98e9539a46837686bb9c2b8305d212'],
  ['tests/visual-weight.test.ts', '7ff181d97e9694c482fe9df25d37d63d3514add56b4d5835ef9eea0444ab74f7'],
  ['tests/snapshot-mirror.test.ts', 'd7661aa62776a337e16c06a6ec4dfbe87ea1c7cd1dc7095e13cffe836eeb8389'],
  ['tests/ship-reference.test.ts', '6b16d011c91cc0de08ae6cddfd675a79484cbb6038f744acb485732d62e26ce5'],
  ['tests/reaper-carapace.test.ts', '359ce0bbe5587e74fa4b763011aa4ad5465999fb6261031c2fcb419eef6fb766'],
  ['tests/reaper-capital-barrier.test.ts', '9d6593478f4ed8a0b7f1e9672890da43061104c6e1e38ad5514cdf7a98604ad1'],
  ['tests/opening-volley.test.ts', '282c2f9564365f789a95ae1682b8a8c0dd59267ba08a89266811a042c6655cbd'],
  ['tests/fighter-wings.test.ts', '67352afd8b30d4b32a0ed7c396ef32039a9389a9edb64375ceea233a83668dc6'],
  ['tests/destruction.test.ts', 'f848fb0c902e8d1ade6db1f313d70d0ef397c8e6fd25d43482746bf1d25c9d68'],
  ['tests/damage.test.ts', '8fe42b14473d124fa0bf102d4f435e42cf7c1b409803a44db2975a2e6955f8c6'],
  ['tests/custom.test.ts', '40d53b7e48a7854e429a4a44f9c0185fb665f300f56c1484383e5206bc8d71e9'],
  ['tests/combat-engagement.test.ts', '094f977788d9425e233969598afc410990b85a5a05a026736525b5cb19adb821'],
  ['tests/cerberus-expansion.test.ts', '86850b294dec2415559c765b6475b2cfdf2fbc47a3da731f251890cf77788004'],
  ['src/timelines/rules.ts', 'bcd73bf2fc12d9c56211ddde8ba2ffb859b7c6a85bdf66cf4f2b1433eecd0974'],
  ['src/simulation/quickBattle.ts', '714565ec07cb3b9124ce755042d5bf6c5ac639d7b5c2d9a3750ff53ab61affad'],
  ['src/simulation/impactGeometry.ts', 'd64ab093e75b1a4a35b1bbf1b3da69b69839df130f682f4415efa8d84f9556fc'],
  ['src/simulation/damage.ts', 'a6a5eec7d2d678a8263785a17ce9315a823e01994a3622a9c017da1e603fecc5'],
  ['src/simulation/battleLike.ts', '96a5a0a304218aa6ff93e2e6b12926d7bad178b083ee665f15bfb18f345c5565'],
  ['src/references/shipQA.ts', 'a1fa73e05233995d73ae52eb8509604497a0a4bc83fa3a69fa145602d44c8950'],
  ['src/references/ShipReferenceRegistry.ts', '69d19de1994de6f273aef2e30c8a00dcb661109fc4e0a3e02ce7788518d662a2'],
  ['src/references/ShipReferenceInspector.ts', '312fdf60a593cf4f7afa3fc5ae19a361a3cadf1cc93400796af17b614b46033e'],
  ['src/data/weapons.ts', 'e7a35eeec91c2ee5ec9185023d418bd67440a6295046069ea0f7814975c3e902'],
  ['src/data/ships.ts', '6b491a1de4aa349c6cc988ffddddc099e87bfaa7617fc96d3a0c43bd257a381e'],
  ['src/data/cerberusExpansion.ts', '81bd55b496ed5263a3b477f0379c0816be1e4d2af98b4c4066af9e2096d31d45'],
  ['src/codex/entries.ts', '7bffcdad1314e990fb92ba3f0d1477b2e7f6a3c5587a2adfb681b4bd40c002ee'],
  ['e2e/game.spec.ts', 'dd6d16106d68c0469f41f19d47c81839ad82430506cfa432530dfe7c1ee87201'],
  ['src/core/rng.ts', 'f72f7996c52eabb76883f4e3d31805c357224be9b386d40efbc8acf2f56712f8'],
  ['src/rendering/ships/asari.ts', '0dbb7e227761a92f42320036f24d072ea918589339e6817042cebf700ae89fcd'],
  ['src/rendering/ships/auHumanity.ts', '36052c77cce56ac114dae9a05d6759209236bde1277edb01202ab42764029753'],
  ['src/rendering/ships/crossover.ts', 'bddc2ce8740ea41a2b7da79c0b5ecbd123d2863f90b3626cca2873ce0cf535bb'],
  ['src/rendering/ships/expansion.ts', 'fd8053321d07b8850500e1c4d47382b9259263972b600b9816f3482806dd3f93'],
  ['src/rendering/ships/geth.ts', 'a2084d90226f6568fb2dd87af82caa37e207ab41e5b6eb0268a61df74a00d16c'],
  ['src/rendering/ships/halo.ts', '60f77e5c41775a20be8ec4080e94ed357d7078bb671f5acdd257769856baab9e'],
  ['src/rendering/ships/haloCovenant.ts', '2603f69c2caa920bf3a32c0f4b7f5b5058b3263579ba24f232dc3ad9bf5ff7a9'],
  ['src/rendering/ships/haloUnsc.ts', '96ed836cd4da27f96ec0e86a7688ff50949945fdecc5ca0ef6f87b8b21b8fcc5'],
  ['src/rendering/ships/humanLine.ts', '58a1b4cc3681a8ffbb7bfb4c881a83d8db45613ff7f7185eff480cb81d718a3c'],
  ['src/rendering/ships/oculus.ts', '318802b4535a88ce4668692ca0d0c670387c9f6ce86b41fc09060c7018fcb60b'],
  ['src/rendering/ships/quarian.ts', '37fbdd46aff5254c2419b24aa8a865a97b370ea3a2cc77527130ebc98b8c45ed'],
  ['src/rendering/ships/reaper.ts', '315c1939ec5133b01bacc0d1436578c8201d4be216711055c11daffcbfd4906e'],
  ['src/rendering/ships/reaperAuxiliary.ts', '015d088f057da3a0bbf247960050a69f45480725ba308cb22231fba9e40810a2'],
  ['src/rendering/ships/salarian.ts', 'dc011331250c6bef52be9f74effbe80b8a168b0534044d9de2b7679ac059959c'],
  ['src/rendering/ships/turian.ts', 'cbc1cb5cf2a1b0e0bea3a587323ef6753a9628dc59753c4a0d7a21a4dd75066b'],
  ['src/simulation/constants.ts', '592e31c1c917f3d1caf2898d9a5988ea534b38c23bf0984cd130843cfa2dea98'],
  ['src/simulation/formations.ts', '46f450cb11f9368236fc1ff042f36bf102646d6e62c65227914ce19126db9830'],
  ['src/simulation/types.ts', '915aaac10d74241e9dfc6589c30fa8f4bfd22985f8d0efd5a0a633ed5085a850'],
  ['tests/alliance-hulls.test.ts', 'd2b7f83f47074b72714ef0a9b9632a008d208ff93706f77a13b0f76fd05a6a07'],
  ['tests/apex-dual-omaha.test.ts', '6c0c9e1f98a5d51ec4b5b865ae20376eb3cdaeb91f8e2861988866a5c758a243'],
  ['tests/breakup.test.ts', '5f6894a3dd7ccf7d52c8341d3f4ab1a83b58e7c0cdfd0e5e410ef4c2d0d96783'],
  ['tests/capital-hulls.test.ts', 'a3b46e50798d6e816e96995b1376514adea0cc8238a3ee95e3b4ac11c027b86a'],
  ['tests/hyper-dreadnought.test.ts', 'afd9f2e3e7d54a63421efdfde5caf97d8131b4566f75f3e4ab33e76935be8567'],
  ['tests/instanced-template-batch.test.ts', '422ab521e044b1cb349ca015bc71994f285f56f8e2133012ca27795b328ef428'],
  ['tests/new-ships-20261207.test.ts', '39be361b3541ab45bf8c3255f23bcc701c9b57609197defe31d9bf07ca047c5d'],
  ['tests/rng.test.ts', '029c0db16b417a56f7af66bd25596d77f89e3625a0e9c899ae5c7a0bff363a11'],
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
