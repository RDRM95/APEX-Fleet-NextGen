# Four fleets at full strength

[Download P9 for Windows](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51362857233/artifacts/17676130758) · [Windows test and benchmarks](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51362857233) · [P9 source](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/775a2cab2316c8d8d00ce98282609dcd2ec89c63)

**Atlas P9** simulated the first minute of the 12,351-ship battle in **100.03 seconds** on the same CPU that took **140.92 seconds** with live Build 35. That saves 29.0% of the time and brings average simulation pace from **0.426× to 0.600×**. Sustained combat still falls short of real time on this runner. The comparison measures the simulation worker and its display updates. For FPS, run the in-game benchmark with your GPU.

## Playing the test build

Sign in to GitHub, download the Windows artifact above and **Extract All** into a new folder. With Node.js 24 LTS installed, run **PLAY_ATLAS_PERFORMANCE.cmd**. Leave its window open. The [GPU player](http://127.0.0.1:5195/?profile=local-gpu) shows **Atlas / Build P9** under the logo.

* Select **Fleet builder → Prime APEX (12,351) → Launch** to play.
* To measure your machine, use **Settings → Benchmark → Four fleets**. Keep the tab visible, then copy the report including the renderer, resolution, simulation pace, average FPS and frame times.
* The performance packages share saves on port 5195 and run only the files in their own folders. Close the old performance player before opening another. The standard launcher stays on Build 35, with its own saves and updater on port 5194.

The verified P9 ZIP has SHA-256 digest `73863de2a50ffa58cf64449f30d2e82be3001d6fcee350b8bbdd504552f81d65`. The GitHub Actions ZIPs are scheduled to expire on 21 February 2027. The source ZIP includes the public launcher. To run this branch from source, use the npm commands in [the benchmark guide](../README.md).

[![The Windows test package running after deployment and 320 fighter launches](p9/combat.jpg)](p9/combat.jpg)

## Matched Chrome worker tests

The full battle deploys all four fleets together at 24 km in three-dimensional deep space under Prime APEX rules, seed 42. An illustrative mix of 5,694 Alliance, 3,551 Cerberus, 1,601 first-wave and 1,505 second-wave Reaper ships includes 5,000 deployed fighters. The usual Oculus launches, losses and manoeuvres continue during the measurement. The smaller control uses Strict Lore.

Each row compares three builds on one machine. A fresh browser and production worker start each trial. The order alternates forward and backward. The timer starts after deployment and includes all 50 ms steps, one snapshot per step and application of every snapshot by the display mirror. These tests exclude drawing, HUD, audio and frame pacing.

Times are medians. Pace divides simulated seconds by elapsed seconds. At 1× the worker sustains 20 steps per second. Compare **within each row** because runner hardware and contention vary. The two halves belong to the same full trials.

### P9 · One minute including close combat

| Simulated interval | Trials per build | Build 35 | P8 | P9 | Saved vs 35 | Saved vs P8 | Pace for P9 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12,351 ships · first 6 s | 4 | 7.440 s | 5.149 s | 5.340 s | 28.2% | -3.7% | 1.124× |
| 4,096 ships · first 18 s | 4 | 5.774 s | 4.202 s | 4.158 s | 28.0% | 1.0% | 4.329× |
| 12,351 ships · first 60 s | 2 | 140.923 s | 101.120 s | 100.032 s | 29.0% | 1.1% | 0.600× |
| Same run · first 30 s | 2 | 63.522 s | 44.481 s | 44.651 s | 29.7% | -0.4% | 0.672× |
| Same run · seconds 30–60 | 2 | 77.401 s | 56.639 s | 55.380 s | 28.5% | 2.2% | 0.542× |

The [opening and control](p9/opening.json) ran on an Intel Xeon 6975P-C. The [full minute](p9/sustained.json) ran on an AMD EPYC 7763. Both used Linux Chrome 159.0.8154.58 with four logical CPUs available. The median 95th-percentile worker round trip over the full minute fell from 141.75 ms on Build 35 to 105.70 ms on P8 and 102.15 ms on P9.

P9 finished the full minute sooner than P8 in both trial orders. Its advantage was concentrated in the second 30 seconds, when it saved 2.2%. The first half took 0.4% longer and the separate six-second opening took 3.7% longer. With two full runs per build, treat the small differences between P8 and P9 as provisional. The P8 results below use a different machine for sustained combat.

### P8 · First 30 seconds

[Windows artifact](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51360581075/artifacts/17673654400) · [Earlier benchmark run](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51360581075)

| Simulated interval | Trials per build | Build 35 | Prior | P8 | Saved vs 35 | Saved vs Prior | Pace for P8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 12,351 ships · first 6 s | 4 | 8.109 s | 6.379 s | 6.032 s | 25.6% | 5.4% | 0.995× |
| 4,096 ships · first 18 s | 4 | 5.886 s | 4.459 s | 4.098 s | 30.4% | 8.1% | 4.392× |
| 12,351 ships · first 30 s | 4 | 48.123 s | 32.654 s | 30.898 s | 35.8% | 5.4% | 0.971× |
| Same run · seconds 15–30 | 4 | 24.987 s | 16.726 s | 15.888 s | 36.4% | 5.0% | 0.944× |

The [opening and control](opening.json) ran on an AMD EPYC 9V45. The [30-second test](sustained.json) ran on an Intel Xeon 6975P-C. Prior refers to `43dc86b`, the [previous targeting revision](../targeting/README.md). The median 95th-percentile worker round trip over 600 steps fell from 92.7 ms on Build 35 to 64.9 ms on the prior revision and 60.8 ms on P8. P8 completed the 30-second workload sooner in each of four comparisons against the prior revision.

## What changed

**P8** precomputes squadron offsets for all eight formations and avoids repeated leader and steering calculations. It keeps the local right vector continuous through vertical manoeuvres. Larger hulls reuse distances while finding their assigned firing positions. The orbital swing uses the same order of arithmetic as the original vector operations, including the vertical fallback.

The collision pass checks the first hull's reach before loading the second. It combines two tests for vessels that are already moving apart. Each ship keeps its own reaction distance, acceleration, right of way and passing direction. Reaper braking and sidestepping still use the original separate force sums.

In a local Node sampling profile of P8 during seconds 30–60, movement accounted for 32.8% of samples inside the simulation step. Collision field refresh accounted for another 15.6%. The steering queries inside movement accounted for 8.0% of step samples. This motivated a closer look at the cost of opening passing lanes during combat.

**P9** reuses the emergency steering already calculated for each pair when a ship also wants more passing room on its firing run. Only friendly non-fighters contribute to this extra space. Their largest radius bounds a second, shorter search. The final distance and closing-speed tests, ordering, priority of emergency thrust and handling of unpaired hulls stay the same. The radius bound updates on each tick, including reinforcements and losses.

The changes leave the drawing pipeline, graphics quality, simulation rules and 50 ms step intact. All ships and fighters still receive their normal updates.

## Correctness and limitations

* The [P9 test run](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51362857278) passed 2,059 unit tests. The [verification run](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51362857233) also passed 31 launcher tests, five browser tests, both rendered deployments and a Windows launch in Edge.
* Using Build 35’s snapshot encoder for both simulations, all 1,603 replay checkpoints matched exactly. This includes the initial state and all 1,200 steps of the four-fleet battle with 266,165 events. A separate Second Earth check with seed 36 and early reinforcements matched all 321 snapshots and reached 14,179 active ships. The native display formats matched at ten checkpoints across 135 transfers, including a simulated restore.
* The six full Chrome worker runs agreed across Build 35, P8 and P9 on 266,874 events, 152,642 firing events and 7,283 versus 2,875 survivors. This comparison checks aggregate results. The Node replay checks each snapshot byte for byte against Build 35. The earlier 30-second tests agreed on 49,504 events. At 60 seconds the two environments report different totals even on Build 35. The Node simulation has 10,164 survivors at 60 seconds versus 10,158 in Chrome. The cause remains unconfirmed. These tests establish agreement between builds within each test environment and leave cross-platform replay equivalence open.
* The local steering audit compared the new paired calculation against the original individual search for every affected request over 1,200 battle ticks. All 1,277,974 checks matched in all three vector components and neighbour counts. The captured simulation state matched at ticks 60, 240, 440, 600, 900 and 1,200. Another 109,200 shuffled queries covered coincident positions, casualties, travel, braking, sparse maps and alternating lane requests.
* At tick 1,200, 2,678 of 10,164 active ships requested extra space. In 40 alternating local Node trials on this frozen state the average time spent answering all steering queries fell from 10.81 ms to 4.99 ms. Including the collision field refresh, mean thread CPU time fell from 28.02 ms to 23.48 ms. These measurements isolate one subsystem, and are separate from the production worker timings.
* A second smoke test verified the downloaded archive, its 34 game files and the worker bundle. It launched the Prime APEX preset, checked the 12,351 unique IDs, paused, resumed and confirmed all four fleet records remained present after 320 further fighter launches.
* The [separate P9 rendered check](p9/report.jpg) used **SwiftShader software rendering**, Ultra at 1280 × 720. It displayed 768 ticks in 61.60 seconds and only 32 frames (0.5 FPS). This checks that drawing and simulation work together. Neither the CPU worker timings nor this software render predicts 4K frame rates on a hardware GPU.

## Reproduce

Use the [verification workflow](../../../../.github/workflows/armada-pace.yml) at the measured revision. For P9, use `775a2ca` as the candidate with `503bd01` in `baseline/` and `226ea5f` in `previous/`. Install with `npm ci` in each tree and copy the same candidate `scripts/worker-pace.mjs` to both reference trees. Run `npx --no-install vite build` in each. Set `CHROMIUM_EXECUTABLE_PATH` to one Chrome executable. From the candidate directory run the following commands.

```sh
node scripts/compare-armada.mjs all --previous --minute
node scripts/atlas-replay.mjs baseline --reserves --minute
node scripts/atlas-mirror-check.mjs baseline
```

For the earlier P8 series use `226ea5f` as candidate, `43dc86b` as previous, and omit `--minute` from the comparison command.
