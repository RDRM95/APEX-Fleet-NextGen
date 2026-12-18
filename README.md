# APEX Fleet NextGen

Take the bridge of the SSV Kilimanjaro, order a carrier group into position over Palaven, or let the director follow both sides of an 8,192-vessel engagement. This is an independent, single-player fleet battle simulator set in the **Successful Refuse** continuity.

[**Download the Windows build**](https://raw.githubusercontent.com/RDRM95/APEX-Fleet-NextGen/refs/heads/main/windows/APEX-Fleet-NextGen-Windows.zip) · [Controls](#controls) · [Simulation and matchups](docs/simulation.md) · [Benchmarks](#measurements)

![Sol Defence in the real-time operations menu](docs/images/operations.png)

## Play on Windows

1. Download the Windows ZIP above and choose **Extract All**. The same ZIP and its [SHA-256 checksum](windows/SHA256SUMS.txt) are in the [windows folder](windows/).
2. Open **APEX Fleet.html** with a current Microsoft Edge or Google Chrome. The optional **Play.cmd** opens the same file with your default browser.
3. Start with **Sol Defence**, **128 vessels**, **Prime / APEX**. Choose **Deploy fleet**. Press **Space** to pause, **1** to view both lines, then pick **Capitals** and right-click a hostile ship. Resume to see the formation concentrate fire.

The package contains the complete game, fonts and sound. It runs offline and requires WebGL 2, a keyboard and a mouse. Leave hardware acceleration enabled. Press F11 for full screen. For slower hardware, choose Performance in Settings and try 32 vessels. For a very large battle, press **6** in Operations to deploy directly to Plot.

**Prime / APEX** assumes Shepard survived and the coalition mobilised early. The Black Fleet joins the defence. Switch to **Baseline 2186** to remove the refit and APEX-exclusive designs. Hold the field by destroying the opposing fleet or forcing its withdrawal. Both sides can lose.

## Command a battle

- **Operations** offers Sol Defence, Palaven and Beyond the Veil. Each has its own planet, fleet composition and approach geometry.
- **Fleet builder** lets you assign a seed and exact numbers on both sides. Count fighters separately from carriers. Returning fighters need a surviving parent to replenish their payloads.
- **Shipyard** lets you orbit 16 procedurally built ship designs. Compare their dimensions, durability, speed and firing cycles.
- **Orders** applies formations, power priorities, fire discipline, recall and withdrawal to a selection. You can command either side. Shields, armour, hull, damage to subsystems, heat, rearming and interception affect the outcome.
- **Replay** remembers the last engagement in local browser storage when available. End a sortie with Esc, then choose Replay on the Operations screen. Use Esc → Take control to change its outcome. Moving the file or switching browsers can change where local data is stored.

![Live bridge readouts and orbital battle through the forward windows](docs/images/bridge.png)

## Controls

| Action | Input |
| --- | --- |
| Pause or change speed | Space or [ and ] for 0.25× to 8× |
| Cameras | 1 Tactical, 2 Follow, 3 Bridge, 4 Director, 5 Free, 6 Plot |
| Select, add, follow | Click, Shift-click, double-click |
| Select the coalition or search all vessels | Tab or L |
| Store and recall a selection | Hold G and press 1–9, then use Shift with the same number |
| Select a group of coalition ships | Left-drag in Tactical or Plot |
| Orbit and zoom | Right-drag and wheel |
| Pan or fly free | WASD and R/F, hold Shift to accelerate |
| Focus, escort, move | Right-click a hostile, ally or empty space in Tactical or Plot. You can also use the radar |
| Move in three dimensions | M, adjust altitude with the wheel, then click to confirm |
| Stop or resume autonomous operations | X to hold and V to engage |
| Take or release the helm | C |
| Throttle, yaw, pitch and roll | W/S, A/D, up/down arrows and Q/E |
| Strafe, climb or brake | Left/right arrows, R/F and X |
| Lock, track automatically and fire | Click a contact, T and hold J |
| Help, battle menu and hide interface | ?, Esc and H |
| Save a clean 2160p picture | P renders the scene without the interface. Plot exports the corresponding external view |
| Measure the local frame rate | F8 for a 15-second live trial. Esc cancels |

[**Plot**](docs/images/plot.png) projects the same three-dimensional battle onto a navigational chart. Right-drag to see the vertical spread. Stems lead down or up to the reference plane. Range circles use the selected ship’s nominal reach in kilometres. Actual targeting uses 3D distance and firing arcs. Press **1** to return to the full ship models from the same perspective.

![Large fleet in Tactical with the live radar and command panels](docs/images/armada.png)

## Engineering

The single-file build bundles TypeScript, Three.js, CSS and fonts. [Battle](src/sim.ts) is the fixed-step authority. Seeded streams and tick-indexed inputs allow replays in the same build and runtime. Spatial grids and staggered target searches bound the work in large engagements. The simulation runs on the main thread. It limits catch-up work per frame, so battle time can slow under heavy load.

[The renderer](src/stage.ts) submits instanced hulls by class and projected size with three mesh detail levels, procedural materials and bounded visual effects. Sky, hulls and cabin have separate render passes. Bridge, fighter cockpit, Geth and hostile viewpoints have distinct interiors or optics. [Audio](docs/audio.md) synthesises the score and event sounds with Web Audio. Playback starts after a user gesture.

**Scope.** This version simulates individual battles. It has no strategic campaign or off-map war economy. Engagement distances and travel times are compressed, and ship statistics are game estimates. The [simulation notes](docs/simulation.md) detail the faction rules, simplifications and 64 baseline duel trials.

## Build from source

Use Node.js 24 with npm. In a terminal at the project root, run the following commands.

```sh
npm ci
npm run dev
```

Open the local Vite URL shown in the terminal. For a distributable file, run `npm run package`. This type-checks the source, bundles everything into `dist/index.html`, creates the Windows ZIP in `dist`, verifies its contents and writes `SHA256SUMS.txt`. Only the development tools need Node.js. The source checkout’s index.html is the Vite entry point.

### Checks

Run `npm run package` first. The browser checks use `CHROMIUM_PATH` or a system Chromium on Linux. If necessary, install a test browser with `npx playwright install chromium`.

| Command | What it checks |
| --- | --- |
| `npm test` | Simulation, orders, matchups, recording, frame statistics and all 48 ship meshes |
| `npm run verify` | In-browser deployment, orders, cameras, helm, group recall, replay takeover, debrief, 8,192 vessels, errors and unexpected network requests |
| `npm run verify:4k` | Actual WebGL drawing buffer, external and bridge views, PNG dimensions and restoration after capture |
| `npm run verify:audio` | Instrument output, stereo direction, level limits, mute and live activation |
| `npm run bench` | Fixed-step simulation timing on one Node thread |
| `npm run bench:frames` | Real browser frame intervals during Follow and Tactical battles |
| `npm run bench:frames -- --plot` | Real browser frame intervals during Plot battles |

The functional tests control the animation clock to exercise input reliably. The frame tests use live browser timestamps. The test harness serves the exact bundled HTML from an isolated Playwright route and rejects external asset requests. To exercise direct file launch where permitted, set `TEST_FILE=1`. The frame harness defaults to SwiftShader. Set `HARDWARE=1` to let Chromium choose its renderer, then verify the renderer string. Optional `WIDTH`, `FRAMES` and comma-separated `COUNTS` variables adjust the run. Results and screenshots go into `artifacts/`.

## Measurements

Measured on a Debian 13 Linux VM with a two-CPU quota and 8 GiB memory limit. These are single-run samples, with vessel losses enabled. They describe this environment only.

### Simulation

[Raw timings and machine details](docs/benchmark.json) from the simulation at [48565c8](https://github.com/RDRM95/APEX-Fleet-NextGen/commit/48565c8). Node 24, Sol Defence, Prime / APEX, seed 2186. Each run warms up for 50 steps and measures 350 more. A normal 20 Hz step has a 50 ms budget. These numbers exclude graphics, input, interface and audio.

| Deployed | Active at first and last measured steps | Median step | 95th percentile | Steps over 50 ms |
| ---: | ---: | ---: | ---: | ---: |
| 128 | 122 → 86 | 0.17 ms | 0.70 ms | 0 |
| 1,024 | 992 → 671 | 0.78 ms | 1.46 ms | 0 |
| 4,096 | 3,980 → 2,659 | 3.79 ms | 5.43 ms | 0 |
| 8,192 | 7,947 → 5,243 | 8.10 ms | 11.37 ms | 1 |

### Browser performance

Chromium 156 at 1280 × 720, native resolution with HUD, after five warm-up frames. This host has **software WebGL only**. Full 3D was too slow for interactive play on it. Plot uses the same running fleet simulation and camera projection, with a 2D canvas drawing tracks instead of the hull meshes. The CPU compositor trial explicitly sets `CPU_COMPOSITOR=1` to pass Chromium’s `--disable-gpu-compositing` switch in the test harness.

| Camera | Deployed | Browser compositor | Frames | Average FPS | 95th percentile interval |
| --- | ---: | --- | ---: | ---: | ---: |
| Follow | 128 | Default | 20 | 0.80 | 1,615.3 ms |
| Tactical | 4,096 | Default | 20 | 0.38 | 4,182.7 ms |
| Plot | 128 | Default | 35 | 3.24 | 420.6 ms |
| Plot | 4,096 | Default | 35 | 3.26 | 351.4 ms |
| Plot | 8,192 | Default | 35 | 3.01 | 447.9 ms |
| Plot | 128 | CPU | 120 | 59.56 | 21.4 ms |
| Plot | 4,096 | CPU | 120 | 43.82 | 56.2 ms |
| Plot | 8,192 | CPU | 120 | 27.43 | 53.6 ms |

[3D intervals at b453309](docs/frames.json) · [Plot intervals, default compositor](docs/plot.json) · [Plot intervals, CPU compositor](docs/plot-cpu.json)

Tests ran in Linux Chromium using the isolated local route. Local file navigation was blocked by the managed browser. Windows launch and hardware GPU performance still need testing on a physical PC. For a local comparison, run **F8** in a battle at 1×, keep the game in the foreground and compare the same seed, view, quality and size. The report shows wall-clock frame intervals and how far the simulation advanced during the sample. The benchmark runs the battle even if it was paused.

**4K.** Native follows physical pixels. The 2160p setting renders at 3840 × 2160 on a 16∶9 viewport. See the full-resolution [bridge](docs/images/bridge-4k.png) and [exterior](docs/images/flight-4k.png) frames. This checks resolution and visual fidelity. Frame rate at 4K is unmeasured.

## Design references and credits

This implementation was developed independently from [RDRM95/reaperwarCodexBuild](https://github.com/RDRM95/reaperwarCodexBuild). The reference review covered the branch list, the default combat overhaul at [c9f3489](https://github.com/RDRM95/reaperwarCodexBuild/tree/c9f3489), architecture and mechanics, plus the more recent [Reaper revision at b055994](https://github.com/RDRM95/reaperwarCodexBuild/tree/b055994). The [fleet brief](https://github.com/RDRM95/reaperwarCodexBuild/blob/c9f3489/docs/apex/reference/APEX_Fleet_Reference.md) informed the alternate timeline. The [first](https://github.com/RDRM95/reaperwarCodexBuild/blob/c9f3489/docs/apex/REFERENCE_ATLAS_2026-12-03.md) and [second](https://github.com/RDRM95/reaperwarCodexBuild/blob/c9f3489/docs/apex/REFERENCE_ATLAS_2026-12-04.md) atlas surveys and the project’s render galleries informed the silhouettes.

All game art here is generated from original geometry, materials and shaders. The screenshots are captures of the actual game. This is an unofficial, non-commercial fan project. Mass Effect and the associated setting belong to their respective rights holders. The offline build embeds the Three.js MIT licence and SIL Open Font Licence notices for Barlow, Barlow Condensed and IBM Plex Mono.
