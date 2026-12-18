import type { BufferGeometry } from 'three'
import type { Kind } from './types'
import { Forge, bone, blue, steel, dark, frost } from './shipyard/forge'
import { dreadnought, cruiser, carrier, agincourt } from './shipyard/alliance'
import { asari, fighter, frigate, geth, phantom, turian } from './shipyard/escorts'
import { propulsion } from './shipyard/engines'

// At a few dozen pixels keep the silhouette, breaks in the outline and drives.
function silhouette(k: Forge, kind: Kind) {
  switch (kind) {
    case 'carrier':
      k.body(
        [
          [-186, 0, 0, 63, 30],
          [429, 0, 0, 79, 58],
        ],
        steel,
      )
      k.pair(() =>
        k.body(
          [
            [-500, 105, -8, 38, 19],
            [418, 113, 5, 56, 41],
          ],
          bone,
        ),
      )
      break
    case 'geth':
      k.body(
        [
          [-449, 0, 8, 22, 29],
          [-148, 0, 38, 148, 121],
          [440, 0, 0, 37, 37],
        ],
        steel,
      )
      k.body(
        [
          [-500, 0, -73, 31, 28],
          [-195, 0, -19, 63, 64],
        ],
        dark,
      )
      break
    case 'phantom':
    case 'fighter':
    case 'turian':
    case 'asari': {
      const c = kind === 'phantom' ? dark : kind === 'asari' ? 0xa199e9 : frost
      const span = kind === 'fighter' ? 420 : kind === 'phantom' ? 305 : 360
      k.body(
        [
          [-500, 0, 0, 12, 9],
          [20, 0, 5, kind === 'asari' ? 115 : 66, 57],
          [413, 0, 0, 78, 36],
        ],
        c,
      )
      k.pair(() =>
        k.body(
          [
            [-189, 34, 0, 15, 9],
            [138, 165, -12, 116, 25],
            [405, span, -39, 13, 7],
          ],
          c,
        ),
      )
      break
    }
    default: {
      const rail = kind === 'agincourt',
        length = rail ? -189 : -500
      const span = kind === 'valkyrie' ? 195 : kind === 'cruiser' ? 86 : 114
      k.body(
        [
          [length, 0, 14, 18, 12],
          [124, 0, 9, 72, 50],
          [430, 0, 8, 66, 39],
        ],
        bone,
      )
      k.pair(() =>
        k.body(
          [
            [length + 83, 24, -10, 9, 5],
            [301, span * 0.84, -26, 46, 29],
            [427, span, -30, 37, 29],
          ],
          frost,
        ),
      )
      if (rail)
        k.body(
          [
            [-500, 0, 0, 14, 12],
            [-102, 0, 0, 19, 13],
          ],
          blue,
        )
    }
  }
}

export function buildHull(kind: Kind, lod: 0 | 1 | 2): BufferGeometry {
  const forge = new Forge(lod)
  if (lod === 2) silhouette(forge, kind)
  else
    switch (kind) {
      case 'valkyrie':
      case 'dreadnought':
        dreadnought(forge, kind === 'valkyrie')
        break
      case 'cruiser':
        cruiser(forge)
        break
      case 'carrier':
        carrier(forge)
        break
      case 'agincourt':
        agincourt(forge)
        break
      case 'fighter':
        fighter(forge)
        break
      case 'frigate':
        frigate(forge)
        break
      case 'turian':
        turian(forge)
        break
      case 'geth':
        geth(forge)
        break
      case 'asari':
        asari(forge)
        break
      case 'phantom':
        phantom(forge)
        break
      default:
        throw new Error('Unknown coalition class ' + kind)
    }
  propulsion(forge, kind)
  return forge.finish()
}
