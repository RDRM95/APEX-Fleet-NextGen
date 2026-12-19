# Remaster fidelity check

The first NextGen build offered 16 ship designs, two timelines and three battle theatres. This remaster starts from the complete game at [RDRM95/reaperwarCodexBuild, edd9068](https://github.com/RDRM95/reaperwarCodexBuild/tree/edd906838759c17e68e02791430a5a91085547ba). The Git trees for `src`, `tests` and `e2e` matched that upstream revision at the remaster's starting commit `0fd2f9b`.

## Fleet scale and canon behaviour

Of the original 260 tracked files, 222 still match byte for byte after normalising line endings. The [checker](../scripts/parity.mjs) requires the ten simulation revisions from remaster Build 7 and nine revisions for Convergence. The latter cover the faction data, crossover catalogue, types, builder registration, scenario registration, ship naming, timeline descriptions and two roster assertions. The Atlas branch adds 19 explicit pins for model and rendering changes and their related tests. The simulation, roster data, scenarios, campaign and timelines are unchanged from Convergence Build 8. See the [ship inventory](atlas/roster.md) for geometry changes.

Convergence has 108 classes, 98 weapon definitions, 23 factions and 63 selectable operations plus the custom builder. The baseline table below describes the upstream game.

- [ai.ts](../src/simulation/ai.ts) retains the [Reaper role preferences](../src/simulation/reaperDoctrine.ts) from Build 5 and reuses exact range and station calculations.
- [battle.ts](../src/simulation/battle.ts), [fireControl.ts](../src/simulation/fireControl.ts), [separation.ts](../src/simulation/separation.ts), [projectileBroadphase.ts](../src/simulation/projectileBroadphase.ts) and [weaponTargetField.ts](../src/simulation/weaponTargetField.ts) reuse positions, geometry and spatial indices. New [missile contacts](../src/simulation/missileField.ts) retain launch order.
- [simWorkerCore.ts](../src/simulation/simWorkerCore.ts), [snapshot.ts](../src/simulation/snapshot.ts) and [remoteBattle.ts](../src/simulation/remoteBattle.ts) exchange reusable arrays with double precision. For deployments of at least 256 ships, [simWorker.ts](../src/simulation/simWorker.ts) uses [a fixed-step clock](../src/simulation/tickStream.ts) to progress independently of display submissions. Smaller battles request their next update before unpacking the current one.

The historical manifest is unchanged. Any other edits to these files also fail the check. New modules and new tests are outside that original manifest.

## What the original game supplies

| Catalogue | Entries in the baseline |
| --- | --- |
| Ship classes | 96, each registered with a model builder. Variants can share geometry. |
| Weapons and factions | 90 weapon definitions and 19 factions |
| Timelines | 18 built-in presets plus a custom editor |
| Scenario menu | 63 entries covering 12 core scenarios, 50 alternate-universe chapters and one custom battle builder |
| Campaign | 15 connected star systems, weekly decisions and a separate post-war reconstruction model |

The remaster retains the original 20 Hz battle rules, worker option, spatial projectile checks, manoeuvres, volleys, fighter recovery at carrier bays and ship damage. The timeline rules still distinguish Strict Lore, Prime/APEX and Reaper Hardcore. The campaign, civilisation inventories, research, saves and fleet comparison logic come from the same baseline.

## Run the check

From the source directory, run `node scripts/parity.mjs`. It uses Node's standard library and works without Git, installed packages or a network connection.

The checker reads the original paths and hashes of 260 files from [the SHA-256 manifest](../scripts/parity.sha256). It covers 93 source files across the simulation, data, timelines, scenarios, campaign, civilisation, shared utilities, codex, references, ship builders and geometry. It also covers the 130 original unit-test files, three test support files and 34 browser specs. Windows CRLF line endings are accepted. A changed or missing file produces its path and a nonzero exit status.

## Limits

The manifest allows new files and excludes interface code, audio, most rendering, packaging and test-runner settings. A passing check establishes source preservation within that scope. Run `npm test` and `npm run test:e2e` separately for behaviour. Check the rendered game on the target machine for visual quality and frame rate.

Five of the 50 alternate-universe chapters recommend the aggregate estimator. The largest lists 75,100 hulls. That number is a scenario inventory. The estimator skips ship-level motion, projectiles and rendering, so its timing cannot establish real-time 3D capacity.
