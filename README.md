# APEX Fleet · Reaper War Remastered

Play the original Reaper War simulator with a rebuilt presentation. This development branch starts from [the complete game at edd9068](https://github.com/RDRM95/reaperwarCodexBuild/tree/edd906838759c17e68e02791430a5a91085547ba). NextGen’s first visual pass stays on [main](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/main).

![Battle of Earth operations menu](docs/remaster/operations.jpg)

## Play on Windows

1. [Download the remaster ZIP](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/remaster.zip) and choose **Extract All** in File Explorer.
2. Open the extracted folder and double-click **PLAY_APEX_FLEET.cmd**. Keep it beside `package.json`. The launcher uses your installed Node.js and npm. It installs missing or outdated dependencies from the lockfile on first use and reuses them on subsequent launches.
3. Leave the launcher window open while playing. If a browser tab does not open once Vite is ready, visit [the local GPU game](http://127.0.0.1:5186/?profile=local-gpu). Close the launcher window when finished. Double-click the same file to play again.

If you already extracted this remaster, you can [download the launcher alone](https://github.com/RDRM95/APEX-Fleet-NextGen/blob/remaster/PLAY_APEX_FLEET.cmd) using GitHub’s **Download raw file** button. Place it in that folder. It checks the project name before installing anything.

Use [Node.js 24 LTS](https://nodejs.org/en/download) if you need Node.js. Vite supports Node 20 from 20.19 onward, or Node 22.12 and newer. Use a current browser with WebGL 2 and graphics acceleration. The manual commands remain `npm ci` and `npm run play`.

This starts a local Vite server that listens on this PC. On first use the Local GPU profile selects Ultra rendering and a simulation worker. The browser chooses the graphics adapter. Lower quality in Settings if needed. Use **Ctrl+Alt+Up / Down** for interface size and **Ctrl+Alt+0** to reset it. Keep security protections enabled. This branch has no Windows executable or auto-updater.

**Saves** belong to a browser profile and site address. To bring an original Reaper War save across, choose **Settings → Export save data** there first. Keep that backup. In the remaster use **Settings → Import save data** in a fresh profile or after exporting your existing remaster data. The two builds use separate local addresses. The first NextGen visual pass has a different save format.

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

For a bridge view, follow a warship and choose **Cockpit**. Arrow keys turn your head. Press **H** twice from the full HUD for a clean frame. Fighters have their own canopy. The original empty bridge seats remain unoccupied.

![Campaign map](docs/remaster/campaign.jpg)

## Development and checks

```console
npm run check:parity
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

For a visual smoke test start `npm run preview` after building, then use `npm run check:remaster` in another terminal. Screenshots land in `e2e-screenshots/remaster`. Append `-- --menu-only` or `-- --battle-only --worker` to isolate either route. Reproduce the comparison stills, catalogue atlas and three 4K operation backgrounds with `npm run art:gallery`, `npm run art:portraits` and `npm run art:operations`.

[Source fidelity](docs/REMASTER_PARITY.md) · [Verification and limitations](docs/remaster/README.md) · [AU worlds](docs/AU_WORLDS_AND_CIVILIZATIONS.md) · [Lore](LORE_REFERENCE.md) · [Original build notes](https://github.com/RDRM95/reaperwarCodexBuild/blob/edd906838759c17e68e02791430a5a91085547ba/README.md)

Historical design and QA documents imported from the original describe that project at the dates indicated. Use this page for remaster installation.

Unofficial, non-commercial fan project. Mass Effect belongs to its respective rights holders. Ships, scene artwork and sound in this branch use procedural models, rendering and synthesis. Barlow, Barlow Condensed and IBM Plex Mono are bundled through Fontsource under their open font licences.
