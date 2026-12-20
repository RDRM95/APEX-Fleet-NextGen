# APEX Fleet · Atlas

## Play on Windows

1. [Download the Atlas ZIP](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/atlas-live.zip) and choose **Extract All**. Use a new, writable folder so your existing APEX installation stays separate.
2. Install [Node.js 24 LTS](https://nodejs.org/) if needed. Use a recent browser with WebGL 2 and graphics acceleration enabled.
3. Double-click **PLAY_APEX_FLEET.cmd**. Keep its window open while playing. If the tab does not open, visit [the local GPU game](http://127.0.0.1:5194/?profile=local-gpu).
4. Close the launcher window when finished. Leave the files together. You can make a Windows shortcut to the launcher.

Keep Windows security protections enabled. If Defender flags a download, leave it quarantined and check **Windows Security → Protection history**.

**Check the edition.** In the main menu, look under the APEX Fleet logo for **Atlas / Build** and the build number. The Atlas player opens on port `5194`. Convergence runs independently on `5192`. The ZIP for playing is named `APEX-Fleet-NextGen-atlas-live.zip`.

## Inspect a ship

Open **Shipyard** and search for a ship or role. Select a model, then choose **Expand**. Drag to orbit, scroll to zoom or use **Spin** for a slow turn. Switch the lighting to inspect the hull from different angles. **Base hull** hides the close-range fittings. Choose **Remaster** to restore them.

With Atlas running, [open Harbinger in Charge pose](http://127.0.0.1:5194/?profile=local-gpu&ship=harbinger&pose=charge&expand=1). This is an optional model preview. Press **Esc** to leave the expanded view.

To open it manually, type **Harbinger** in **Find a ship or role** and select the ship. Switch the pose from **Travel** to **Combat** to watch the four shoulders open. **Charge** retracts the shutters and lights the inner chamber. Select **Static** to stop the movement. With reduced motion enabled, these changes happen immediately. These controls also appear on the Sovereign class, destroyer, Ascendant and both Axiom hulls.

[Compare the Shipyard with Build 8](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/feature/atlas-overhaul/docs/atlas)

## Defend Earth

Choose **Convergence** on the main menu to open **Every Earth Answers**. Select a fleet in **Fleet arrivals** to inspect its ships and arrival time. Start with **Vanguard**, **Standard** and **Director**, then choose **Launch battle**.

Command allied fleets as they arrive. **Director** follows the arrivals, while **Tactical** keeps you on the command map. Choose **Armada** or **Galactic** to increase fleet sizes. **Last stand** adds more Reapers to both waves.

To load the 12,351-ship battle, select **Fleet builder → Prime APEX**. Its four fleets match the reported totals. The example mix includes 5,000 fighters already in flight. All four fleets appear together by default. Adjust the class counts or delay a group before choosing **Launch**. This is a demanding simulation even on a powerful graphics card.

For a custom engagement, open **Fleet builder → Convergence AU · vs Reapers**. Pick one navy or **All four fleets · Temporary truce**. This replaces both fleets and their reinforcements, keeping your chosen battlefield. The crossover uses alternate-universe balance estimates.

## Fleet command and cameras

Click a fleet name to select the group. **Show ships** lets you find individuals. Click **Flagship** to ride with either fleet and press **1** to return. The number beside **Simulation** shows the actual pace. Reduce the battle size if it consistently falls below your requested speed.

Follow a fighter and press **9** for the cockpit. Use **Panels** to restore the fleet controls, or **H** to cycle display modes.

Open **Star map** beside Shipyard to explore the planets, moons and stations. Drag to orbit and scroll to zoom. Select **Plan battle** to open Fleet builder at the chosen location.

## Updates and saves

Each launch checks [the tested Atlas build](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/atlas-live) and downloads changed game files. The tab title displays **Atlas** and the build number. The launcher prints the source revision. If an update fails, the last verified local build remains playable. The ZIP includes a complete offline copy.

Atlas stores updates in `.apex-updates/atlas` inside its own folder. It never rewrites the launcher. Its local address uses port **5194**, so your browser keeps these saves and settings separate from other APEX editions. Use the same browser profile and local address each time. For a backup, use **Settings → Export save data** before trying an older build.

For offline play or recovery, open a terminal in the extracted folder and run one of these commands.

| Command | Starts |
| --- | --- |
| `.\PLAY_APEX_FLEET.cmd --offline` | Latest verified local game |
| `.\PLAY_APEX_FLEET.cmd --previous` | Previous cached build or the bundled game |
| `.\PLAY_APEX_FLEET.cmd --bundled` | Original game from this ZIP |

These options apply to one launch. Double-click as usual to resume updates.

[Controls, game modes and source](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/feature/atlas-overhaul) · [Atlas Windows builds](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/workflows/windows-launcher.yml?query=branch%3Afeature%2Fatlas-overhaul)

Unofficial, non-commercial fan project. The fictional settings belong to their respective rights holders. Third-party licences for Three.js and the bundled fonts are in `licenses`. See [Earth and Moon map credits](licenses/orbital-maps.md) for NASA Earth Observatory, NASA/GSFC and Arizona State University sources.
