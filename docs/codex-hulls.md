# NextGen 1.1 ship designs

[Play the first pass](../README.md) · [Download for Windows](https://raw.githubusercontent.com/RDRM95/APEX-Fleet-NextGen/refs/heads/main/windows/APEX-Fleet-NextGen-Windows.zip) · [Raw measurements](hull-coverage.json)

![The sixteen hulls rendered by the game](images/catalogue.png)

Each first-pass role maps to a design in the original Codex fleet. In battle, the renderer uses the Codex metre values. Collision and formation calculations use the existing simulation profile to preserve gameplay. Shipyard displays both values. The active Reaper limbs have separate shoulder and elbow pivots. The same rotation and scale apply to the hull, drive markers and optical centres.

## How close are the silhouettes?

The geometry check rasterizes the visible source model and compares it with each delivered mesh from the top, side and bow on a 320-pixel grid. Overlap is the intersection of occupied pixels divided by their union. Each row reports the weakest of the three views. These scores measure agreement with the authored Codex geometry, independent of lighting or external artwork.

| Role | Codex class | Metres | Close triangles | Close | Medium | Distant |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| dreadnought | `alliance_dreadnought` | 888 | 14164 | 98.88% | 99.23% | 89.44% |
| cruiser | `alliance_cruiser` | 520 | 8578 | 97.43% | 99.82% | 87.91% |
| frigate | `alliance_frigate` | 170 | 10706 | 99.26% | 100.00% | 92.97% |
| carrier | `alliance_carrier` | 900 | 14720 | 98.27% | 99.99% | 89.95% |
| fighter | `alliance_fighter` | 18 | 2052 | 99.20% | 100.00% | 88.87% |
| agincourt | `alliance_agincourt` | 1450 | 13044 | 98.91% | 96.76% | 72.73% |
| valkyrie | `alliance_valkyrie` | 2020 | 16676 | 99.64% | 99.47% | 86.71% |
| turian | `turian_cruiser` | 560 | 8200 | 98.29% | 100.00% | 81.78% |
| asari | `asari_frigate` | 170 | 10048 | 99.43% | 99.94% | 91.38% |
| phantom | `cerberus_phantom` | 310 | 4236 | 99.33% | 100.00% | 92.86% |
| geth | `geth_dreadnought` | 1100 | 22508 | 99.70% | 98.37% | 91.32% |
| reaper | `reaper_capital` | 2000 | 21515 | 99.59% | 91.25% | 84.66% |
| harbinger | `harbinger` | 2400 | 23157 | 99.96% | 89.42% | 84.87% |
| destroyer | `reaper_destroyer` | 160 | 17792 | 99.88% | 93.65% | 84.75% |
| oculus | `reaper_oculus` | 16 | 2960 | 99.45% | 99.60% | 80.53% |
| collector | `collector_cruiser` | 1100 | 12960 | 98.07% | 96.32% | 71.82% |

Average overlap across all 48 views was 99.52% close, 98.41% medium and 89.22% distant. Close-up views keep the source triangles plus fitted panels, lamps and drive collars. Medium and distant ships use simplified meshes so large formations can share GPU batches. The distant limit is 80 triangles. The least accurate view is the distant Collector cruiser bow at 71.82%.

## Rebuild the data

The game ships the finished models and works offline. To regenerate them, provide clean local copies of [Codex b2c89f0](https://github.com/RDRM95/reaperwarCodexBuild/tree/b2c89f0075f669c968a61e7fabfb5968e25b1810) and [Remastered 554f083](https://github.com/RDRM95/APEX-Fleet-NextGen/tree/554f083e87fc4960afccea8492dc6ae92015a91e). Run these commands from the NextGen source folder, replacing the two paths with those checkouts.

```sh
npm ci
npm run bake:ships -- /path/to/Codex /path/to/Remastered
node scripts/orbits.mjs
npm test
npm run verify:ships
npm run package
```

The bake reads visible source triangles, converts the local axes to the first-pass coordinate system and adds close-range fittings. Meshoptimizer runs offline. Eighty-eight bytes per vertex encode positions, normals, albedo, emission, coating and joints before lossless compression. The game expands each mesh once on first use and shares its buffers between matching ships.
