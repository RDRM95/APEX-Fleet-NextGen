# Four fleets at 12,351 ships

The Windows launcher tracks [atlas-live](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/atlas-live). On 23 December 2026 the channel moved to Build 35 from source `503bd01`. The [Windows verification](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51222860993/job/158216917927) exercised the existing Build 31 updater, the seven changed files, offline launch and rollback.

See the [movement and collision results](movement/README.md) for the latest Windows test player, the full-minute comparison and raw trials. The [targeting comparison](targeting/README.md) covers the earlier round. The original measurements below are for `d66fce3`.

To try the latest source candidate, run `npm ci`, `npm run build` and `npm run preview` from this branch. Open the local address printed by Vite and select **Settings → Benchmark → Four fleets (12,351 ships)**. The direct query is `/?profile=local-gpu&benchmark=four-fleets`. Keep the tab active for the full minute. The initial worker handshake and first draw happen before the timer starts. No saved fleet or graphics settings are replaced.

## The workload

All four groups deploy together at 24 km in 3D deep space with Prime APEX rules, seed 42 and standard Oculus wings. The preset reproduces the reported fleet totals with a sample class mix, including 5,000 deployed fighters. The 5,694 Alliance and 3,551 Cerberus vessels face 1,601 plus 1,505 Reapers. Subsequent launches and losses change the count. This is a stress test independent of the campaign's timed arrivals.

## Matched Chrome measurements

[Run 51224060610](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51224060610) used Chrome 159.0.8154.58 on Linux. Each row compares Build 35 and the candidate on **the same runner**, alternating which version ran first. Times are median elapsed seconds for the same number of 50 ms simulation steps. Pace is simulated time divided by elapsed time. The runs include the production worker, one returned state per tick and applying that state on the display thread. They exclude drawing, audio, HUD and frame pacing.

| Fleet and period | Trials per version | Build 35 | Candidate | Less elapsed time | Pace before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| 12,351 ships, first 6 s | 4 | 10.512 s | 8.467 s | 19.5% | 0.571× → 0.709× |
| 12,351 ships, first 30 s | 2 | 64.353 s | 53.339 s | 17.1% | 0.466× → 0.562× |
| 4,096 ships, first 18 s | 2 | 7.279 s | 5.750 s | 21.0% | 2.473× → 3.130× |

The [opening and control traces](opening.json) used a Xeon Platinum 8573C. The [sustained trials](sustained.json) used an EPYC 9V74. Both reported four available logical processors. Compare versions within a row. Two pairs give a useful check on direction, with limited precision. No RTX 5090 or Ryzen 9800X3D hardware was available.

In the sustained trial the median 95th-percentile round trip fell from 123.35 to 103.55 ms. Mean display-side apply and request work fell from 10.56 to 5.46 ms. Average transferable backing capacity per update fell from 4,746 to 3,515 KiB. The worker keeps additional state for each mount. Buffer size alone does not measure process memory. A sustained 1× result requires 600 steps in 30 seconds. This host still took 23.3 seconds longer than that target.

A [separate rendered check](report.jpg) used Ultra and 1280 × 720 with SwiftShader software rendering. The four fleets advanced 514 visible ticks in 62.10 wall seconds. This checks the report, deployment, worker and rendering path. For a gaming PC, use the in-game benchmark at the desired drawing resolution and record both simulation pace and frame times.

## What changed

* The avoidance grid shares closest-approach calculations for neighbours. Each hull retains its own steering, reaction time, lane rules and order of accumulation. Sparse grids and exceptions retain the separate query path.
* Targeting and projectile grids reject impossible candidates earlier and pack positions in the bounds pass. Locks, ties and the order of live candidates are preserved.
* Movement and fighter stations use fewer temporary vectors. Roster lookups check identity so arrivals and transfers keep the correct hull.
* The worker sends cooldowns in mount order and indexes the other changes. Active contacts and clear events are transmitted, including state that changes in place. The display retains full precision. No graphics presets, models, simulation rates or balance tables changed.

## Verification and follow-up

[All 2,049 unit tests passed](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51224060594). The browser suite also passed five gameplay checks and two minute-long rendered benchmarks. The final encoder reads restored mount objects from the live slots. An earlier experiment kept obsolete references after restoring a ship. The existing sparse-state test and a new single-slot restore test cover this failure.

For a separate clean reference checkout named `baseline` at `503bd01`, run the following commands from the prepared candidate checkout.

```sh
node scripts/atlas-replay.mjs baseline --reserves --sustained
node scripts/atlas-mirror-check.mjs baseline
node scripts/parity.mjs
npm test -- --testTimeout=180000
npx playwright test e2e/armada-pace.spec.ts --workers=1
```

The [replay check](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51224060610/job/158220873980) matched all 1,003 snapshots. That includes 301 for Armada, 601 for Four fleets and 101 for Second Earth with accelerated reserves. The longer Four fleets run recorded 49,504 events and 22,659 firing events, with 8,636 allied and 3,349 enemy vessels alive at tick 600.

The replay uses Build 35's encoder for both simulations so the new wire format cannot hide a simulation difference. It compares packed ship, mount, projectile, missile, flash, detail and stream data plus event and fleet state. Separate mirror tests cover actual delta decoding, buffer recycling, launches, resets and in-place changes. The accelerated Second Earth fixture moves reserve arrivals to seconds one and two only inside the test.

The display test runs the two encoders and their corresponding decoders side by side. It varies the interval from one to three ticks between transfers, reuses detached buffers, replaces mount objects at tick 125, and checks all ships, fleet state, events, projectiles, missiles, streams and flashes at ten checkpoints through tick 300. The deployment had 57,025 mounts. All checks matched across 135 transfers, with 12,671 ship records and 21,337 events at the final checkpoint.

For throughput, use the [verification workflow](../../../.github/workflows/armada-pace.yml) with a `[pace]` push on the performance branch. It builds both trees, uses the same instrumentation and retains each trial. A push without the marker still exercises the unit suite. The verification workflow also supports manual dispatch.

A trial that prepared scoring flags before each search improved median query time but increased mean time in an isolated sample. That change is absent from the candidate.

The next pass should profile target choice during dense contact, where new Oculus arrivals and dogfights increase the number of candidates. Recheck a fighter-heavy campaign wave and a sustained run against both Build 35 and this candidate. Keep the original tick order, fighter counts, rendering settings, and all launches and effects. A small isolated speedup should also improve repeated production-worker timings before it ships.
