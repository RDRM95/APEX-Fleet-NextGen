# APEX Fleet · Reaper War Remastered

## Play Remaster C1 · Cinematic candidate

[**Download the portable Remaster C1 player**](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51379271524/artifacts/17681628231) while signed into GitHub. Extract the ZIP and open **PLAY REMASTER CINEMATIC.html** in Chrome or Edge. This player comes from `74805527269b`. Keep the location fixed for browser saves.

Follow a warship with **3**, enter its bridge with **9** or open its gun camera with **8**. Use **O** to toggle tactical markings. The open brackets designate the current target. The two short arcs show charge. **TRACK** means the designated ship is in the firing arc and range. **AWAY** records a launch. Only a confirmed contact produces the inner hit marks. A separate battery can engage another ship.

This edition shares [the cinematic graphics pass](https://github.com/RDRM95/RDRM95-APEX-Fleet-Eclipse/tree/feature/eclipse-cinematic/docs/cinematic) with Eclipse 02. It includes curved command decks, solid damage surfaces, sealed wreck sections, drifting core discharges and distinct guided exhaust. Eclipse uses its own lighting and display options.

**Checks** include 1,164 unit tests, parity, type checking and offline browser launches with both the worker and main thread. GitHub retains the portable artifact for 60 days. To rebuild after expiry, use Node 24, run `npm ci` and then `node scripts/standalone-build.mjs`. Open `dist-standalone/reaperwar-standalone.html`.

The game rules, scenarios and balance match this edition’s previous source. The old activity test failed on the inherited fixture. It now pins the original first-seed cruiser output and first four destroyer totals, then checks the sustained rates over the same eight seeds as Atlas. The original rate thresholds remain in force.

Play the original Reaper War simulator with a rebuilt presentation. This development branch starts from [the complete game at edd9068](https://github.com/RDRM95/reaperwarCodexBuild/tree/edd906838759c17e68e02791430a5a91085547ba). NextGen’s first visual pass stays on [main](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/main).

![Battle of Earth operations menu](docs/orbital/operations.jpg)

## Original live edition on Windows

The launcher below stays on the earlier live build. Use the portable download above for the cinematic candidate.

1. [Download the ready-to-play Windows ZIP](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/remaster-live.zip). Choose **Extract All** into a new, writable folder. This includes the tested game and its launcher. Use [Node.js 24 LTS](https://nodejs.org/en/download) and a browser with WebGL 2 and graphics acceleration.
2. Double-click **PLAY_APEX_FLEET.cmd**. Leave the window open while playing. If a browser tab does not open, visit [the local GPU game](http://127.0.0.1:5186/?profile=local-gpu). Close the launcher window when finished.
3. Double-click the same file each time you play. It checks for the latest tested remaster and downloads only changed game files. If GitHub is unavailable, it opens a verified local copy. You can make a desktop shortcut. Keep Windows security protections enabled.

**Upgrading from the original launcher** takes one new ZIP. Extract it separately. Use the same browser profile and address to retain remaster saves. The game works offline even on first use with the ready-to-play ZIP. Git and npm installs are unnecessary for players.

[Offline and recovery options](docs/PLAYER.md) include `--offline`, `--previous` and `--bundled`. The launcher listens only on this PC. The Local GPU profile selects Ultra rendering and a simulation worker on first use. The browser chooses the graphics adapter. Lower quality in Settings if needed. Use **Ctrl+Alt+Up / Down** for interface size and **Ctrl+Alt+0** to reset it.

**Saves** belong to a browser profile and site address. To bring an original Reaper War save across, choose **Settings → Export save data** there first. Keep that backup. In the remaster use **Settings → Import save data** in a fresh profile or after exporting your existing remaster data. The two builds use separate local addresses. The first NextGen visual pass has a different save format.

## Deploy 2,048 ships per side

**Fleet builder → Strict Lore → 2,048 vs 2,048 → Launch** fields 4,096 individual vessels. For an immediate firefight, set the starting distance to 24 km. Choose **1,024 vs 1,024** or **128 vs 128** for lighter settings. The 96 Shipyard entries count different classes. You can keep editing the numbers.

**Measure your PC** with **Settings → Benchmark → Armada (4,096 ships)**. It spends a minute at 1× in a 24 km engagement with your current graphics and simulation thread. Keep the tab in front. Check both the simulation rate and frame rate. The [Armada measurements](docs/armada/pace/README.md) explain how to read them.

[![Alliance and Reaper formations with all 2,048 allied ships under command](docs/armada/command.jpg)](docs/armada/README.md)

Click a fleet name to select it, **Show ships** to page through individual hulls or **Flagship** to watch either fleet's lead vessel. Return with **1**. In large battles the number next to **Simulation** measures how fast the battle actually runs.

[Reaper roles, graphics comparisons, performance measurements and 48 combat trials](docs/armada/README.md)

**Which branch?** Play this version through [remaster-live](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/remaster-live). This branch, `remaster`, holds its source. [main](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/main) is the separate NextGen 1.1 cinematic edition with 16 classes.

## Explore the Orbital Atlas

Open **Atlas** from the main menu. Drag to orbit and use the wheel to zoom. Switch from Earth to Luna, Palaven to Menae or Nanus, the Charon Relay to Pluto, or the Citadel to its Presidium. Choose **Plan battle** to take the selected location into Fleet builder.

Try **Collector Base → Plan battle → Load Omega 4 fleets** for an encounter in the galactic core or **Dark Space → Plan battle → Load Rim expedition fleets** to face the Reapers beyond the Milky Way. You can also keep your own fleets.

[![View back towards the Milky Way](docs/orbital/dark_space.jpg)](docs/orbital/README.md)

[Atlas and cockpit gallery](docs/orbital/README.md) · [96 ship silhouette measurements](docs/orbital/fleet-audit.md) · [Earth and Moon map sources](docs/orbital/globes.md)

## Inspect your ships

Open **Shipyard**, pick a faction or search for a name, then choose **Expand**. Switch between **Base hull** and **Remaster** to compare the original geometry and its extra fittings at the same angle and scale. Both use the same inspection lights. Drag to orbit, scroll to zoom, or try the bow, stern, side and top presets. Check the statistics below the viewport for the active timeline.

[![Kilimanjaro before and after](docs/remaster/alliance_dreadnought.jpg)](docs/remaster/alliance_dreadnought.jpg)

[Alliance Omaha](docs/remaster/alliance_omaha.jpg) · [Black Fleet Omaha](docs/remaster/cerberus_omaha.jpg) · [Turian cruiser](docs/remaster/turian_cruiser.jpg) · [Asari cruiser](docs/remaster/asari_cruiser.jpg) · [Reaper capital](docs/remaster/reaper_capital.jpg) · [More comparisons](docs/remaster/README.md)

## Play a battle

- **Operations** opens on Earth, Palaven or Thessia. Choose **All 62** to browse the full roster of battles. **Quick Battle** opens the original mission setup with world-state choices, timeline, theatre, seed and force counts. The instant estimate and real-time battle are separate modes.
- **Fleet builder** opens Custom Battle. Add factions on either side, adjust counts, formation, arrival times and reinforcements, and save the setup. The Multiverse roster is available under compatible settings. Strict Lore retains the original restrictions.
- **Galactic campaign** keeps the original weekly simulation, connected systems, fleet movements, research, events, combat and saved campaigns. The post-war and AU civilisation routes remain separate.
- **Alternate timelines** includes the original rules editor. **Canon vs AU comparison** resolves the same engagement under different rules.

| Control | Action |
| --- | --- |
| Click / Shift+click | Select a ship / add to selection |
| Right-click enemy / friendly | Order an attack / follow the friendly ship |
| Double-click | Focus the camera |
| Drag / wheel / middle drag | Orbit / zoom / pan |
| Tab | Select the fleet |
| Space / [ / ] | Pause / slower / faster |
| H / O | Cycle HUD visibility / toggle tactical overlay |
| T | Theatre mode |
| Esc | Open the battle menu |

For a bridge view, follow a warship and choose **Cockpit**. Arrow keys turn your head. Press **H** twice from the full HUD for a clean frame. Follow a fighter and press **9** for the canopy. Side panels fold away in the cockpit. Use **Panels** to bring them back. The original empty bridge seats remain unoccupied.

![Campaign map](docs/remaster/campaign.jpg)

## Development and checks

For local source changes use `npm ci` then `npm run play`. The double-click launcher follows the tested [remaster-live](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/remaster-live) channel. Starting it from the source ZIP requires GitHub access on first use.

Every push to `remaster` runs the [Windows workflow](.github/workflows/windows-launcher.yml). It builds the game, tests the extracted player package with Edge, and publishes the same files to `remaster-live` only after the checks pass. The launcher resolves that public branch to a commit, verifies file sizes and SHA-256 hashes against its manifest, then switches its local cache. This trusts the GitHub repository and its publishing workflow. Only browser assets are updated. The launcher does not run downloaded install scripts or replace itself.

```console
node --test scripts/launcher.test.mjs
npm run check:parity
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

For a visual smoke test start `npm run preview` after building, then use `npm run check:remaster` in another terminal. Screenshots land in `e2e-screenshots/remaster`. Append `-- --menu-only` or `-- --battle-only --worker` to isolate either route. Reproduce the comparison stills, catalogue atlas and eight 4K mission backgrounds with `npm run art:gallery`, `npm run art:portraits` and `npm run art:operations`.

[Source fidelity](docs/REMASTER_PARITY.md) · [Verification and limitations](docs/orbital/README.md) · [AU worlds](docs/AU_WORLDS_AND_CIVILIZATIONS.md) · [Lore](LORE_REFERENCE.md) · [Original build notes](https://github.com/RDRM95/reaperwarCodexBuild/blob/edd906838759c17e68e02791430a5a91085547ba/README.md)

Historical design and QA documents imported from the original describe that project at the dates indicated. Use this page for remaster installation.

Unofficial, non-commercial fan project. Mass Effect belongs to its respective rights holders. Ships, scene artwork and sound in this branch use procedural models, rendering and synthesis. Barlow, Barlow Condensed and IBM Plex Mono are bundled through Fontsource under their open font licences.
