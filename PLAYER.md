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

## Custom battles

### Normandy flight

Choose **Normandy flight** and set the seed to **52** for an eleven-ship interception at Charon. Search **Shipyard** for **SR-2**, **SR-3** or **Utah** to inspect each unique ship. [See the ships and hear the new Reaper discharge](atlas/flight/README.md).

### Size and arrange a fleet

Enter a total in the fleet card and press **Enter** or **Resize**. You can paste **5,694**. Resizing keeps assigned unique ships and scales the repeatable classes already present. Use **Undo** to reverse a count edit. Search by name or role, choose **In fleet** to show assigned classes and set a step of **1**, **10**, **100** or **1,000**. **Shift** multiplies the step by ten. Unique ships remain limited to one.

Select **Pincer wings** for two flanks, **Carrier shell** for escorts at two heights or **Stepped echelon** for a sloping line. Click the preview to switch between **Plan** and **Aft view**. Set **Close**, **Standard** or **Wide** spacing. Formation and spacing also appear in live orders. The preview shows the ordered layout before opening manoeuvres and collision clearance.

### Change formation in flight

Press **M** to open **Formation control** without pausing the battle or changing camera. Choose a fleet or all friendly fleets. Point to a formation to preview it. Press **1–9** while the panel is open to apply the matching pattern. Try **7** for Pincer wings, change the spacing, then compare **Hold formation** and **Attack**. **Esc** closes the panel. The chart samples large fleets above 1,800 ships. Every ship still receives a station.

**Follow** projects the names and markers at the same instant as the moving hull. In **Cockpit**, look for the hollow velocity marker on crewed fighters. It shows where the fighter is moving, which can differ from its heading. **H** cycles the interface. On a short display, press it twice from the full HUD to see the top of the bridge.

### Try the new ships

Choose **Klendagon vs Sovereign · AU**, set seed **52** and launch to see the 94 km encounter. The prototype has three charges and a 90 second recharge. It takes at least eight seconds to release the first shot. In Shipyard, search **Sovereign** for the unique ship or **reaper_capital** for the standard capital.

**Engagement range** changes the reach of both sides’ main batteries. Standard preserves the previous reach. Extended adds 25% and is the default in a new custom setup. Deep adds 50%. The distance controls still set the starting separation.

Press **?** to find a shortcut. **Y** toggles Watch and **P** toggles panels. Cycle warships with **J** and **K** or chase a fighter with **N**. Hold **Shift** to browse opponents.

### Watch a volley

Start at **1×**. Press **[** once for **0.75×** or **]** to return to normal. The speed control changes playback for the whole battle. You can still pan a camera while paused. For a comparison, use the same seed and starting distance. More ships can reach combat together after a long approach.

A mass round leaves a white-blue streak. A guided torpedo carries a visible engine and wake. Watch a Reaper from slightly off its nose to see the aperture gather red light before a discharge. A ship that arrives ready to fire may skip the buildup. [Compare the effects and footage notes](atlas/earth-volley.md).

### Read impacts

A barrier is invisible at rest. A strike lights the armour contour at the point of impact. A widening ragged edge means the local field is failing. Subsequent bare hull hits heat the plating directly. A HADES round that gets inside produces a second, delayed burst at the entry wound. Its field and hull effects depend on how much of the strike actually reached each layer.

[Replay a HADES penetration against Sovereign](atlas/ENGAGEMENTS.md#replay-the-omaha-hit) with the Cerberus Black Fleet Omaha at 54 km.

### Choose a seed

Open **Fleet builder**. The **Battle seed** is the starting number for random choices like AI timing and hit rolls. The number you see is used for that launch. Changing the roster or visiting a different part of the editor keeps it stable. Each fresh setup rolls again unless **Lock seed** is checked. Typing a number locks it, including zero. **Randomise** gives you a new number and unlocks it. **Save setup** remembers the lock. Older saves with the previous default of 42 start in automatic mode. Other saved seed values stay locked.

The clock tooltip and results show the seed. For a repeatable comparison use the same build, fleets, rules, orders and timing. Choose **Replay battle** to keep the seed or **Re-run with new seed** to roll again.

### Defend a line

Fixed gun platforms, batteries and orbital stations deploy ahead of the fleet, including on the second side and in later waves. When only one side has a fortified line, its supporting ships on the default attack order wait for an approaching opponent until contact. Select **Advance past defences** to release them early. If both sides have installations, mobile forces can close normally. Fixed installations stay put. If both sides consist only of installations, set a close start within their firing range.

### Bring the rear ranks into battle

Choose **Fleet builder → Klendagon vs Sovereign · AU**, set the starting distance to **240 km** and launch. Leave the fleet on **Sublight**. Select Klendagon in the roster. **»** indicates travel, and the status panel shows the barrier draw. Watch it brake as the opponent comes within reach. At the preset’s original 94 km it can already engage and stays at combat speed.

Mobile ships use travel automatically when the approach would take too long at normal speed. The formation advances together, then distant wings and rear ranks can close the remaining gap individually. Large capital columns use parallel lanes and put their largest hulls near the front. Fighters and fixed defences do not use travel.

Travel diverts up to 1.8% of maximum barrier charge per second, leaving a 65% reserve against the drain alone. Incoming hits can reduce it further. Travel pauses normal recharge, costs no hull points and cannot restore depleted barriers. Under fire the ship drops out of travel. The normal three-second recovery delay after a hit still applies. Taking the helm, holding position or charging FTL also interrupts travel. A ship already at speed needs room to slow down.

### Cross a long opening

1. In **Fleet builder**, drag **Starting distance** to **140 km** or more. Launch and look for the approach controls in the orders panel. **Wait & align** keeps the fleet centre in place while ships get into position. The opponent keeps moving. **Sublight** starts or resumes a normal approach.
2. **Engage FTL** begins a six-second charge. Use **Abort FTL** to cancel before departure. Switch to **Follow** or **Cockpit** for the 1.6-second passage. Watch a planet pass outside the window. Formation members travel together and leave at least 80 km to the enemy screen.
3. For simultaneous automatic jumps, use **Set 300 km for automatic FTL options**. At 300 km and up, **Manual** leaves the choice to you while the AI charges. **Choose in battle** keeps the AI at sublight. **Off** disables opening jumps.

Each mobile fleet gets one completed opening jump. A fleet containing fixed installations or consisting only of fighters cannot jump. Holding, guarding, engine damage, individual orders or incoming fire may prevent departure. The fleet needs clearance at both ends. A remaining gap under 102 km closes the opportunity in the new approach mode. Older saved configurations retain their previous opening rules.

**Reinforcements** use their scheduled arrival and visual effect independently of this setting. To see the effect without a long approach, add a second fleet, give it a delay and use Director view. Only mobile hulls leave wakes. [Alliance arrival](atlas/arrival-alliance.png) · [Reaper arrival](atlas/arrival-reaper.png)

## Director studio

From Operations choose **Director studio → Play** to watch the Rift patrol demonstration. To set up your own version, use **Fleet builder → Rift patrol → Direct**. Keep seed **2186** for the original flight. Select **Fighter patrol** to stay in a cockpit throughout a battle.

**I** opens the editor. Write a line like “When the Reapers fire, cut to a fighter cockpit for 6s at half speed” and choose **Apply to shot list**. Check the shots before playback. Save the fleet setup and camera plan separately. **Record & play** captures the game canvas with game sound where available. Press **Shift + I** to start or finish a take, and **T** to leave theatre. Files download locally in MP4 or WebM format. A take ends after five minutes, at 512 MB or when the tab is hidden.

[Illustrated filming guide and shot timing](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/feature/atlas-overhaul/docs/atlas/director)

## Fleet command and cameras

Click a fleet name to select the group. **Show ships** lets you find individuals. Click **Flagship** to ride with either fleet and press **1** to return. The number beside **Simulation** shows the actual pace. Reduce the battle size if it consistently falls below your requested speed.

Press **5** for Long shot. It waits for a readable flight and holds one track through the action. Press **1** for Tactical. **Auto** overlay detail adapts as you zoom. **Radio log** shows the last 48 transmissions and lets you choose All, Allied or Off for live captions.

Press **N**, then **9**, for an allied fighter cockpit. Use **Shift + N**, then **9**, for an opposing pilot. **9** cycles allied pilots. The scope shows direction relative to the pilot. Mint chevrons with seat numbers mark the wing, cyan chevrons mark other allies and red diamonds mark hostiles. The arrow points towards a target beyond the glass. **O** toggles contacts, **1** returns to command.

Press **T** for theatre. Use **2** or **Auto** for the director, then **O** or **Tactical** to add annotations without changing your command display. The controls fade when you move the pointer away. Press **T** to leave. **[** steps from normal speed to 0.75×, **]** steps back.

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
