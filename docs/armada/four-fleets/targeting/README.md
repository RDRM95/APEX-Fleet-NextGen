# Four fleets during sustained combat

[Measured candidate](https://github.com/RDRM95/APEX-Fleet-NextGen/commit/e209551d36b83fb40b556c7713c7f3cc89a189a9) · [Verification run](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51251480841) · [Previous measurements](../README.md)

The Windows launcher stays on Build 35. The candidate runs on `feature/atlas-armada-performance`. The benchmark uses the reported fleet totals with a sample class mix. It starts at 24 km in three-dimensional deep space, with Prime APEX rules, seed 42, 12,351 ships, 5,000 deployed fighters and the standard Oculus complement.

The candidate saves 5.3% of elapsed time against the previous version during 30 seconds of four-fleet combat, and 7.0% during the second half. The same workload takes 22.1% less time than Build 35. The worker reaches **0.661× real time** on the sustained test host.

## What took time

I profiled the previous branch and the candidate in Node 24 across ticks 241–660 of the same battle. The share of samples under `BattleSimulation.step` that included `chooseTarget` fell from 25.4% to 12.8%. These are inclusive shares of CPU samples, excluding snapshot transport and rendering. The Chrome measurements below quantify the time saved.

* When checking distant targets, warships calculate the highest score any contact in a block of 32 roster entries could receive. This assumes the highest threat in the group, maximum hull damage, no barrier, no competing attackers and the higher of the normal and retreat interception scores. If even that cannot win, the exact comparison would leave the same target selected. A group that spans the front can still have individual distant candidates ruled out.
* Ships still prefer targets in range. Locks, ties, explicit orders and the timing of the first read of the shared targeting data are unchanged. The bound does not apply to fighter decisions, special priorities, capital protection, or special Reaper scoring. Point values are fixed during the pass. Health, barrier state and target loads remain live.
* Collision avoidance still computes the same steering for each hull. Casualties invalidate the affected part of the ID lookup. The usual sequential pass reads the roster directly, and an out-of-order request restores the lookup from the first changed row.

This change preserves rendering, ship counts, deployment, effects, flight rules, balance tables and the 50 ms simulation step.

## Measured times

Entries are median elapsed seconds per trial. Pace is simulated time divided by elapsed time.

| Workload | Trials per build | Build 35 | Previous | Candidate | Saved vs 35 | Saved vs previous | Candidate pace |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12,351 ships, first 6 s | 4 | 10.062 s | 7.409 s | 7.154 s | 28.9% | 3.4% | 0.839× |
| 12,351 ships, first 30 s | 2 | 58.283 s | 47.954 s | 45.406 s | 22.1% | 5.3% | 0.661× |
| ↳ Same run, seconds 15–30 | 2 | 29.775 s | 24.671 s | 22.934 s | 23.0% | 7.0% | 0.654× |
| 4,096 ships, first 18 s | 2 | 6.273 s | 4.872 s | 4.934 s | 21.3% | -1.3% | 3.648× |

Each workload compares three production workers on the same machine. Build 35 is `503bd01`, the previous branch is `94b23df`, and this candidate is `e209551`. Each sequence runs in both forward and reverse order, with a fresh browser and worker per trial. The full run includes cold simulation steps, one snapshot per step, and the display thread applying each snapshot. The second half is measured inside the same run. Drawing, HUD, frame pacing and audio are excluded. The machine for one workload can differ from that for another.

The [opening and control trials](opening.json) used an Intel Xeon 6973P-C. The [30-second trials](sustained.json) used an AMD EPYC 7763. Both ran Chrome 159.0.8154.58 on Linux with four available logical processors. Compare builds within each row.

The 4,096-ship control took 1.3% longer than the previous branch on the first host, while still using 21.3% less time than Build 35. A [second control](control-repeat.json) on a Xeon Platinum 8573C with Chromium 156.0.8078.79 used four trials per version with the same worker bundles and reversed order on alternating trials. Build 35 took 18.120 s, the previous version took 15.192 s and the candidate took 14.394 s, a 5.3% reduction from the previous version. The direction varied between hosts and the trial ranges overlap, so the incremental result for this smaller workload is inconclusive.

The four-fleet opening had a higher 95th-percentile round trip than the previous version (97.75 vs 93.65 ms), despite lower total time.

Across the two sustained trials, the median 95th-percentile round trip went from 113.50 ms on Build 35 and 95.10 ms on the previous branch to 89.10 ms here. The candidate took 15.41 seconds longer than real time for the full 600 steps. Two sustained runs per version limit precision.

The [separate rendered test](report.jpg) advanced 613 ticks in 60.66 seconds at Ultra, 1280 × 720. SwiftShader software rendering produced only 27 frames (0.4 FPS). This checks the production display path. The RTX 5090 and Ryzen 9800X3D remain unmeasured.

## Correctness checks

The [unit suite](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51251480878) covers mixed-role groups, target loads, locks, retreat, range edges, moving contacts and gaps in the roster. Both simulations used Build 35’s snapshot encoder for the replay. All 1,003 checkpoints matched exactly. These include the initial state and all 600 steps of the four-fleet run. All production worker trials for the 30-second battle also agreed on 49,504 events, 22,659 firing events and 8,636 allied versus 3,349 opposing survivors at tick 600.

All 2,054 tests in 267 files passed, along with five browser checks and both 60-second rendered benchmarks. A local display check used each build's native packet format across 135 transfers, including skipped display frames and replacement mount objects. Ships, effects, events and fleet state matched at all 10 checkpoints.

In a separate local Second Earth run, all 321 snapshots matched with seed 36, early reinforcements and 320 steps. The scenario reached 14,179 active vessels, including 1,828 fighters. The earlier arrivals were confined to the test fixture.

A local diagnostic asked every surviving ship for its choice in four frozen battle states. At tick 600, the 11,985 choices and resulting lock times matched. Full score evaluations fell from 1,765,469 to 354,723. In normal play only ships due to make a decision run this search. Another 34,000 comparisons with varied orders at tick 440 also matched.

## Remaining cost

In the same local candidate profile, `movementGoal` accounted for 22.6% of samples, including 6.1% in `fighterAttackGoal`. Updating the collision avoidance field took 18.0%, including 14.1% in `sweepPairs`. These are the next areas to investigate. Any change to the pair search must preserve neighbour order and exact steering for every hull.

## Reproduce

Run `npm ci` in the candidate checkout. Place clean checkouts of `503bd01` and `94b23df` under `baseline/` and `previous/` respectively. Install their dependencies, copy the candidate's `scripts/worker-pace.mjs` into each reference checkout, and build all three with Vite. Use the same Chrome executable for all trials. The [workflow](../../../../.github/workflows/armada-pace.yml) performs these steps and uploads the raw trials.

```sh
node scripts/compare-armada.mjs all --previous
node scripts/atlas-replay.mjs baseline --reserves --sustained
node scripts/atlas-mirror-check.mjs baseline
```

To repeat the secondary control, use only the 4,096-ship row in the comparison script and set its trial count to four. For a rendered test on your own machine, open **Settings → Benchmark → Four fleets (12,351 ships)** in the candidate. Keep the tab visible. Compare simulation pace and frame time at the same drawing resolution and graphics settings.
