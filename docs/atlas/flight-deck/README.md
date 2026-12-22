# Flight deck

Press **N**, then **9**, when allied fighters have launched. For the opposing cockpit press **Shift + N**, then **9**. The IFF display identifies contacts from that pilot’s perspective. Watch the hollow velocity marker drift away from the centre of the sight as the pilot banks. **9** takes you to the next allied pilot. **1** returns to command.

![Talon flight approaching Reaper destroyers over Earth](cockpit.webp)

The bearing scope puts straight ahead in the middle, targets abeam on the inner ring and contacts behind the pilot in the outer band. A red diamond marks an enemy. A cyan chevron marks a friendly ship. Mint numbers identify the other pilots in the same flight. The selected target has priority. The first scan acquires the cockpit picture at once. Refreshes inspect at most 1,024 vessels per frame, project at most 26 contacts and draw up to 16 symbols on wide displays or nine on narrow ones.

Flights of four use stations in three dimensions. Alliance wings rotate between finger four, high cover and split pairs. Cerberus favours low wedges and pairs. Geth pilots coordinate a lattice. Autonomous Oculus drones retain their own picket behaviour. An interleaved launch from two carriers keeps each deck’s pilots together.

The standard disruptor rack carries six torpedoes. The weapon still cycles every 14 seconds. After the last launch, a carrier fighter clears a mobile capital for five seconds or covers escorts for fifteen before returning. Reloading takes twelve seconds at the carrier. Independent fighters need a parent carrier to rearm. Other stores such as UNSC missiles use their own capacities.

## A seat on the bridge

Follow a warship with **J** or **K**, press **9**, then press **H** twice for an unobstructed bridge. Look around with the arrow keys. The central projector shows contacts raised above the plot. Height is relative to the local plane, with extreme elevations compressed. The yellow line marks the target. The projection uses the bridge’s existing sensor sample and one reusable line buffer.

![Alliance dreadnought bridge with ship-relative contact plot](command.webp)

## Film a run

Press **T** and choose **Auto** or **2** for the director. Real arrivals, firing and destruction can interrupt the camera sequence. Manual choices and Studio shots take precedence. **O** changes annotations for this visit to theatre. Moving the pointer away from the controls hides them. The built-in recorder captures the game canvas. Use screen capture if you want to include the interface and tactical annotations in the video.

![Fighter cockpit with the tactical layer enabled in theatre](theatre.webp)

| Wingtip to trail | Engine to bow | Looking back past the bow |
| --- | --- | --- |
| ![Wingtip pass](wing.webp) | ![Keel pass](keel.webp) | ![Reverse shot](reverse.webp) |

## Speed audit

In the [Earth reference](../earth-volley.md) the background fleet carries its heading through the cut. Foreground ships cross quickly. Camera movement, cuts and perspective make absolute speeds unreliable. For the simulation we measured each ship’s movement along and across its own nose. A vessel travelling sideways at full power can appear to hover over a target.

Run `node --import tsx/esm scripts/line-benchmark.ts`. The live drill samples each surviving engaged warship every half second. It starts 37 Alliance ships against 17 Reapers at 38 km under Prime APEX, with seeds 3, 17 and 42. The baseline used the simulation from commit 11e59df with the same benchmark script. Fractions are weighted by ship samples. Changes to positions affect survival, so the samples differ. The second drill extends contact with increased durability.

| In-range motion | Before, 11,779 samples | After, 11,249 samples |
| --- | ---: | ---: |
| Sideways component above 70% of top speed | 49.53% | 5.80% |
| Reverse component above 45% of top speed | 14.91% | 0.08% |
| Speed below 10% of top speed | 0.78% | 0.24% |
| Friendly ship within three combined radii | 2.53% | 1.92% |

In the higher-durability drill, close neighbours fell from 2.31% to 0.97%, while low-speed samples rose from 0.38% to 1.10%. The ships can still hold positions and reverse. Nominal forward speed, travel speed and FTL timing are unchanged. Strict Lore and the dedicated Reaper Hardcore assault retain their original warship manoeuvring to preserve encounter balance.

**Battle of Earth.** Repeat with `node --import tsx/esm scripts/line-benchmark.ts --earth` for the authored mission. With the same seeds and sampling from 10 to 100 seconds, the fraction of samples above 70% speed sideways fell from 45.94% to 21.16%. Fast reverse fell from 6.68% to 0.15%. Close neighbours fell from 27.03% to 15.29%. There were 9,537 qualifying ship observations before and 9,920 after. These measure movement in the simulation, independent of graphics performance.

**Weapon timing.** Two isolated mass-round strokes in the footage span an estimated 35–78 ms of movement. The bright part of an ordinary heavy Atlas stroke ends around 66 ms at full length. This measures visible length divided by speed. Flight time depends on range. We kept round speeds intact.

The Earth close-up shows about 2.3 seconds of brightening before the sharp release. Atlas uses that interval for the aperture and can now start warming on a closing approach with an already charged emitter. A standard capital stream can fire for 2.8 seconds, with a base 9.2-second cooldown. A target can be lost earlier. The last hot path cools for 0.16 seconds without continuing to track a victim or doing more damage. Passing misses retain a free trajectory.

| Interrupted stream at five stages of cooling | Reaper rupture and a conventional explosion |
| --- | --- |
| ![Cooling measured in simulation time](cooling.webp) | ![Two staged breakups in the effects test scene](rupture.webp) |

## Shipyard

The Alliance dreadnought and cruiser retain long central hulls and exposed drive openings. The Cerberus cruiser and dreadnought use narrower stepped armour over dark structural channels.

![Four line hulls in profile and from above](cruisers.webp)

From the top, Alliance Omaha, Aegis, Valkyrie, Titan and the Black Fleet Omaha. The Aegis, Titan and Black Fleet Omaha gain functioning Thanix flank batteries. These cover crossing ships outside the main forward arc. The Alliance Omaha and Valkyrie retain their previous loadouts.

![Five capital refits in profile and from above](titans.webp)
