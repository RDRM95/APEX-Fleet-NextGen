# Reaper War Remastered · Build 5

[Windows ZIP](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/remaster-live.zip) · [Fleet controls and screenshots](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/66f8e0323fc9f7e485d9a0322eac2efdf8e41f66/docs/armada) · [Windows test log](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/50499317121)

**Already using Build 4?** Close the tab and the old launcher window. Open **PLAY_APEX_FLEET.cmd** again. Look for **Build 5** or later in the browser tab. The Windows upgrade test fetched five changed files and verified offline play and recovery of the previous version.

## What 96 means

Shipyard lists 96 ship classes. In **Fleet builder**, choose **Strict Lore**, select **2,048 vs 2,048**, then **Launch**. The deployment has 4,096 individual records, each with its own motion, targeting and damage. The largest preset is editable. For a lighter battle, try **1,024 vs 1,024**. Select **Flagship** beside either fleet for a close view, then **1** to return to the tactical map.

[![Both fleets in the tactical display](https://raw.githubusercontent.com/RDRM95/APEX-Fleet-NextGen/66f8e0323fc9f7e485d9a0322eac2efdf8e41f66/docs/armada/command.jpg)](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/remaster/docs/armada)

## One minute under load

We ran 1,200 simulation ticks at 20 Hz in each configuration. Starting distance was 24 km, seed 42, Strict Lore, open three-dimensional deep space. The rules and fleet counts are the same as in the builder. No additional hangar craft launched. Both sides fought normally.

| Initial ships per side | Wall time for 60 simulated seconds | Mean tick | 95th percentile | Ticks above 50 ms | Vessels still active |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 128 | 3.83 s | 3.19 ms | 7.19 ms | 1 / 1,200 | 102 |
| 1,024 | 35.15 s | 29.29 ms | 36.97 ms | 13 / 1,200 | 1,595 |
| 2,048 | 77.03 s | 64.19 ms | 85.30 ms | 1,060 / 1,200 | 3,563 |

The larger battle took about 0.78 simulated seconds per real second. Its first ten seconds in the [shorter run](https://github.com/RDRM95/APEX-Fleet-NextGen/blob/66f8e0323fc9f7e485d9a0322eac2efdf8e41f66/docs/armada/strict-24.json) averaged 41.13 ms per tick. The cost rose as the formations engaged. Use the measured speed beside **Simulation** to check your PC.

These headless measurements cover simulation work on a shared Linux host with two CPU threads available, Node 24.22.3 and a Xeon Platinum 8573C. Browser rendering, worker transfers, audio and UI take additional time. The Windows Edge test verified a running battle, selection of 2,048 allies and detailed flagship inspection. Physical GPU frame rate at 4K remains unmeasured.

[Raw measurements](build-5-minute.json) · [Benchmark script](https://github.com/RDRM95/APEX-Fleet-NextGen/blob/66f8e0323fc9f7e485d9a0322eac2efdf8e41f66/scripts/doctrine-benchmark.ts)

To repeat the one-minute run, use the [Build 5 remaster source](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/66f8e0323fc9f7e485d9a0322eac2efdf8e41f66) and run the following.

```console
npm ci
node --import tsx/esm scripts/doctrine-benchmark.ts 1200 24 strict_lore
```

## How the rules differ

Strict Lore uses the established two-second dreadnought firing cycle and the Codex destroyer profile. In eight live duels at each strength, two dreadnoughts never breached the capital, three always breached it and won once, and four destroyed it eight times. The slower balanced Canon ME3 rules kept the capital alive against four in all eight runs. The [48 trials](https://github.com/RDRM95/APEX-Fleet-NextGen/blob/66f8e0323fc9f7e485d9a0322eac2efdf8e41f66/docs/armada/trials.json) used a different starting distance of 60 km.

Both modes give the Reapers different roles for capitals, escorts, interceptors and harvest vessels. Preset ratios and engagement weights are gameplay choices. The alternate timelines retain their own rules.
