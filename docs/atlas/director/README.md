# Direct a battle

![Klendagon firing over Earth, seen from a Cerberus fighter](witness.png)

Choose **Director studio → Play** in Operations. In this Earth-orbit encounter, a Centurion carrier launches fighters behind Project Klendagon. The director finds an airborne pilot facing the action and holds the same seat through the discharge. After the impact shot, it returns to the patrol.

To film your own battle, use **Fleet builder** for ship counts, location, formation, seed and arrival times. **Direct** starts that battle paused. **I** opens the studio during play. Press **Esc** to cancel editing without changing the previous pause state. If you have the helm, release it with **C** first.

![The paused shot editor with four planned shots](studio.png)

## Stay with a pilot

Load **Fighter patrol**. Leave **Fighter patrol between shots** checked and press **Play**. To pick a pilot yourself, select a single airborne fighter before pressing **I**. Without a specific pilot, the director looks for one with a good view. While the carrier deck is empty, it covers the battle. If a pilot is lost or rearms, it looks for another seat.

The pilot still follows normal AI orders. Nearby launches, passing ships and impacts can pull the pilot's attention within a limited range. Gaze eases into a turn, the head partly levels against bank and the pilot braces during manoeuvres. A pilot facing the wrong way can miss an event. Use external shots for coverage from another angle.

**Normandy**, **Shepard** and **Joker** select the first SR-2 to deploy. **SR2** or **normandy_sr2** can select any ship of the class. A film dedicated to the Normandy holds on the site of its loss if it goes down. A sister ship cannot take its place.

## Describe shots

Enter one instruction per line, choose **Apply to shot list** and check the resulting rows. The parser runs locally with a limited English vocabulary. It understands specific names, camera types, timing, speeds and live battle events. It cannot order a fleet or guarantee an outcome.

```text
Open wide on Klendagon for 4.5 seconds
When Klendagon charges, show it from a Cerberus fighter for 5s at half speed
When Klendagon fires, stay in a Cerberus fighter cockpit for 4s at quarter speed
Reverse from the shooter when Klendagon hits for 5s at half speed
```

Try a different battle with carriers and arriving reinforcements.

```text
Open wide for 5s
When the Reapers fire, cut to a fighter cockpit for 6s at half speed
When reinforcements arrive, go wide for 6s
```

- **Watch for** filters the action. **Ride with** selects the camera carrier. Try a faction, role, class ID, ship name, `selected`, `event` or `target`.
- **After** counts simulation seconds since Play. A timed shot can interrupt a hold. Other events can wait briefly. A stale opportunity expires, and the cue can catch the next matching event. Each planned row runs once.
- **Hold** counts viewing seconds at the specified speed. Manual speed changes affect the current shot. The next cut applies its own setting. Move rows up to prioritise competing cues.
- **Save** replaces a plan with the same title on this device. **Export** and **Import** exchange camera plans as JSON. Save the battle separately in Fleet builder. Use the same seed, rules and fleets for another take. Manual orders and camera choices can vary between runs.
- **Last take** shows the actual camera carriers and cut times. Reopen the editor to see it. **Restart battle with this seed** starts a fresh replay outside campaign and civilization engagements.

## Record a take

Choose **Record & play** or press **Shift + I** while playing. Press **Shift + I** again to finish and download. Moving the pointer reveals the theatre controls and recording timer. **T** or **Esc** leaves theatre. Opening the editor, switching tabs or reaching the five-minute or 512 MB limit also ends a take.

The browser records the game canvas at its drawing resolution and the game mix when supported. It includes modelled bridges, fighter canopy glass and selected cinema bars. The desktop, microphone, HTML controls, radio text and tactical labels stay out of the file. The browser chooses MP4 or WebM according to encoder support. Encoding a large canvas adds work. Test a short clip before recording a full engagement.

## Camera 5 and shot speed

Try “When the Reapers fire, cut to a fighter cockpit for 6s at three-quarter speed” for a **0.75×** shot. Use **[** once from **1×** in manual playback and **]** to restore full speed. The flash, breach, shield and stream effects follow the battle clock. Camera controls remain responsive on pause.

![Camera 5 riding a cruiser shot over Earth](long.png)

**5 · Long shot** follows one visible track at a time. The director covers the fleet until a track has cleared its source and has an estimated 1.4 seconds of screen time left. It ignores short-range effects, time spent drifting past the encounter and rounds moving away. A course change, interception or earlier contact can still shorten the view. After a flight the camera holds the final composition for 1.4 seconds, then re-establishes the fleet. Press **1** for Tactical.

| Fictional example | Reference | APEX timing |
| --- | --- | --- |
| Everest dreadnought | [Ships and Vehicles, as transcribed in the project reference](https://github.com/RDRM95/APEX-Fleet-NextGen/blob/feature/atlas-overhaul/docs/apex/reference/APEX_Fleet_Reference.md?plain=1#L50) gives 4,025 km/s and a two-second firing cycle | 30 map km/s for the standard round. The regular ME3 preset uses a four-second cycle. Strict Lore uses two seconds. |
| Reaper capital stream | [Reaper codex reference](https://github.com/RDRM95/APEX-Fleet-NextGen/blob/feature/atlas-overhaul/docs/apex/reference/APEX_Fleet_Reference.md?plain=1#L510) describes accelerated matter. There is no precise canonical speed in the cited entry. | The front travels at 260 map km/s. The stream remains visible as later material travels along it. |
| Klendagon | Original APEX alternate timeline | 260 map km/s. In Rift patrol, seed 2186, first release was at 8.65 s and contact at 8.85 s. |

APEX compresses engagement distances and travel speed together by 0.4 internally. The standard dreadnought round therefore travels at 12 internal km/s. These are gameplay distances. Changing speed alone would change the battle. The camera update preserves them.

In a headless Battle of Earth run with seed 1 and the regular ME3 preset, 1,158 completed mass-round tracks eligible for drawing reached a contact. Median time to first contact was **0.70 s**. Only **41** lasted at least two seconds before contact. The sample covered launches in the first 120 seconds at 20 simulation ticks per second, excluding same-tick disappearances. These are track lifetimes, independent of camera visibility and rendering frame rate.

![Close inspection of a disruptor torpedo in the game renderer](torpedo.png)

Nearby torpedoes now show a segmented casing, illuminated field and a fading wake. The renderer batches the trails and reserves detailed casings for nearby tracks. The images above are game renders captured in Chromium with software WebGL. The first two are live Rift patrol captures. The torpedo profile is a close inspection of the render asset.
