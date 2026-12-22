# Atlas · Orbital Command

This comparison build starts at Atlas `c7a3dcc`. The player ZIP and source have separate branches. [Download the player](https://github.com/RDRM95/APEX-Fleet-NextGen/archive/refs/heads/atlas-orbital-candidate.zip), extract to a fresh folder and open **PLAY_APEX_FLEET.cmd** with Node.js 24 LTS installed. Close any existing launcher first. Use `PLAY_APEX_FLEET.cmd --bundled` in Command Prompt to pin the comparison to its packaged files. The standard launcher checks for newer Atlas releases.

## Start with a close pass

Press **3** for Follow, drag for a broadside, and press **.** to cycle the exterior lens. Press **,** to change image treatment. These captures show the same Alliance Titan from the same position over Earth. Links open the original frames.

| Wide · Clean · 50° | Action · Film · 40° |
| --- | --- |
| [![Wide with clean output](clean.jpg)](clean.jpg) | [![Action with film treatment](film.jpg)](film.jpg) |
| **Close · Sensor · 33°** | **Close · Ember · 33°** |
| [![Close with cool sensor treatment](sensor.jpg)](sensor.jpg) | [![Close with warm sensor treatment](ember.jpg)](ember.jpg) |

The default is **Action** with **Clean** output. Settings includes a strength slider. Auto, Follow and Free support the full lens range. Chase stops at 42°. Seats, gunner sights, tactical perspectives and authored shots keep their calibrated framing. Scroll to inspect details. **T** opens Theatre, **2** follows the action, **O** toggles labels and **9** goes aboard. The lens and image buttons are also on the theatre strip.

## Take command

- **APEX War → War record** spans sixteen playable entries from the Citadel to the second defence of Earth. Choose Full, Half or Quarter where offered. Each deployment is independent. The log records results and leaves every operation open for replay.
- **The Relay Ambush** is a timed intercept. Start the countdown. EDI accounts for a five-second final approach. Commit between −3.50 and −1.50 seconds relative to first FTL exit. Impact has to follow the arrival of the vanguard and precede its first relay transit. Aratoht's evacuation, the destruction of a quarter of the armada and six months gained follow the APEX timeline. The scene uses representative vessels.
- **Final stand** fields 5,694 Alliance ships against 1,601 Reapers. The Black Fleet brings 3,551 at 70 seconds. Harbinger brings 1,505 at 115 seconds. The 12,351 total counts assigned hulls before hangar launches. The final result depends on the line, mobile forces and reserves. Harbinger's commitment changes target priorities.
- **U** opens Sensors. Click a friendly fleet label. Right-drag upward or downward to set altitude and release to defend the indicated point. Double-click to descend into the view. Dense plots reserve space for both sides within a shared 1,800-mark budget. Combat continues for every ship.
- **APEX War → Sol system** offers two separate six-front operations. **Shift + U** opens the system map. Pick a mobile fleet in the list and right-click its destination. Double-click a site to observe it. Other fronts continue fighting. Hull damage persists across transfers. In **Priority: Earth**, escort the Crucible to Earth and protect it through 100 seconds of docking.

## Engineering notes

The transfer used `RDRM95/reaperwarCodexBuild` at `03f64d5` as read-only evidence. Atlas keeps its renderer, battlespace scale, cinematic director, hull damage, drive simulation, audio mixer and worker transport. The new Sol operations advance all active sites in one main-thread controller. The standalone large battles retain the worker option.

The six areas brought across cover Sol, sensors, faction-specific effects and sound, eight additional Covenant hulls with two crossover chapters, director framing, and formation geometry. Fleet rendering keeps catalogue lengths across detail levels. Fighters retain Atlas's twofold visual allowance. A finer exterior lens increases projected size without modifying collision envelopes or engagement ranges. Film and sensor treatments use the existing HDR output pass with bloom enabled, or a blended triangle when enabled without bloom.

The supplied six-seed Earth camera scan on unchanged Atlas found no lost long shots in 98 qualifying cuts. A controlled sweep of steep two-ship compositions exposed failures, so the director fits both centres and substitutes an arc for steep passes. Regression tests also project the bow and stern from 765 combinations of lens, angle and aspect. The separation reference now accounts for travel and braking thrust. Fire-coverage checks integrate every tick over five seeds. The engagement suite distinguishes main and secondary batteries and checks matched scenarios for class performance.
