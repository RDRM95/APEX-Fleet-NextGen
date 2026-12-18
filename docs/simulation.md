# How the battle works

## Two timelines

**Baseline 2186** keeps the two-second Alliance dreadnought cycle, the approximate 2 km capital Reaper and 160 m destroyer, and a coalition with conventional equipment. **Prime / APEX** follows the Successful Refuse premise. Earlier preparation equips the coalition for a conventional victory. The Black Fleet fights alongside the Alliance. A victory must be won on the field.

The alternate roster can field the 2 km Normandy Valkyrie, Agincourt rail ship and Phantom raider. Switching a roster to baseline substitutes two dreadnought designs and a frigate respectively. The mobilisation refit gives other coalition hulls 35% more barrier capacity, 30% more armour and 15% more structure. Their cycle time is divided by 1.1. The standard dreadnought gains a 23% increase in nominal damage and six HADES rounds. Other refitted hulls gain 15% nominal damage. The opposition retains its original profiles. In APEX, the loss of a capital Reaper slows the opposing fleet’s cooldown recovery by 24% for six seconds. A further loss refreshes this disruption.

These are local engagements drawn from the setting. Fleet sizes include individually piloted strike craft and Oculus drones. No strategic campaign, off-map reserves, relay travel or galaxy-wide victory condition is simulated. Distances use local theatre kilometres, with compressed ranges and travel times. Combat values, formations, ship assignments and most dimensions are game estimates. The reference points are the original project's [APEX fleet brief](https://github.com/RDRM95/reaperwarCodexBuild/blob/c9f3489/docs/apex/reference/APEX_Fleet_Reference.md), [helm and carrier notes](https://github.com/RDRM95/reaperwarCodexBuild/blob/c9f3489/docs/apex/CONTROL_SOUND_2026-12-07.md) and [later Reaper corrections](https://github.com/RDRM95/reaperwarCodexBuild/blob/b055994/docs/apex/REAPER_CANON_CHECK_2026-12-18.md).

## Running the fleet

- **Sol Defence** mixes Alliance capitals and carrier groups with other coalition ships. Sol fields one Valkyrie in APEX at the menu sizes. The larger deployments include a command Reaper.
- **Palaven** bends the turian front around its centre. Turian cruisers synchronise their first salvo. Their armour helps them hold a broad line.
- **Beyond the Veil** brings the Collectors in from different elevations on the flanks. Their particle fire bypasses barriers. Use the Geth ships’ faster tracking and cooling to answer the ambush.
- **Custom battles** use explicit counts. Include fighters and carriers separately. Strike craft divide among eligible parents and keep those assignments. Independent fighters can spend their initial payload but have nowhere to replenish it.

Each order is scoped to a selection. Move preserves the existing spread around a destination. Hold arrests motion with finite braking. Regroup brings a formation around a rally point at the selection’s centre. Escort follows another hull. Focus keeps a target until it dies. Engage releases explicit steering and target orders. Withdrawal takes ships past the rear boundary, preserving surviving hulls as escaped. Control of the field passes to the last side with active vessels.

Power allocation affects real simulated rates. Drive raises the speed limit, acceleration and turn rate at the expense of fire cadence. Attack increases raw damage and charging speed but produces more heat, slows movement and reduces barrier recovery. Barrier improves recovery at the expense of output and cooling. Helm control directly requests yaw, pitch, roll and thrust in ship axes. A shot still requires a live target within the ship’s envelope and an available firing cycle.

## Resolution

The simulation advances in 50 ms steps. Ship IDs remain stable even after destruction or escape. Three seeded random streams handle deployment, target sampling and combat independently. The simulation never reads the camera, frame rate, drawing quality or wall clock. Replaying commands at matching ticks with the same seed and build gives repeatable results in the same runtime.

1. Rebuild opposing track grids and a separate close-range avoidance grid. Every ship has its own position, velocity, attitude, target, heat and integrity. Short-range avoidance is a steering force. There is no collision damage.
2. Refresh locks on staggered intervals. Large formations scan nearby cells, a projected forward region and a bounded sample of other hostiles. The scoring accounts for distance, firing arc, role, prior track, damage and how many ships already intend to engage. User focus overrides sampling. The spatial search is approximate.
3. Steer and accelerate in three dimensions. A ship can train its bow independently of translation. Light craft offset their passes in both lateral axes. Carriers stand off and fighters with empty magazines return to rearm. Recall keeps craft close to their parent.
4. Fire eligible salvos, then resolve scheduled impacts. Bolts lead their intended target and check the target’s displacement at arrival. Beams and missiles use short delays and a seeded accuracy test. Point defence has a thermal and timing budget shared between intercepting missiles and engaging fighters. There is no general-purpose collision trace through intervening hull meshes.
5. Apply the energy that reached the target to barriers, armour and hull. A kinetic impact can be stopped entirely by barriers. Reaper beams pass 60% through, while Collector particle bursts bypass barriers completely. Armour ablates. Penetrating damage can degrade propulsion, slow projector recovery or temporarily interrupt firing. The surviving Reaper capitals recover barriers even under fire.

The ARTEMIS round can strike four additional targets beyond its first, falling to 70% of the previous impact at each crossing. The HADES follow-on effect only occurs after hull penetration. The Valkyrie’s supplemental channels fire in sequence and share the main array’s heat budget. Strike fighters exchange their two disruptor charges for a return trip to their carrier, where replenishment takes 32 ticks in the recovery zone.

## Reproducing the checks

Run `npm test` for the automated checks. The standard matchup test uses seeds 1 through 16, default AI, small custom rosters without escorts, and a 280-second simulated limit. Every encounter completed. The results below count coalition wins.

| Baseline engagement | Wins | Mean simulated duration |
| --- | ---: | ---: |
| Two dreadnoughts vs one capital Reaper | 0 / 16 | 118.0 s |
| Three dreadnoughts vs one capital Reaper | 11 / 16 | 121.8 s |
| Four dreadnoughts vs one capital Reaper | 16 / 16 | 43.2 s |
| One heavy cruiser vs one destroyer | 10 / 16 | 23.1 s |

A separate headless check used 128 vessels per scenario, seeds 1, 2 and 3, no commands, and a 600-second simulated limit. All 18 battles finished. These small samples illustrate the behaviour of the scenarios. They do not predict a player’s win rate or measure rendering performance.

| Theatre | Timeline | Coalition wins | Mean simulated duration |
| --- | --- | ---: | ---: |
| Sol | Baseline | 0 / 3 | 122.7 s |
| Sol | APEX | 1 / 3 | 206.9 s |
| Palaven | Baseline | 0 / 3 | 150.5 s |
| Palaven | APEX | 3 / 3 | 86.5 s |
| Veil | Baseline | 3 / 3 | 107.0 s |
| Veil | APEX | 3 / 3 | 57.2 s |
