# Normandy flight at Charon

Choose **Fleet builder → Normandy flight**. Set **Battle seed** to **52** and launch. Four generations of Alliance ships engage seven Cerberus ships, including the Black Fleet Omaha, at 54 km. The opening is repeatable. Orders and piloting can change the outcome.

![In-engine Shipyard views of Normandy SR-2, Normandy SR-3 and Utah SR-4](lineage.webp)

Each row is framed independently. Open **Shipyard**, search by registration and choose **Expand** for an orbit view. These local links work while the Atlas launcher is running.

| Ship | Length | What to try |
|---|---:|---|
| [SSV Normandy SR-2](http://127.0.0.1:5194/?profile=local-gpu&ship=normandy_sr2&expand=1) | 216 m | Follow the ship in a heavy engagement. Joker jinks and can save a nearly destroyed hull. Manual helm retains control. |
| [SSV Normandy SR-3](http://127.0.0.1:5194/?profile=local-gpu&ship=normandy_sr3&expand=1) | 640 m | Try a flanking pass with the APEX command cruiser. Compare its split nacelles and upper armour to the SR-2. |
| [SSV Utah SR-4](http://127.0.0.1:5194/?profile=local-gpu&ship=utah_sr4&expand=1) | 1,040 m | Hold one target for six simulation seconds. Garrus progressively improves the main battery’s hit chance by up to 12% relative, capped at 98% before coordination modifiers. Changing target resets the bonus. |

The SR-1 slot uses a class with a generated ship name. The three later hulls carry the Unique label. You can field any number on either team and in scheduled arrivals. The repeatable Normandy-class Thanix frigate remains available. The SR-3 and Utah are original APEX designs. Their dimensions are alternate-timeline choices. All three share the same maximum speed, acceleration and turn rate. Utah also matches the SR-2’s signature and countermeasures.

Only the first SR-2 to deploy in the battle is **SSV Normandy SR-2**. If two groups arrive together, the deployment roster breaks the tie. The ship inspector identifies **Shepard & Joker**. Additional SR-2s have regular crews, take full damage and never inherit the hero role.

Joker can evade a fatal hit while any friendly ship is still in the fight, including a sister SR-2, a launched fighter or a fixed defence. Ships that have escaped, unlaunched fighters and pending reinforcements do not count. Barriers can collapse and hull damage can leave a single point. Losing the last ally removes protection immediately. An arriving ally can restore cover if Normandy is still alive. Nothing resurrects a destroyed ship.

## Watch a Reaper discharge

Use **Fleet builder**, put an Alliance dreadnought opposite a Reaper capital, set **24 km** and launch. Use **Shift+J** to change sides and slow the battle to **0.25×** to follow the moving front. Turn on battle audio outside vacuum mode and listen at normal speed.

[Listen to the sound comparison](reaper-comparison.wav) with the previous version first and the revised one at 4.4 seconds. This recording uses the game’s synthesizer in a Chromium offline audio context.

![Molten front contacting a hull in a controlled battle](surge.webp)
![Same discharge late in its cycle](decay.webp)

A capital’s first crest peaks at 0.10 seconds. Subsequent crests follow every 0.55 seconds, losing pressure until the tail breaks up. These are simulator timings. A full uninterrupted burst carries the same raw damage budget as before. Timing can change the result when a ship crosses the stream or a barrier fails partway through. A miss continues visually to twice normal range, with no extra collision checks beyond normal reach. Other missed beams taper into space without an impact flash.

The Reaper stream uses six triangles per visible instance in a shared draw. Mass accelerator rounds carry a short wake, a bright leading point and a blue-violet fringe. The trail study used the original Space Combat frame in the supplied atlas (MEIMG-007). The standard lighting, reduced flash and distance settings still apply.

## Charon, the Citadel and Earth

In **Star map**, select **Charon Relay / Pluto** and switch to **Relay core**. Inspect the counter-rotating rings, then switch to Pluto. At **The Citadel, Serpent Nebula**, inspect the five wards and move to the Presidium.

| Charon | Citadel |
|---|---|
| ![Charon relay](relay.webp) | ![Citadel wards](citadel.webp) |

![Presidium close-up](presidium.webp)

![Earth at the terminator](earth.webp)

Earth and Luna use the project’s existing [map sources](../../orbital/globes.md). Atmospheric lighting, terrain relief, cloud shadows and synthetic city lights depend on the world and quality setting. Fictional geography is an interpretation. [View the orbital comparisons](worlds.webp).

## Shipyard inspection

![Sovereign, Harbinger and Destroyer from ahead and below](reapers.webp)

Compare Sovereign’s layered cheeks and recessed emitter to Harbinger’s four upper optics. Inspect a folded limb from the side to see the metal bearings, then change pose to check clearances.

| Gallery | Reference and checks |
|---|---|
| [Alliance](alliance.webp) | MEIMG-002, 003, 014 and 078. Check engine openings, frigate fins and York and Kilimanjaro stern decks. |
| [Cerberus](cerberus.webp) | REF-009 through 013. Check the forked Omaha hull, swept frigate cowls and bridge supports. The Normandy replicas informed details only. |
| [Geth](geth.webp) | MEIMG-045 through 052 and 306. Follow the optical runs on the curved hull. The lighter ships are original interpretations. |
| [Hierarchy](turian.webp) | MEIMG-079 and REF-041 show the same replica. Check wing markings and armour seating on the cruiser, dreadnought, Imperator and Praetor. |
| [Full roster](../roster.md) | Visible triangles and catalogue lengths for all 113 classes, measured against Convergence Build 8. |

The images here are simulator renders. The artist checklist is in [Reference scout](../REFERENCE_SCOUT.md). It separates game frames, replicas, community interpretations and APEX originals.

## Fleet control and the run to contact

[Resize all four fleets](fleets.webp) or open the live **Formation control** panel with **M**. Point to a numbered pattern for a preview. Press **1–9** inside the panel to order it, or select a fleet first. **Esc** returns to the regular orders panel. The plot samples large fleets, while all ships get orders.

![Live formation control in a battle over Earth](orders.webp)

In the **Normandy flight** preset, change the environment to **Earth orbit** and push the distance past **140 km**. From the right orders panel choose **Wait & align** to let the ships form up. Select **Engage FTL** to charge or **Sublight** to fly under normal power. A jump takes six seconds to charge, followed by 1.6 seconds of motion. These test captures use the same roster in a longer 1,200 km test scene.

| Follow | Bridge |
|---|---|
| ![SR-2 passing over Earth](transit.jpg) | ![SR-2 bridge in transit](corridor.jpg) |

During a sublight approach, larger mobile capitals accelerate outside firing range and allow room to slow down. In a controlled 240 km trial with Prime APEX rules, seed 38 and a stationary Reaper opponent, the Titan fired after 108.75 simulation seconds, down from 228.9 with the previous movement logic. This is a comparison of approach time, independent of rendering frame rate.

## From the pilot’s seat

| Fighter | Warship |
|---|---|
| ![Trident canopy with clear reticle](fighter.webp) | ![Bridge panels clear of the rails](bridge.webp) |

Glance down and to either side from a fighter during a turn. The hollow marker indicates the direction of travel. Cycle **H** for a clear view of the bridge. The [Asari, Salarian and Quarian gallery](council.webp) compares foils, sensor crowns, ring galleries and liveship domes.

[Compare impacts with and without a through-shot](damage.webp). The exit scar needs a path across the centre and severe damage in one strike or sustained discharge. A glancing hit leaves the far side intact. Breakup pieces now have sealed cross-sections.

## Sound check

[Listen to the 24-second free camera comparison](https://raw.githubusercontent.com/RDRM95/APEX-Fleet-NextGen/feature/atlas-overhaul/docs/atlas/flight/free-camera-comparison.wav). Use stereo at a comfortable volume. The final volley is louder. The same procedural inputs play through both mixes in Chromium with music off.

| Previous | Revised | Listen for |
|---|---|---|
| 0 s | 4 s | The camera moves out from 8 km to 3,000 km and back. Previously 11 of 28 barrier and hull cues were admitted. All 28 reach the revised mixer with distance falloff. |
| 8 s | 12 s | Cross one sustained Reaper stream. The sound should move across the stereo field with the picture. |
| 16 s | 20 s | In each 401-shot volley a distant source on the right reports first. The nearer one on the left should take priority. |

Both versions have the same audition gain within each comparison. The first pair has 11 dB added, the second 6 dB and the last pair is unamplified. Each cut has a short fade at the end. These are controlled Web Audio renders, so the comparison excludes playback device and driver issues.

Turn music down and leave effects on. Listen in **Free** as you cross a sustained Reaper discharge and back away from the line. The mix follows the camera and the nearer contacts should remain distinct during a volley. Switch to **Follow** and **Cockpit** to compare exterior and interior filtering. A vacuum setting intentionally suppresses exterior cues.

For a new research pass, use the [Gemini research and model sheet brief](../GEMINI_APEX.md) with the [subject checklist](../MASS_EFFECT_REFERENCE_REQUESTS.csv). The generated studies belong in their own folder so they can never be mistaken for evidence.
