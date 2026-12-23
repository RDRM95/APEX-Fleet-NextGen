# APEX Fleet · Atlas

## Play Atlas P10 · Cinematic candidate

[**Download the portable Atlas P10 player**](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51379263436/artifacts/17682121735) while signed into GitHub. Extract the ZIP and open **PLAY ATLAS CINEMATIC.html** in Chrome or Edge. This player comes from `6bc56fafa53d`. Keep the location fixed for browser saves.

Follow a warship with **3**, enter its bridge with **9** or open its gun camera with **8**. Use **O** to toggle tactical markings. The open brackets designate the current target. The two short arcs show charge. **TRACK** means the designated ship is in the firing arc and range. **AWAY** records a launch. Only a confirmed contact produces the inner hit marks. A separate battery can engage another ship.

This edition shares [the cinematic graphics pass](https://github.com/RDRM95/RDRM95-APEX-Fleet-Eclipse/tree/feature/eclipse-cinematic/docs/cinematic) with Eclipse 02. It includes curved command decks, solid damage surfaces, sealed wreck sections, drifting core discharges and distinct guided exhaust. Eclipse uses its own lighting and display options.

**Checks** include 2,093 unit tests, parity, type checking and offline browser launches with both the worker and main thread. GitHub retains the portable artifact for 60 days. To rebuild after expiry, use Node 24, run `npm ci` and then `node scripts/standalone-build.mjs`. Open `dist-standalone/reaperwar-standalone.html`.

**Atlas** is a ship overhaul built on [Convergence Build 8](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/62e77b768de9783358755e110c4484f3d6a2386a). Play the same defence of Earth or inspect individual ships under four lighting setups. In the Shipyard, a Reaper can unfold its limbs, curl its claws and open its shutters while you orbit the hull.

[**Shipyard comparisons**](docs/atlas/README.md) · [**113-class inventory**](docs/atlas/roster.md) · [**Controls and recovery**](docs/PLAYER.md)

**Large battles.** The public Windows launcher delivers Build 35. This branch adds a [Four fleets benchmark and measured optimisations](docs/armada/four-fleets/README.md) for 12,351 ships. For the latest test player, [download P9 for Windows](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51362857233/artifacts/17676130758) while signed in to GitHub. Extract it into a new folder and run **PLAY_ATLAS_PERFORMANCE.cmd**. Look for **Atlas / Build P9** and port **5195**. The test player uses its own saves and stays on P9. [Measurements and setup](docs/armada/four-fleets/movement/README.md)

## Original live edition on Windows

The launcher below stays on the earlier live build. Use the portable download above for the cinematic candidate.

1. [Download Atlas for Windows](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/atlas-live.zip) and **Extract All** to a new folder. The launcher uses [Node.js 24 LTS](https://nodejs.org/) and a browser with WebGL 2 hardware acceleration.
2. Double-click **PLAY_APEX_FLEET.cmd**. Keep the window open while playing. If needed, [open the local GPU game](http://127.0.0.1:5194/?profile=local-gpu).
3. For an optional model preview, [open Harbinger in the running game](http://127.0.0.1:5194/?profile=local-gpu&ship=harbinger&pose=charge&expand=1) or click **Shipyard** and type **Harbinger** into **Find a ship or role**. Switch from **Travel** to **Combat** to **Charge**. Drag to orbit, scroll to zoom and select **Static** to return to the neutral pose.
4. For a fleet action, choose **Convergence → Launch battle**. For a first run, leave **Vanguard**, **Standard** and **Director** selected. Choose **Return to command** to take control of the fleet. Press **Space** to pause and **T** for theatre mode.

Keep the whole extracted folder. The launcher checks this edition’s own update channel each time, with a verified local copy for offline play. It uses port 5194 for independent saves and settings. The [Build 8 launcher](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/convergence-live.zip) stays on Convergence, so keep it for comparison. Atlas has its own local saves. [Player guide, security and recovery options](docs/PLAYER.md)

**Which edition is running?** The Atlas player opens on port `5194` and shows the build number under the logo. The Convergence launcher opens on `5192`. If you have both, use the launcher inside `APEX-Fleet-NextGen-atlas-live`.

**Try the large battle.** Choose **Fleet builder → Prime APEX** to edit four fleets totalling 12,351 ships. The preset uses the reported fleet totals with a sample mix of classes and simultaneous arrivals.

## Watch a squadron

Press **N**, then **9**, for an allied fighter cockpit. Use **Shift + N**, then **9**, for an opposing pilot. **9** cycles allied pilots. The scope shows direction relative to the pilot. Mint chevrons with seat numbers mark the wing, cyan chevrons mark other allies and red diamonds mark hostiles. The arrow points towards a target beyond the glass. **O** toggles contacts, **1** returns to command.

Press **T** for theatre. Use **2** or **Auto** for the director, then **O** or **Tactical** to add annotations without changing your command display. The controls fade when you move the pointer away. Press **T** to leave. **[** steps from normal speed to 0.75×, **]** steps back.

[Flight deck gallery, ship refits and motion measurements](docs/atlas/flight-deck/README.md)

## Film a battle

Choose **Director studio → Play** on the main menu to watch a carrier pilot witness Klendagon firing over Earth. For continuous cockpit footage load **Fighter patrol**. In any battle press **I** to plan shots or **Shift + I** to start and finish a local recording. **5** follows long flights and returns to fleet coverage between them.

[See the fighter view, recording controls, sample instructions and shot timing](docs/atlas/director/README.md)

## Normandy flight

Choose **Fleet builder → Normandy flight** to fly four generations of Alliance ships at Charon. Try **Pincer wings**, **Carrier shell** or **Stepped echelon** and switch the formation sketch between plan and aft views. Enter a fleet total and choose **Resize** to scale the current mix.

[Shipyard gallery, sound comparison and play guide](docs/atlas/flight/README.md) · [Reference research prompt](docs/atlas/REFERENCE_SCOUT.md)

## Sovereign and Project Klendagon

**Fleet builder → Klendagon vs Sovereign · AU → Launch** sets up the new duel. Seed **52** gives a direct hit. [See the two ships, damage comparison and controls](docs/atlas/ENGAGEMENTS.md). [Native Windows development brief](docs/NATIVE_ENGINE_BRIEF.md).

[![Sovereign releasing a kinetic stream](docs/atlas/contacts/jet-8.webp)](docs/atlas/ENGAGEMENTS.md)

## Fleet builder

**Engagement range** sets the reach of main batteries for both sides. Extended adds 25% on fresh setups. Deep adds 50%. Standard uses the original values and applies to older saves and the duel.

**Battle seed** rolls a fresh number when you open the builder. The seed drives random choices such as hit rolls and AI timing. Type a number or tick **Lock seed** to reuse it. **Randomise** rolls again and turns off the lock.

**Defence line** places stations and platforms ahead of the mobile ships. When one side is fortified, its escorts guard the line against an advancing opponent until contact. Select **Advance past defences** to send them ahead early.

**Sublight travel** engages automatically on long approaches and draws on barrier power. Ships brake as they enter engagement range. Select a ship marked **»** to watch its speed and barriers. Large capital columns now form parallel files with their largest ships near the front.

**FTL approach** becomes available at 140 km in the current builder. Choose **Sublight** to stay on the normal approach or **Wait & align** to hold the fleet for formation changes. At 300 km and beyond you can also set automatic jumps. You have six seconds of battle time to abort. Mobile reinforcements arrive with the Convergence light trails and sound even with approach FTL off.

[Opening tactics and rematches](docs/PLAYER.md#custom-battles)

## Shipyard

[Compare the Titan with Atlas Build 12](docs/atlas/alliance_titan-from-12.webp) or [open it in a running Atlas game](http://127.0.0.1:5194/?profile=local-gpu&ship=alliance_titan&expand=1). Its swept lower keels frame a continuous central spine. The bridge, ten drives and four raised deck housings follow the long profile of the original Alliance design.

An earlier Sovereign-class capital in the **Charge** pose, captured directly in the expanded Shipyard. Select the image for a matched four-angle comparison with Build 8. [Open the gallery](docs/atlas/README.md) to see the destroyer, Harbinger, the Ascendant, the Titan and the other featured ships.

[![Sovereign-class ship in Charge pose](docs/atlas/shipyard.webp)](docs/atlas/reaper_capital.webp)

[![Sovereign in combat over Earth at 3840 × 2160](docs/atlas/sovereign-earth-4k.jpg)](docs/atlas/sovereign-earth-4k.jpg)

[Earth orbit in 4K](docs/atlas/sovereign-earth-4k.jpg) · [Alliance Titan in combat](docs/atlas/titan-earth.jpg) · [Camera and battle settings](docs/atlas/README.md#above-earth)

## The defence of Sol

**Every Earth Answers** is the Convergence crossover operation. A damaged relay carries the Alliance distress call into other universes. The Alliance and turians are already fighting when the first reply reaches Earth.

[![The arrival schedule and 3D inspection of an Imperial Meridian](docs/convergence/briefing.webp)](docs/convergence/briefing.webp)

Thirteen allied navies face two Reaper waves. The salarians, asari, quarians, geth and an independent Cerberus join the defence. The UNSC arrives with the Swords of Sanghelios close behind. Starfleet covers the evacuation lanes. Harbinger leads a second assault, and Battlefleet Terra, the Galactic Empire and Super Earth answer in the final stretch.

[![The Imperial Expedition arrives above Earth](docs/convergence/imperial-arrival.webp)](docs/convergence/imperial-arrival.webp)

[See the second Reaper wave in the same battle](docs/convergence/second-wave.webp)

Select a row in **Fleet arrivals** to examine ships before battle. Each new fleet enters the simulation at its scheduled time, or earlier if its side collapses. Director follows real arrivals. Tactical keeps the map open. The ships remain under your command after the score and transmissions end. Destroy the opposing fleet or finish eight minutes with a greater proportion of your starting strength. A difference below eight percentage points is a draw.

| Battle size | Allied ships | Reapers on Standard | Reapers on Last stand |
| --- | ---: | ---: | ---: |
| Vanguard | 177 | 67 | 96 |
| Armada | 708 | 268 | 384 |
| Galactic | 2,478 | 938 | 1,344 |

Counts include scheduled reinforcements and exclude launched fighters. All four flagships scale with the fleet. **Galactic** can tax the simulation, especially with Oculus swarms. Use the simulation rate alongside the frame counter when comparing sizes.

## Fielding named ships

In **Fleet builder**, search for **unique** in the ship list for the appropriate faction. Set the quantity like any other design. Sovereign, Project Klendagon, Normandy SR-2, Normandy SR-3 and Utah SR-4 can serve in multiple fleets, on either side and in reserve. Numbered copies keep their class name. SR-2s receive individual Alliance names. Timeline and faction rules still apply.

**Only the first SR-2 to deploy** is the SSV Normandy with Shepard and Joker. The other SR-2s take normal damage and never inherit the crew. In Director studio, choose **Normandy** to stay with Shepard or **SR2** to include sister ships.

Add an SR-2 in **Fleet builder** to reveal **Conditions → Normandy plot armour**. It starts on. While any ally is fighting, even a fighter or another SR-2, lethal hits become glancing blows. Turn it off for ordinary damage and no automatic escape. Joker keeps his flying style either way.

When the last escort falls, Normandy becomes vulnerable immediately. With plot armour enabled, Joker can try one emergency jump if no friendly reserves are due. A solo Normandy waits until hull integrity drops below 35%. The battle seed gives a 55% chance of an open lane. The drive takes 2.5 seconds to charge, and a hit can still kill the ship. Taking the helm cancels the attempt. A successful jump saves the crew and concedes the battle.

## Four new fleets

| Navy | Classes | Fleet behaviour |
| --- | --- | --- |
| Swords of Sanghelios | Dawn, Vigil, Talon | Shielded groups close quickly and spread across the approach. |
| Starfleet | Odyssia, Wayfarer, Kestrel | Fast shield recovery and broad coverage help screen damaged ships. |
| Galactic Empire | Meridian, Palisade, Sabre | A temporary truce brings a slow, heavily armoured line to Sol. |
| Super Earth | Bastion, Vanguard, Picket | The Helldiver relief fleet brings numerous unshielded ships into close combat. |

[![Shipyard renders of the twelve original classes](docs/convergence/roster.webp)](docs/convergence/roster.webp)

**Fleet builder → Convergence AU · vs Reapers** offers each expedition separately and all four together. You can change the counts, opponents, map and formations. The original hulls and cross-universe balance estimates belong to this fan-made alternate timeline. Strict Lore and the strategic campaign keep their existing rosters.

The [Atlas source](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/feature/atlas-overhaul) is separate from [Convergence](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/feature/convergence), [remaster](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/remaster) and [main](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/main). Compare any of them without replacing another installation.

## Deploy 2,048 ships per side

**Fleet builder → Strict Lore → 2,048 vs 2,048 → Launch** fields 4,096 individual vessels. For an immediate firefight, set the starting distance to 24 km. Choose **1,024 vs 1,024** or **128 vs 128** for lighter settings. The 113 Shipyard entries count different classes. You can keep editing the numbers.

**Measure your PC** with **Settings → Benchmark → Armada (4,096 ships)**. It spends a minute at 1× in a 24 km engagement with your current graphics and simulation thread. Keep the tab in front. Check both the simulation rate and frame rate. The [Armada measurements](docs/armada/pace/README.md) explain how to read them.

[![Alliance and Reaper formations with all 2,048 allied ships under command](docs/armada/command.jpg)](docs/armada/README.md)

Click a fleet name to select it, **Show ships** to page through individual hulls or **Flagship** to watch either fleet's lead vessel. Return with **1**. In large battles the number next to **Simulation** measures how fast the battle actually runs.

[Reaper roles, graphics comparisons, performance measurements and 48 combat trials](docs/armada/README.md)

## Explore the Orbital Atlas

Open **Star map** from the main menu. Drag to orbit and use the wheel to zoom. Switch from Earth to Luna, Palaven to Menae or Nanus, the Charon Relay to Pluto, or the Citadel to its Presidium. Choose **Plan battle** to take the selected location into Fleet builder.

Try **Collector Base → Plan battle → Load Omega 4 fleets** for an encounter in the galactic core or **Dark Space → Plan battle → Load Rim expedition fleets** to face the Reapers beyond the Milky Way. You can also keep your own fleets.

[![View back towards the Milky Way](docs/orbital/dark_space.jpg)](docs/orbital/README.md)

[Atlas and cockpit gallery](docs/orbital/README.md) · [108 ship silhouette measurements](docs/orbital/fleet-audit.md) · [Earth and Moon map sources](docs/orbital/globes.md)

## Inspect your ships

Open **Shipyard**, pick a faction or search for a name, then choose **Expand**. Switch between **Base hull** and **Remaster** to compare the original geometry and its extra fittings at the same angle and scale. Both use the same inspection lights. Drag to orbit, scroll to zoom, or try the bow, stern, side and top presets. Check the statistics below the viewport for the active timeline.

[![Kilimanjaro before and after](docs/remaster/alliance_dreadnought.jpg)](docs/remaster/alliance_dreadnought.jpg)

[Alliance Omaha](docs/remaster/alliance_omaha.jpg) · [Black Fleet Omaha](docs/remaster/cerberus_omaha.jpg) · [Turian cruiser](docs/remaster/turian_cruiser.jpg) · [Asari cruiser](docs/remaster/asari_cruiser.jpg) · [Reaper capital](docs/remaster/reaper_capital.jpg) · [More comparisons](docs/remaster/README.md)

## Play a battle

- **Operations** opens on Earth, Palaven or Thessia. Choose **All 63** to browse the full roster of battles. **Quick Battle** opens the original mission setup with world-state choices, timeline, theatre, seed and force counts. The instant estimate and real-time battle are separate modes.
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
| I / Shift + I | Director studio / start or finish a recording |
| 5 | Long shot camera |
| ? | Search controls |
| Y / P | Toggle Watch / side panels |
| J / K / N | Cycle warships / chase a fighter. Hold Shift for opponents |
| Esc | Open the battle menu |

For a bridge view, follow a warship and choose **Cockpit**. Arrow keys turn your head. Press **H** twice from the full HUD for a clean frame. Follow a fighter and press **9** for the canopy. Use **Command** or **1** to bring back the fleet controls. The original empty bridge seats remain unoccupied.

![Campaign map](docs/remaster/campaign.jpg)

## Development and checks

For local source changes use `npm ci` then `npm run play`. The double-click launcher follows the tested [atlas-live](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/atlas-live) channel. Starting it from the source ZIP requires GitHub access on first use.

Every push to `feature/atlas-overhaul` runs the [Windows workflow](.github/workflows/windows-launcher.yml). It builds the game, tests the extracted player package with Edge, and publishes the same files to `atlas-live` only after the checks pass. The launcher resolves that public branch to a commit, verifies file sizes and SHA-256 hashes against its manifest, then switches its local cache. This trusts the GitHub repository and its publishing workflow. Only browser assets are updated. The launcher does not run downloaded install scripts or replace itself.

```console
node --test scripts/launcher.test.mjs
npm run check:parity
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Run `npx playwright test e2e/convergence.spec.ts` for the mission and `node scripts/convergence-gallery.mjs` to render its recognition guide.

For a visual smoke test start `npm run preview` after building, then use `npm run check:remaster` in another terminal. Screenshots land in `e2e-screenshots/remaster`. Append `-- --menu-only` or `-- --battle-only --worker` to isolate either route. Reproduce the comparison stills, catalogue atlas and eight 4K mission backgrounds with `npm run art:gallery`, `npm run art:portraits` and `npm run art:operations`.

[Source fidelity](docs/REMASTER_PARITY.md) · [Verification and limitations](docs/orbital/README.md) · [AU worlds](docs/AU_WORLDS_AND_CIVILIZATIONS.md) · [Lore](LORE_REFERENCE.md) · [Original build notes](https://github.com/RDRM95/reaperwarCodexBuild/blob/edd906838759c17e68e02791430a5a91085547ba/README.md)

Historical design and QA documents imported from the original describe that project at the dates indicated. Use this page for Convergence installation.

Unofficial, non-commercial fan project. Mass Effect belongs to its respective rights holders. Ships, scene artwork and sound in this branch use procedural models, rendering and synthesis. Barlow, Barlow Condensed and IBM Plex Mono are bundled through Fontsource under their open font licences.
