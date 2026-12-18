# APEX Fleet · Reaper War Remastered

Play the original Reaper War simulator with a rebuilt presentation. This development branch starts from [the complete game at edd9068](https://github.com/RDRM95/reaperwarCodexBuild/tree/edd906838759c17e68e02791430a5a91085547ba). NextGen’s first visual pass stays on [main](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/main).

![Battle of Earth operations menu](docs/remaster/operations.jpg)

## Play on Windows

1. Install [Node.js 24 LTS](https://nodejs.org/en/download). Use an up-to-date Edge or Chrome with WebGL 2 and graphics acceleration.
2. On GitHub select the **remaster** branch, choose **Code → Download ZIP** and extract the whole folder. You can also clone this branch with Git.

   ```console
   git clone --single-branch --branch remaster https://github.com/RDRM95/APEX-Fleet-NextGen.git
   ```

3. Open the extracted or cloned folder containing `package.json`. Type `cmd` in the File Explorer address bar and press Enter. Run these commands in that window.

   ```console
   npm ci
   npm run play
   ```

4. The game opens at [127.0.0.1 on port 5186](http://127.0.0.1:5186/?profile=local-gpu). Leave the terminal open during play. Press Ctrl+C there to stop. On subsequent launches run only `npm run play`.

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
