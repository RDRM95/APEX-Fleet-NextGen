# APEX — fleet silhouette pass (19 December 2026)

## Scope

This pass addresses the owner's report that the capital ships appear to share a single scaled hull and the Reaper family reads too similar. It uses the supplied APEX Ship Reference Atlas v2 as broad visual research (faction palette, functional architecture and class identity), not as a source of imported, traced or reconstructed third-party artwork or meshes. All new geometry is independently authored procedural geometry. Original alternate-timeline and provisional designs remain labelled as such.

### Systems Alliance and Black Fleet

| Class | Original silhouette choices |
| --- | --- |
| Omaha | Heavy forward armour, thick cheeks and stepped central body. |
| Aegis | Wide swept aft sensor modules, narrow stem and higher forward bridge. |
| Valkyrie | Two long separated forward pylons around recessed centre and compact aft structure. |
| Titan | Multi-keel fortress-sized hull, spaced shoulder modules, layered dorsal and ventral armour, smaller-scale detailing, ten drive nodes. Existing 5.2 km AU size retained. |
| Black Fleet Omaha | Low, swept dark fairings, amber markings and a different shoulder/bridge plan. Not a palette swap. |

Existing IDs, catalogued lengths, engine counts and combat definitions are retained. Each new capital builds five merged material layers. The position of its primary effect anchor follows its new fictional hull rather than being left at an obsolete location. The model remains compatible with the stock shipyard, damage, instancing and reduced LOD systems. The two redesigned Omaha hulls use surface-fitted close-range relief, not the old hull's hardcoded station positions.

### Alien and original AU class differentiation

- Reaper capital/destroyer/Harbinger: subtle rounded mantle, sculpted armour, toned-down seams and reduced exposed joint mass. Preserved moving pivot/rig names and aperture attachment contracts.
- Ascendant: broader mantle, separate curved structural flanks, distinct arm spacing and shorter reach; replaces additional standalone box meshes with merged organic structure.
- Prothean, past-cycle, player-civilization, and machine AU capitals: their own broad mantle, open frame, command nacelle, and skeletal carrier shapes respectively. Each retains its existing palette and length.
- Salarian cruiser and dreadnought: different sweeps and shell-arch structures while keeping the original provisional faction family.

The wider catalogue remains intact. Canon-labelled and crossover classes are not presented as exact reproductions of any external game asset. This pass does not change balance, save data, campaign rules or ship-class IDs.

### Validation

- Orthographic silhouette regression: normalized profiles sampled in plan and side at seven stations, structural geometry only, distinguishing AU capitals from one another and from the line dreadnought.
- Finite vertices, dimensions, five capital material batches, drive counts, marker bounds and triangle budgets.
- Close-range refit and Reaper rig/optics checks.
- Neutral-lit studio renders from actual generated geometry for plan, side and quarter views.

The rendered comparisons normalize each vessel to the same length to expose silhouette differences; the game retains original catalogue lengths. Final live GPU battle visual/performance verification remains a separate release check.

## Second refinement pass

The equal-length shape audit identified the Geth cruiser/dreadnought/frigate as the closest remaining three-class cluster. Their updated shapes keep the same broad machine-organic language but have distinctive shell structures: the dreadnought has a full high mantle, the cruiser has a split cheek and aft saddle, and the frigate has a low shell and swept forked stern. Cerberus line ships gain independent swept cruiser vanes and heavy forward dreadnought armour shoulders/ventral keel. Harbinger gains a fuller aft crown and more distinct outer-limb proportions while keeping the same rig, attack effects and catalogue length. Titan receives additional small, layered dorsal service bays to make the AU capital's human-built scale readable.

The structural profile comparisons are protected by six new regression checks. Existing shape, triangle-budget, colour, marker, attachment, scale and refit tests are retained. The old Geth assertion requiring equal widths is replaced with an explicit class-proportion check, and its 3,200-triangle cruiser ceiling is retained. All alterations are cosmetic, independent procedural geometry and do not introduce imported reference imagery or models.
