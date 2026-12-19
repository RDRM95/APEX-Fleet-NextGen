# Remaster fidelity check

The first NextGen build offered 16 ship designs, two timelines and three battle theatres. This remaster starts from the complete game at [RDRM95/reaperwarCodexBuild, edd9068](https://github.com/RDRM95/reaperwarCodexBuild/tree/edd906838759c17e68e02791430a5a91085547ba). The Git trees for `src`, `tests` and `e2e` matched that upstream revision at the remaster's starting commit `0fd2f9b`.

## Fleet scale and canon behaviour

Of the original 260 tracked files, 257 still match byte for byte after normalising line endings. This includes every original test and all ship builders and data. The [checker](../scripts/parity.mjs) also requires three precise revisions.

- [ai.ts](../src/simulation/ai.ts) at `dd49768` applies the [new Reaper role preferences](../src/simulation/reaperDoctrine.ts) in Canon ME3 and Strict Lore.
- [battle.ts](../src/simulation/battle.ts) and [separation.ts](../src/simulation/separation.ts) at `9aa3dcf` reuse the clearance grid and sort its cells in stable order.

The historical manifest is unchanged. Any other edits to these files also fail the check. New modules and new tests are outside that original manifest.

## What the original game supplies

| Catalogue | Entries in the baseline |
| --- | --- |
| Ship classes | 96, each registered with a model builder. Variants can share geometry. |
| Weapons and factions | 90 weapon definitions and 19 factions |
| Timelines | 18 built-in presets plus a custom editor |
| Scenario menu | 63 entries covering 12 core scenarios, 50 alternate-universe chapters and one custom battle builder |
| Campaign | 15 connected star systems, weekly decisions and a separate post-war reconstruction model |

The remaster retains the original 20 Hz battle engine, worker and snapshot code, spatial projectile checks, manoeuvres, volleys, fighter recovery at carrier bays and ship damage. The timeline rules still distinguish Strict Lore, Prime/APEX and Reaper Hardcore. The campaign, civilisation inventories, research, saves and fleet comparison logic come from the same baseline.

## Run the check

From the source directory, run `node scripts/parity.mjs`. It uses Node's standard library and works without Git, installed packages or a network connection.

The checker reads the original paths and hashes of 260 files from [the SHA-256 manifest](../scripts/parity.sha256). It covers 93 source files across the simulation, data, timelines, scenarios, campaign, civilisation, shared utilities, codex, references, ship builders and geometry. It also covers the 130 original unit-test files, three test support files and 34 browser specs. Windows CRLF line endings are accepted. A changed or missing file produces its path and a nonzero exit status.

## Limits

The manifest allows new files and excludes interface code, audio, most rendering, packaging and test-runner settings. A passing check establishes source preservation within that scope. Run `npm test` and `npm run test:e2e` separately for behaviour. Check the rendered game on the target machine for visual quality and frame rate.

Five of the 50 alternate-universe chapters recommend the aggregate estimator. The largest lists 75,100 hulls. That number is a scenario inventory. The estimator skips ship-level motion, projectiles and rendering, so its timing cannot establish real-time 3D capacity.
