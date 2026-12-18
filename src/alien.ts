import type { BufferGeometry } from 'three'
import type { Kind } from './types'
import { iris, harvest } from './alien/harvest'
import { around, Shell, station, TAU, type Section } from './alien/shell'

type Detail = 0 | 1 | 2

/** A suspended iris with a threefold sensor crown. The long ribs open
 * around the sensors, joining at a luminous collar behind the globe. */
function oculus(s: Shell, lod: Detail) {
  const globe: Section[] = [
    [0, 0, -500, 1, 1],
    [0, 0, -411, 218, 218],
    [0, 0, -312, 326, 326],
    [0, 0, -179, 401, 401],
    [0, 0, -31, 418, 418],
    [0, 0, 73, 397, 397],
    [0, 0, 210, 356, 356],
    [0, 0, 323, 291, 291],
    [0, 0, 400, 182, 182],
  ]
  if (lod === 2) {
    s.body([globe[0], globe[4], globe[7]], 6, 0x4e4b5a)
    s.body([globe[7], [0, 0, 500, 1, 1]], 6, 0xff2538, 3)
    return
  }
  s.body(globe, lod ? 12 : 24, 0x22202f)
  iris(s, 0, 0, lod ? 430 : 440.25, 250, lod)
  for (let i = 0; i < 3; i++) {
    const t = (i * TAU) / 3 + Math.PI / 2
    s.lens(
      320 * Math.cos(t),
      320 * Math.sin(t),
      289,
      63,
      [
        [-2, 1, 0],
        [-0.4, 1.21, 0x575569],
        [0.24, 1.03, 0x252030],
        [0.55, 0.77, 0xa0b4c4],
        [0.65, 0.59, 0xb32b1b, 1.8],
        [0.86, 0.001, 0xff764b, 3.4],
      ],
      lod ? 7 : 16,
    )
  }
  if (lod === 1) return
  for (let j = 0; j < 12; j++) {
    const t = ((j + 0.5) * TAU) / 12
    const last = j % 4 === 0 || j % 4 === 1 ? 5.65 : 6.66
    s.patch(
      6,
      16,
      j % 2 ? 0x485064 : 0x5b6073,
      0,
      (u, v) => {
        const k = 0.8 + v * (last - 0.8)
        const d = u === 0 || u === 1 || v === 1 ? 8 : 34
        return around(station(globe, k), t + 0.478 * u + 0.44 * (1 - v), d)
      },
      false,
      (u, v) => 0.35 + 0.8 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI),
    )
    s.patch(2, 10, j % 3 ? 0x13131d : 0xff1728, j % 3 ? 0 : 2.6, (u, v) => {
      const f = 0.3 + 0.54 * v
      return around(station(globe, 0.8 + f * (last - 0.8)), t + 0.15 + u * 0.058 + 0.44 * (1 - f), 41)
    })
  }
  for (const i of [2.67, 4.79]) {
    const ring = (t: number, w: number): Section => {
      const [, , z, r] = station(globe, t)
      return [0, 0, z, r + w, r + w]
    }
    s.body([ring(i - 0.24, 9), ring(i - 0.16, 52), ring(i + 0.16, 52), ring(i + 0.24, 9)], 36, 0x76758a)
    s.body([ring(i - 0.09, 55), ring(i + 0.09, 55)], 36, 0x151620)
    s.body([ring(i - 0.026, 56), ring(i + 0.026, 56)], 36, 0xff1221, 2.7)
  }
}

/** A mineral shell in overlapping amber-lit leaves. The folded radial
 * stern and four paired petal sockets deliberately have no leg rig. */
function collector(s: Shell, lod: Detail) {
  const wax = 0xffad31,
    amber = 0xff6c16,
    brown = 0x60423c,
    umber = 0x372525
  const trunk: Section[] = [
    [0, 0, -497, 1, 1],
    [0, 0, -411, 71, 62],
    [0, 7, -337, 111, 95],
    [0, 10, -262, 124, 103],
    [0, 17, -183, 170, 153],
    [0, 13, -92, 198, 168],
    [0, 4, 12, 201, 157],
    [0, 2, 98, 182, 143],
    [0, -2, 201, 168, 136],
    [0, 0, 296, 150, 116],
    [0, 0, 403, 123, 95],
    [0, 0, 464, 75, 73],
  ]
  if (lod === 2) {
    s.body([[0, 0, -500, 1, 1], trunk[3], trunk[5], trunk[8], trunk[11]], 6, 0x906447)
    s.body([trunk[11], [0, 0, 500, 0.1, 0.1]], 6, wax, 3)
    return
  }
  const head = lod === 1
  s.body(trunk, head ? 9 : 24, umber)
  s.lens(
    0,
    0,
    455,
    70,
    [
      [-1, 1.15, 0],
      [-0.1, 1.14, brown],
      [0.39, 0.99, umber],
      [0.18, 0.71, amber, 2],
      [0.53, 0.52, wax, 3],
      [45 / 70, 0.001, 0xffedba, 6],
    ],
    head ? 8 : 24,
  )
  // Spokes about the exposed stern, gradually opening into swept spines.
  const count = head ? 8 : 16
  for (let j = 0; j < count; j++) {
    const a = (j * TAU) / count,
      c = Math.cos(a),
      n = Math.sin(a)
    const extent = 148 + (j % 4 === 0 ? 122 : j % 2 === 0 ? 71 : 20)
    s.body(
      [
        [extent * c, extent * n, j % 4 === 0 ? -500 : -456, 1, 1],
        [191 * c, 181 * n, -351, 22, 18],
        [142 * c, 128 * n, -291, 27, 25],
        [91 * c, 93 * n, -247, 12, 14],
      ],
      head ? 4 : 7,
      brown,
    )
    if (!head) {
      s.body(
        [
          [c * 69, n * 63, -419, 3, 4],
          [c * 111, n * 100, -347, 8, 9],
          [c * 133, n * 112, -296, 6, 7],
        ],
        5,
        amber,
        2.2,
      )
    }
  }
  if (head) {
    for (let j = 0; j < 8; j++) {
      s.patch(2, 4, 0xaa795b, 0, (u, v) => around(station(trunk, 3 + v * 7.5), (TAU * j) / 8 + u * 0.71, 18))
      s.patch(1, 4, wax, 2, (u, v) => around(station(trunk, 3 + v * 7.5), (TAU * j) / 8 + u * 0.034, 25))
    }
    return
  }
  const tones = [0x493126, 0x693e2b, 0x84624d, 0x7c4b35, 0x422e2c, 0x644132, 0x795134]
  // Deterministic irregular cells give the plated skin its grain. Metallic
  // strips in the channels between leaves stay visible from the stern.
  for (let j = 0; j < 18; j++) {
    const a = (j * TAU) / 18
    for (let k = 0; k < 8; k++) {
      const h = (j * 29 + k * 47 + j * k * 67 + 31) % 113
      const fill = tones[h % tones.length]
      const t0 = k + 2.94 + (j % 3) * 0.083
      const tile = (u: number, v: number, depth: number) => {
        const bevel = u === 0 || u === 1 || v === 0 || v === 1
        const rings = station(trunk, t0 + v * 0.985 - 0.227 * Math.abs(u - 0.5))
        return around(
          rings,
          a + 0.334 * u + 0.066 * Math.sin(2 * j + v + k),
          depth + (bevel ? 2 : 16 + h * 0.104),
        )
      }
      s.patch(
        5,
        5,
        fill,
        0,
        (u, v) => tile(u, v, 1),
        false,
        (u, v) => 0.12 + 1.13 * Math.pow(Math.sin(Math.PI * u) * Math.sin(Math.PI * v), 0.34),
      )
      if (h % 7 > 2) s.patch(1, 2, umber, 0, (u, v) => tile(0.54 + u * 0.093, 0.254 + v * 0.469, 4))
      if (h % 3 !== 0) s.patch(1, 2, amber, 2.4, (u, v) => tile(0.86 + u * 0.044, 0.104 + v * 0.64, 4))
    }
    s.patch(2, 7, wax, 1.8, (u, v) => around(station(trunk, 3 + v * 7.7), a + 0.02 * u, 10))
    const c = Math.cos(a),
      n = Math.sin(a)
    s.body(
      [
        [145 * c, 110 * n, 348, 28, 26],
        [132 * c, 101 * n, 417, 26, 25],
        [120 * c, 93 * n, 444 + (j % 3) * 17, 17, 18],
        [100 * c, 81 * n, 482 + (j % 3) * 9, 1, 1],
      ],
      6,
      tones[j % tones.length],
    )
    s.patch(2, 4, j % 2 ? umber : brown, 0, (u, v) => {
      const r = 85 - 55 * v
      const t = a + u * 0.267 + 0.48 * v
      return [Math.cos(t) * r, Math.sin(t) * r, 476 + v * 22]
    })
  }
  for (const side of [-1, 1])
    for (const row of [5.34, 8.49]) {
      const [, , z, r] = station(trunk, row)
      // Form the green sockets in local axis coordinates and turn them outboard.
      const pod = (a: number, b: number, depth: number): [number, number, number] => [
        side * (r + depth),
        b,
        z - side * a,
      ]
      for (let j = 0; j < 8; j++) {
        s.patch(4, 4, tones[j % tones.length], 0, (u, v) => {
          const a = (j * TAU) / 8 + u * 0.72,
            k = 1 - v * 0.59
          return pod(Math.cos(a) * k * 96, Math.sin(a) * k * 62, 3 + v * 54 + Math.sin(u * Math.PI) * 13)
        })
      }
      s.patch(
        18,
        4,
        0x65fd70,
        1.7,
        (u, v) =>
          pod(
            Math.cos(u * TAU) * 48 * (1 - v * 0.999),
            Math.sin(u * TAU) * 24 * (1 - v * 0.999),
            34 + v * 23,
          ),
        true,
        (u, v) => 0.12 + v * 0.9,
      )
    }
}

export function buildAlien(kind: Kind, lod: Detail): BufferGeometry {
  const s = new Shell()
  switch (kind) {
    case 'reaper':
    case 'harbinger':
    case 'destroyer':
      harvest(s, kind, lod)
      break
    case 'collector':
      collector(s, lod)
      break
    case 'oculus':
      oculus(s, lod)
      break
    default:
      throw new Error('Not a Harvest hull — ' + kind)
  }
  return s.finish()
}
