# APEX Fleet · Reaper War Remastered

[Download the ready-to-play ZIP](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/remaster-live.zip). Choose **Extract All** into a new, writable folder. Use [Node.js 24 LTS](https://nodejs.org/) and a recent browser with WebGL 2 and graphics acceleration.

Double-click **PLAY_APEX_FLEET.cmd**. Keep its window open while playing. If the tab does not open, go to [the local game](http://127.0.0.1:5186/?profile=local-gpu). Close the launcher window when finished. You can make a Windows shortcut to the file. Leave the original files together.

## Fight a large battle

Open **Fleet builder → Strict Lore → 2,048 vs 2,048 → Launch**. The 96 classes in Shipyard can be deployed in any quantity your hardware can handle. The three size buttons replace the fleets in the editor. Choose **1,024 vs 1,024** for a lighter start. **Canon ME3 · Balanced** keeps the standard game balance.

In battle, click the fleet name to select the group. **Show ships** lets you find individuals. Click **Flagship** to ride with either fleet and press **1** to return. The number beside **Simulation** shows actual speed in large engagements. Reduce the fleet size if it consistently falls short. The speed buttons show the rate you asked for.

[See the fleets, Reaper behaviour and measured performance](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/remaster/docs/armada)

## Explore the new locations

Open **Atlas** beside Shipyard. Select **Earth → Luna** for a close view of the Moon. On Palaven, switch between Menae and Nanus. Drag the view and scroll to zoom.

For a custom encounter, choose **Collector Base → Plan battle → Load Omega 4 fleets** or **Dark Space → Plan battle → Load Rim expedition fleets** and launch. Skip the fleet preset to use your own ships. The station and debris are scenery.

Follow a fighter and press **9** for the cockpit. Use **Panels** to restore the fleet controls, or **H** to cycle display modes.

## Updates and saves

Each launch checks this repository's [tested build](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/remaster-live) and downloads changed game files. Look for **Reaper War Remastered** under the APEX logo and the build number in the browser tab. The launcher window also prints the source revision. A failed check or download leaves the local game playable. The ZIP includes a complete offline copy. The launcher uses Node's built-in libraries, keeps the update cache in `.apex-updates` and never rewrites itself. Keep Windows security protections enabled.

Use the same browser profile and the same local address to keep your saves and settings. Use **Settings → Export save data** for a backup, especially before opening an older build.

If you want to skip a check or recover an older build, open a terminal in this folder and use one of these commands.

| Command | Starts |
| --- | --- |
| `.\PLAY_APEX_FLEET.cmd --offline` | Latest verified local game |
| `.\PLAY_APEX_FLEET.cmd --previous` | Previous cached build or the bundled game |
| `.\PLAY_APEX_FLEET.cmd --bundled` | Original game from this ZIP |

These options apply to one launch. Double-click as usual to resume updates.

[Controls, game modes and source](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/remaster) · [Windows tests and publishing](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/workflows/windows-launcher.yml)

Unofficial, non-commercial fan project. Mass Effect belongs to its respective rights holders. Third-party licences for Three.js and the bundled fonts are in `licenses`. See [Earth and Moon map credits](licenses/orbital-maps.md) for NASA Earth Observatory, NASA/GSFC and Arizona State University sources.
