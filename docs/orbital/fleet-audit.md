# Fleet silhouette audit

The catalogue contains 108 classes. Close views share 873,085 additional triangles across the class library. All checked refits stay inside the original three-dimensional hull bounds and preserve the drive coordinates.

Each column on the right measures the area that the new fittings add outside the old silhouette, divided by the original projected area. The rasterizer tests solid triangle coverage in three orthographic views at 384 pixels. It uses a fixed scale per ship. Small details can fall between pixels. The largest single change was 2.48% on `reaper_transport`.

This checks fidelity to the authored models. It cannot judge resemblance to concept art, evaluate materials, detect every partially buried detail or count the triangles visible during a battle. The length column uses catalogue values. Reproduce with `node --import tsx/esm scripts/fleet-audit.ts`.

| Faction | Class | Metres | Added triangles | Top | Side | Bow |
|---|---|---:|---:|---:|---:|---:|
| Alliance | F-61 Trident fighter | 18 | 1540 | 0.26% | 0.37% | 0.52% |
| Alliance | Alliance frigate | 170 | 9970 | 0.69% | 0.57% | 0.59% |
| Alliance | SSV Normandy SR-1 — candidate reconstruction | 170 | 10216 | 0.48% | 0.21% | 0.43% |
| Alliance | Normandy SR-2 (Thanix-armed frigate) | 216 | 6364 | 0.28% | 0.00% | 0.51% |
| Alliance | Alliance cruiser | 520 | 6082 | 0.52% | 1.36% | 0.64% |
| Alliance | Kilimanjaro-class dreadnought | 888 | 10932 | 0.45% | 0.52% | 1.27% |
| Alliance | SSV Omaha — super-dreadnought (AU) | 1800 | 10900 | 0.41% | 0.19% | 0.89% |
| Alliance | Aegis-pattern command dreadnought (Apex AU) | 1650 | 11300 | 0.15% | 0.16% | 0.39% |
| Alliance | SSV Normandy Valkyrie — NOVA dreadnought (AU) | 2020 | 10660 | 0.20% | 0.26% | 0.36% |
| Alliance | Titan-class hyper-dreadnought (AU) | 5200 | 9768 | 0.42% | 0.34% | 0.60% |
| Alliance | Agincourt-class rail ship — ARTEMIS long rail (AU) | 1450 | 5852 | 0.37% | 0.31% | 1.26% |
| Alliance | Alliance carrier | 900 | 12696 | 0.16% | 0.12% | 1.44% |
| Hierarchy | Hierarchy interceptor | 17 | 1180 | 0.20% | 0.32% | 0.73% |
| Hierarchy | Hierarchy frigate | 160 | 8004 | 0.14% | 0.00% | 1.00% |
| Hierarchy | Hierarchy cruiser | 560 | 7104 | 0.04% | 0.71% | 1.59% |
| Hierarchy | Hierarchy dreadnought | 950 | 8336 | 0.07% | 0.51% | 1.13% |
| Hierarchy | Imperator-class siege hyper-dreadnought (AU) | 4400 | 8968 | 0.32% | 0.35% | 0.69% |
| Hierarchy | Praetor-class assault carrier (AU) | 1300 | 9680 | 0.29% | 0.19% | 0.38% |
| Salarian | Union interceptor | 18 | 1232 | 0.41% | 0.73% | 0.96% |
| Salarian | STG stealth frigate | 150 | 14824 | 0.99% | 0.26% | 0.30% |
| Salarian | Union cruiser | 520 | 13652 | 1.15% | 0.20% | 0.87% |
| Salarian | Union dreadnought | 860 | 15336 | 1.33% | 0.30% | 0.48% |
| Asari | Republics fighter | 17 | 1488 | 0.25% | 0.53% | 1.37% |
| Asari | Republics frigate | 170 | 7908 | 0.01% | 0.02% | 0.81% |
| Asari | Republics cruiser | 500 | 9120 | 0.01% | 0.05% | 1.46% |
| Asari | Republics dreadnought | 900 | 9264 | 0.01% | 0.02% | 0.43% |
| Asari | Destiny Ascension | 1600 | 9808 | 0.05% | 0.02% | 0.00% |
| Cerberus | Cerberus fighter | 17 | 1688 | 0.18% | 0.29% | 1.01% |
| Cerberus | Cerberus frigate | 180 | 7436 | 0.29% | 0.08% | 0.31% |
| Cerberus | Phantom-class stealth raider (AU) | 310 | 3816 | 0.01% | 0.02% | 0.33% |
| Cerberus | Cerberus cruiser | 560 | 6082 | 0.06% | 1.36% | 0.97% |
| Cerberus | SSV Omaha — Cerberus Black Fleet (APEX) | 1800 | 10900 | 0.18% | 0.18% | 0.86% |
| Cerberus | Cerberus Black Fleet dreadnought | 900 | 10932 | 0.15% | 0.46% | 0.77% |
| Geth | Geth fighter | 16 | 1732 | 0.15% | 0.22% | 0.87% |
| Geth | Geth frigate | 150 | 10332 | 0.03% | 0.15% | 0.20% |
| Geth | Geth cruiser | 520 | 14056 | 0.08% | 0.11% | 0.09% |
| Geth | Geth dreadnought | 1100 | 17544 | 0.35% | 0.23% | 0.04% |
| Quarian | Migrant Fleet fighter | 18 | 1768 | 0.23% | 0.36% | 0.54% |
| Quarian | Patrol Fleet frigate | 190 | 8564 | 0.28% | 0.15% | 0.16% |
| Quarian | Patrol Fleet cruiser | 480 | 6244 | 0.11% | 0.22% | 0.00% |
| Quarian | Heavy Fleet warship | 820 | 10764 | 0.18% | 0.23% | 1.41% |
| Quarian | Liveship | 2200 | 10078 | 0.36% | 0.03% | 0.08% |
| Reapers | Oculus Reaper interceptor | 16 | 360 | 0.48% | 0.48% | 0.00% |
| Reapers | Collector cruiser | 1100 | 10884 | 1.12% | 0.94% | 2.02% |
| Reapers | Reaper troop transport | 600 | 3762 | 0.08% | 0.35% | 2.48% |
| Reapers | Reaper processor ship | 900 | 5581 | 0.27% | 0.33% | 0.08% |
| Reapers | Reaper destroyer | 160 | 7612 | 0.03% | 0.00% | 0.14% |
| Reapers | Sovereign-class Reaper capital ship | 2000 | 8267 | 0.06% | 0.00% | 0.12% |
| Reapers | Ascendant-class extragalactic Reaper (2885 CE AU) | 30000 | 8607 | 0.06% | 0.05% | 0.21% |
| Reapers | Harbinger | 2400 | 9009 | 0.05% | 0.03% | 0.10% |
| UNSC | Marathon-class heavy cruiser | 1192 | 7120 | 0.49% | 0.20% | 0.02% |
| UNSC | Infinity-class supercarrier | 5694 | 8244 | 0.49% | 0.43% | 0.19% |
| Covenant | CCS-class battlecruiser | 1782 | 8668 | 0.01% | 0.02% | 0.19% |
| Covenant | CAS-class assault carrier | 5347 | 11232 | 0.07% | 0.30% | 0.31% |
| Imperium | Lunar-class cruiser | 5000 | 5152 | 0.38% | 0.43% | 0.00% |
| Imperium | Retribution-class battleship | 8000 | 5900 | 0.31% | 0.46% | 0.00% |
| Chaos | Murder-class cruiser | 5000 | 5052 | 0.36% | 0.66% | 0.00% |
| Chaos | Desolator-class battleship | 7500 | 5328 | 0.31% | 0.48% | 0.05% |
| Skynet | Orbital Hunter-Killer (AU) | 320 | 6160 | 0.52% | 0.42% | 0.26% |
| Skynet | Orbital Harvester capital ship (AU) | 1200 | 6016 | 0.39% | 0.73% | 0.26% |
| Empire | Meridian-class command dreadnought | 1850 | 11628 | 0.21% | 0.50% | 0.01% |
| Empire | Palisade-class line cruiser | 710 | 15648 | 0.17% | 0.36% | 0.00% |
| Empire | Sabre-class customs frigate | 320 | 7652 | 0.35% | 0.20% | 0.05% |
| Super Earth | Bastion-class district dreadnought | 930 | 10092 | 0.19% | 0.20% | 0.10% |
| Super Earth | Vanguard-class expedition cruiser | 380 | 9640 | 0.16% | 0.12% | 0.02% |
| Super Earth | Picket-class volunteer frigate | 185 | 8660 | 0.32% | 0.45% | 0.11% |
| Starfleet | Odyssia-class expedition flagship | 760 | 11280 | 0.00% | 0.21% | 0.34% |
| Starfleet | Wayfarer-class survey cruiser | 435 | 11592 | 0.05% | 0.07% | 0.09% |
| Starfleet | Kestrel-class rescue frigate | 192 | 10116 | 0.02% | 0.01% | 0.10% |
| Swords | Dawn-class keep dreadnought | 1830 | 13722 | 0.03% | 0.00% | 0.02% |
| Swords | Vigil-class oath cruiser | 720 | 7838 | 0.25% | 0.02% | 0.02% |
| Swords | Talon-class pathfinder frigate | 280 | 7520 | 0.03% | 0.05% | 0.00% |
| Axiom Guard | Axiom — Benevolent Capital Reaper (AU) | 4200 | 8267 | 0.06% | 0.00% | 0.12% |
| Axiom Guard | Axiom Guard sentinel (AU) | 280 | 7612 | 0.03% | 0.00% | 0.14% |
| The Exiles | Exile ancestral war-ark (AU) | 2600 | 5132 | 0.02% | 0.39% | 0.18% |
| The Exiles | Exile hegemon intercept cruiser (AU) | 730 | 3736 | 0.00% | 0.39% | 0.21% |
| Compact | Terminus Compact siege dreadnought (AU) | 1120 | 5992 | 0.12% | 0.08% | 0.11% |
| Compact | Terminus Compact breacher (AU) | 260 | 4380 | 0.04% | 0.10% | 0.09% |
| Player civilization | Charter cruiser | 700 | 5552 | 0.50% | 0.83% | 0.39% |
| Player civilization | Charter dreadnought | 1200 | 4744 | 0.42% | 0.87% | 0.57% |
| Past cycle | Past-cycle sentinel cruiser | 900 | 7340 | 0.12% | 0.47% | 0.91% |
| Past cycle | Past-cycle citadel ship | 1500 | 6840 | 0.04% | 0.91% | 0.77% |
| Prothean | Prothean imperial cruiser (AU) | 1000 | 7856 | 0.13% | 0.05% | 0.84% |
| Prothean | Prothean imperial dreadnought (AU) | 2200 | 7152 | 0.08% | 0.05% | 0.74% |
| Alliance | Alliance interceptor | 15 | 1340 | 0.25% | 0.56% | 0.99% |
| Alliance | Alliance torpedo frigate (Javelin racks) | 175 | 7988 | 0.35% | 0.66% | 0.38% |
| Alliance | Alliance strike cruiser (AU) | 560 | 7412 | 0.33% | 0.08% | 0.12% |
| Alliance | Alliance escort carrier (AU) | 540 | 10624 | 0.53% | 0.39% | 0.12% |
| Alliance | Orbital defence platform (AU) | 420 | 8076 | 0.39% | 0.01% | 0.00% |
| Alliance | Orbital torpedo platform (AU) | 300 | 5212 | 0.02% | 0.10% | 0.00% |
| Alliance | Orbital defence station (AU) | 1100 | 7256 | 0.04% | 0.01% | 0.16% |
| Cerberus | Nemesis-class electronic-warfare frigate (AU) | 230 | 8492 | 0.31% | 0.63% | 0.44% |
| Cerberus | Atlas-class heavy cruiser (AU) | 680 | 11468 | 0.17% | 0.19% | 0.10% |
| Cerberus | Centurion-class strike carrier (AU) | 640 | 9724 | 0.34% | 0.14% | 0.18% |
| Cerberus | Guardian-class defence platform (AU) | 320 | 3544 | 0.31% | 0.27% | 0.12% |
| Cerberus | Engineer-class sentry battery (AU) | 210 | 2880 | 0.16% | 0.41% | 0.08% |
| UNSC | GA-TL1 Longsword interceptor | 64 | 1720 | 0.04% | 0.04% | 1.00% |
| UNSC | Stalwart-class light frigate | 478 | 10600 | 0.27% | 0.34% | 0.32% |
| UNSC | Charon-class light frigate | 490 | 10578 | 0.05% | 0.50% | 0.32% |
| UNSC | Paris-class heavy frigate | 535 | 10892 | 0.90% | 0.27% | 0.07% |
| UNSC | Halberd-class light destroyer | 485 | 9710 | 0.44% | 0.19% | 0.04% |
| UNSC | Sahara-class heavy prowler | 281 | 10888 | 0.00% | 0.12% | 0.13% |
| UNSC | Halcyon-class light cruiser | 1170.63 | 11604 | 0.28% | 0.14% | 0.05% |
| UNSC | Autumn-class heavy cruiser | 1425 | 9372 | 0.03% | 0.20% | 0.20% |
| UNSC | Vindication-class light battleship | 1580 | 11476 | 0.00% | 0.21% | 0.80% |
| UNSC | Orion-class assault carrier | 2220 | 12588 | 0.30% | 0.26% | 0.14% |
| UNSC | Epoch-class heavy carrier | 2563 | 11520 | 0.52% | 0.17% | 0.09% |
| UNSC | Moncton-class orbital weapon platform | 536 | 1056 | 0.00% | 0.16% | 0.29% |
