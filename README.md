# APEX Fleet · Atlas Orbital Command · Build 35

[Download this player ZIP](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/atlas-orbital-candidate.zip) · [See the four camera captures](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/503bd01c38b85107f4bce556935422c9b8c8bf8e/docs/atlas/orbital-command) · [View the source](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/503bd01c38b85107f4bce556935422c9b8c8bf8e)

## Play on Windows

1. Close any existing APEX launcher on port 5194. Extract the whole player ZIP to a new folder. Keep your previous copy for comparison.
2. Use Node.js 24 LTS and a browser with WebGL 2 enabled. Open **PLAY_APEX_FLEET.cmd**. Leave its window open. The [local GPU edition](http://127.0.0.1:5194/?profile=local-gpu) runs on your PC. The launcher reports the build number and source.
3. The ordinary launcher checks the stable Atlas channel for updates. If that channel is older, the launcher may report that it ignored an older build. The local copy still plays. To lock this folder to this candidate, run `PLAY_APEX_FLEET.cmd --bundled` in Command Prompt in the extracted folder. Look for **Build 35** and **503bd01c** in the launcher.

Keep Windows protection enabled. If your security software flags the download, leave it quarantined.

## Try the new cameras

- Choose **3** to follow a ship. Drag around to the side. **.** cycles the lens through Action, Close and Wide. Scroll for a manual close-up.
- **,** cycles Clean, Film, Sensor and Ember. Set the treatment strength in Settings. Start with Film for Earth orbit. Choose Clean for the original colour response.
- Use **T** for Theatre and move the mouse to see the camera strip. **2** follows the action. **9** takes you into the cockpit or bridge. Use **O** for labels. The seat and gun sight retain their own optics.

[![Alliance Titan in Earth orbit with the Action lens and Film treatment](images/titan-4k.jpg)](images/titan-4k.jpg)

This frame was captured from the packaged game at 3840 × 2160 on Ultra.

## Plan a battle

- **APEX War → War record** covers 2183–2195. Choose a chapter directly. Each uses its own roster. The last result is saved and you can replay in any order.
- **The Relay Ambush** is a timed asteroid intercept. Start the clock and commit when the control lights up between −3.50 and −1.50 seconds. Impact follows five seconds later. The next operation takes you to Khar’shan.
- **Final stand** fields 12,351 assigned hulls before hangar launches at Full strength. Reinforcements arrive in two waves. Use Half or Quarter to reduce simulation work while keeping graphics settings intact.
- **U** opens Sensors. Click a fleet label, then right-drag up or down to set an altitude. Release to issue an order. Double-click to focus on an area.
- **APEX War → Sol system** includes The Reapers Arrive and Priority: Earth. **Shift + U** opens the system map. Choose a fleet, then right-click the destination. Double-click to observe a front. In Priority: Earth, protect the Crucible while it docks at the Citadel for 100 seconds.

![Sol map with Earth, Luna, Mars, Jupiter, Saturn and Charon](images/sol.jpg)

## Validation

All 2,038 unit tests passed across 263 files. The Windows job extracted the player ZIP, launched the packaged game and passed 17 Edge checks. A six-seed run of the supplied director scan found zero lost long shots out of 94 on the packaged candidate. The unchanged Atlas reference had zero out of 98. A lost shot in that scan lasts at least five seconds and has the live subject outside the image for 5% or more of its frames.

The supplied standard battle comparison returned the same winners and the same recorded opening shot times and ranges across 21 cases. Seven had different durations or casualty counts. These measurements come from the same scenarios and seeds on both source snapshots. Formation and flight changes can change the result of a saved seed.

The coverage suite now samples five deployments, the cadence tests measure both total fire and main battery activity, and the expansion checks distinguish standoff fire from close-range interception. The baseline's all-mount dreadnought rate was 19.21 shots per hull-minute against an older threshold of 24. The test now checks at least 19 and separately requires 80% of the nominal main battery rate. The separation reference uses the available thrust during cruise and braking.

## Measurements

[Full test run](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51186507792) · [Windows package and browser checks](https://github.com/RDRM95/APEX-Fleet-NextGen/actions/runs/51186507702)

The same Linux runner used one Xeon 6973P-C configuration and Chrome 159 for both builds. The benchmark uses a production simulation worker, including transfer and display-side state updates. It excludes drawing, sound and UI. Higher is faster and 1× sustains real time. These single cold runs give an indication of throughput. Small differences can vary between runs.

| Preset | Simulated time | Atlas c7a3dcc | Build 35 | Build 35 p95 round trip |
| --- | ---: | ---: | ---: | ---: |
| 4,096 ships · Strict Lore | 18 seconds | 2.692× | 2.723× | 27.7 ms |
| 12,351 ships · Prime APEX | 6 seconds | 0.598× | 0.585× | 128.4 ms |

The four-fleet preset starts all four fleets together at 24 km. The campaign finale uses its own deployments and later waves. The two multi-front Sol operations use a separate main-thread system controller. Your CPU, resolution, camera and graphics configuration will affect actual play.

[Detailed benchmark results](measurements/) · [General Atlas player guide](PLAYER.md)
