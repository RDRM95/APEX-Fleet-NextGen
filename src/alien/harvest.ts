import { around, mix, Shell, station, TAU, type Section } from './shell'

const black = 0x101320,
  charcoal = 0x242633,
  shadow = 0x343144
const blue = 0x353a4b,
  indigo = 0x484c5f,
  titanium = 0x8594aa,
  cold = 0xbad5ff
const red = 0xf21616,
  blood = 0x990715,
  hot = 0xff6238,
  gold = 0xf68026

type Family = 'harbinger' | 'reaper' | 'destroyer'
type Lod = 0 | 1 | 2

// A separate mantle profile changes the plan, crest and hood of the small
// four-clawed hull. Both end at the edge of the upper iris surround.
const shield: Section[] = [
  [0, 77, -400, 2, 2],
  [0, 70, -342, 36, 31],
  [0, 60, -290, 67, 48],
  [0, 49, -226, 96, 67],
  [0, 37, -170, 124, 86],
  [0, 22, -115, 159, 102],
  [0, 10, -65, 177, 109],
  [0, 12, -18, 169, 109],
  [0, 31, 12, 126, 84],
  [0, 49, 46, 68, 44],
  [0, 63, 58, 3, 2],
]
const mantle: Section[] = [
  [0, 19, -436, 3, 2],
  [0, 22, -347, 28, 17],
  [0, 18, -261, 53, 31],
  [0, 20, -187, 78, 48],
  [0, 22, -117, 102, 66],
  [0, 18, -61, 129, 83],
  [0, 14, -3, 147, 93],
  [0, 18, 46, 146, 91],
  [0, 31, 93, 117, 65],
  [0, 45, 125, 72, 43],
  [0, 49, 158, 2, 1],
]

/** Thin sheets float above a recessed dark core. Each patch turns down
 * along the sides, so specular glints catch the edges at grazing angles.
 */
function carapace(s: Shell, rows: Section[], leader: boolean) {
  s.body(rows, 32, black)
  const signal = leader ? gold : red
  for (const side of [-1, 1]) {
    // Mirror angular bounds while preserving the outward winding.
    const panel = (
      a: number,
      b: number,
      from: number,
      to: number,
      paint: number,
      rise: number,
      light = 0,
      bevel = true,
    ) => {
      const n = bevel ? Math.max(4, Math.ceil((b - a) * 8)) : 2
      const m = bevel ? Math.max(5, Math.ceil((to - from) * 3)) : Math.ceil((to - from) * 1.5)
      s.patch(
        n,
        m,
        paint,
        light,
        (u, v) => {
          const edge = bevel && (u === 0 || u === 1 || v === 0 || v === 1)
          const theta = mix(a, b, side === 1 ? u : 1 - u)
          const t = mix(from, to, v)
          const sweep = 0.31 * Math.cos(2 * theta + 0.65) * Math.sin((t * Math.PI) / 10)
          const ring = station(rows, t + sweep)
          // Diagonal facets rise towards the axial crest.
          const full = rise * (edge ? 0.32 : 1 + 0.16 * Math.sin(u * Math.PI))
          return around(ring, side === 1 ? theta : Math.PI - theta, full)
        },
        false,
        bevel ? (u, v) => 0.27 + 0.85 * Math.min(1, u * 5, (1 - u) * 5, v * 5, (1 - v) * 5) : undefined,
      )
    }
    for (let j = 0; j < 9; j++) {
      const t = 0.5 + j
      panel(1.28, 1.55, t, t + 0.986, j % 2 === 0 ? indigo : blue, 8)
      panel(0.67, 1.264, t, t + 0.972, j % 3 === 0 ? blue : indigo, 7)
      panel(-1.56, -0.93, t, t + 0.974, j % 3 ? charcoal : shadow, 5)
      panel(-0.906, -0.41, t, t + 0.952, j % 2 ? shadow : blue, 6.5)
      // Large shoulder pieces with a narrower recessed black vent each side.
      if (j > 3) panel(0.07, 0.65, t, t + 0.97, j % 2 ? indigo : blue, 9)
      for (let k = 0; k < 4; k++) {
        const f = t + 0.25 * k
        panel(-0.39, 0.06, f, f + 0.225, k % 2 ? shadow : charcoal, 4, 0, false)
        if (j < 4) panel(0.06, 0.65, f, f + 0.098, blue, 5, 0, false)
      }
      // A bright edge, tiny staggered running lights, then an indigo shadow.
      panel(1.248, 1.282, t + 0.07, t + 0.89, titanium, 6.5, 0, false)
      panel(-0.174, -0.14, t + 0.22, t + 0.48, signal, 6, 2.8, false)
      if (j % 2 === 1) panel(-1.35, -1.31, t + 0.32, t + 0.77, cold, 8, 1.8, false)
      panel(
        0.705,
        0.748,
        t + 0.065,
        t + 0.907,
        j % 4 === 0 ? signal : charcoal,
        8,
        j % 4 === 0 ? 2.1 : 0,
        false,
      )
      // Incised traces and segmented inlays in the dorsal plates.
      if (j > 1) {
        panel(0.887, 0.915, t + 0.15, t + 0.85, shadow, 9, 0, false)
        panel(1.108, 1.128, t + 0.189, t + 0.821, black, 9, 0, false)
        panel(1.313, 1.362, t + 0.205, t + 0.753, black, 10, 0, false)
        for (let k = 0; k < 6; k++) {
          const f = t + 0.22 + k * 0.08
          panel(
            1.316,
            1.354,
            f,
            f + 0.035,
            k === 2 && j % 3 === 0 ? signal : blue,
            11,
            k === 2 && j % 3 === 0 ? 2 : 0,
            false,
          )
          panel(0.956, 1.045, f + 0.047, f + 0.082, k % 2 === 0 ? charcoal : shadow, 9.2, 0, false)
        }
      }
      if (j > 3)
        for (let k = 0; k < 3; k++) {
          panel(0.21, 0.55, t + 0.15 + k * 0.165, t + 0.21 + k * 0.165, black, 11.4, 0, false)
          panel(
            0.22,
            0.31,
            t + 0.15 + k * 0.165,
            t + 0.21 + k * 0.165,
            k === 1 ? signal : darkSignal(leader),
            12,
            1.8,
            false,
          )
        }
    }
    panel(0.564, 0.6, 0.84, 4.31, signal, 6, 2.25, false)
    panel(-0.454, -0.41, 1.41, 7.53, blood, 6, 1.8, false)
    panel(-0.42, 1.55, 9.49, 9.95, blue, 4)
  }
}

function darkSignal(leader: boolean) {
  return leader ? 0xb54419 : blood
}

function tail(s: Shell, d: boolean, lod: Lod, leader: boolean) {
  for (const side of [-1, 1]) {
    const crest: Section[] = d
      ? [
          [33 * side, 167, -500, 1, 1],
          [46 * side, 163, -425, 12, 10],
          [66 * side, 125, -290, 23, 28],
          [80 * side, 96, -150, 37, 37],
          [79 * side, 79, -39, 39, 37],
          [61 * side, 62, 3, 16, 12],
        ]
      : [
          [11 * side, 22, -500, 1, 1],
          [15 * side, 29, -427, 10, 7],
          [26 * side, 41, -322, 19, 13],
          [43 * side, 52, -230, 28, 20],
          [64 * side, 65, -128, 35, 19],
          [79 * side, 62, -35, 26, 14],
        ]
    s.body(crest, lod ? 5 : 10, blue)
    if (lod === 0) {
      const filament = crest.map(([x, y, z, w, h]): Section => [x + (w - 0.8) * side, y, z, 1.5, 1.8])
      s.body(filament, 5, leader ? gold : red, 2.3)
      const spine = crest.map(([x, y, z, w, h]): Section => [x, y + h - 1, z, w * 0.15, 2])
      s.body(spine, 6, titanium)
    }
  }
}

// The longer limbs curve in from the backs of the shoulders. The two
// shorter pairs leave the central aperture clear from ahead and below.
const outer: Section[] = [
  [94, -4, -105, 16, 11],
  [121, -16, -51, 38, 29],
  [143, -30, 19, 41, 35],
  [177, -46, 89, 32, 30],
  [200, -47, 149, 41, 38],
  [203, -38, 199, 30, 27],
  [194, -24, 264, 24, 25],
  [174, -14, 325, 20, 19],
  [145, -16, 390, 15, 15],
  [111, -30, 451, 8, 9],
  [71, -55, 500, 0.6, 0.6],
]
const upper: Section[] = [
  [74, 18, -52, 16, 11],
  [99, 28, 12, 35, 34],
  [129, 37, 58, 36, 34],
  [152, 48, 118, 23, 28],
  [159, 52, 167, 30, 30],
  [156, 46, 210, 24, 22],
  [143, 31, 252, 23, 18],
  [123, 22, 305, 17, 14],
  [100, 15, 352, 12, 10],
  [71, 11, 392, 6, 6],
  [39, 9, 431, 0.4, 0.4],
]
const belly: Section[] = [
  [34, -38, -49, 15, 16],
  [62, -54, -4, 29, 34],
  [69, -83, 45, 31, 28],
  [87, -110, 99, 25, 20],
  [103, -127, 146, 32, 26],
  [112, -127, 181, 18, 18],
  [117, -118, 239, 16, 15],
  [115, -100, 301, 14, 16],
  [103, -85, 366, 12, 10],
  [82, -76, 417, 7, 6],
  [45, -63, 459, 0.5, 0.5],
]
const hook: Section[] = [
  [98, 9, -230, 9, 12],
  [147, -2, -161, 44, 43],
  [193, -19, -98, 48, 49],
  [265, -49, -37, 52, 49],
  [300, -73, 39, 60, 66],
  [310, -82, 111, 49, 42],
  [292, -80, 194, 31, 38],
  [256, -63, 275, 25, 32],
  [226, -43, 362, 21, 21],
  [188, -21, 438, 15, 15],
  [123, 11, 500, 1, 1],
]
const inner: Section[] = [
  [56, -19, -225, 19, 9],
  [90, -56, -145, 40, 49],
  [103, -88, -69, 43, 46],
  [131, -134, -9, 45, 35],
  [155, -172, 43, 46, 43],
  [162, -178, 115, 28, 29],
  [159, -160, 194, 23, 26],
  [151, -132, 253, 25, 22],
  [136, -109, 319, 19, 19],
  [104, -85, 397, 11, 12],
  [51, -69, 452, 1, 1],
]

function limb(s: Shell, profile: Section[], side: number, lod: Lod, leader: boolean) {
  const p = profile.map(([x, y, z, w, h]): Section => [x * side, y, z, w, h])
  if (lod === 2) {
    // Three triangular stations, open ends smaller than a pixel.
    s.body([p[0], p[4], p[10]], 3, indigo)
    return
  }
  if (lod === 1) {
    s.body([p[0], p[1], p[3], p[4], p[5], p[7], p[9], p[10]], 6, blue)
    const [x, y, z, w, h] = p[4]
    s.body(
      [
        [x, y, z - 4, w + 3, h + 3],
        [x, y, z + 4, w + 3, h + 3],
      ],
      6,
      leader ? gold : red,
      2.6,
    )
    return
  }
  s.body(p, 10, charcoal)
  const signal = leader ? gold : red
  for (let i = 0; i < 9; i++) {
    // Each shell flares over the dark joint and contracts to a metal collar.
    const cap = (f: number, r: number): Section => {
      const [x, y, z, w, h] = station(p, i + f)
      return [x, y, z, w * r, h * r]
    }
    const shell = [cap(0.053, 1.0), cap(0.113, 1.12), cap(0.64, 1.17), cap(0.87, 1.16), cap(0.94, 1.0)]
    s.patch(
      12,
      shell.length - 1,
      i % 3 ? blue : indigo,
      0,
      (u, v) => around(shell[Math.round(v * 4)], u * TAU),
      true,
      (u, v) => (v === 0 || v === 1 ? 0.21 : 0.86 - 0.12 * Math.sin(TAU * u * 5)),
    )
    s.body([cap(0.847, 1.174), cap(0.885, 1.18)], 12, titanium)
    s.body(
      [cap(0.967, 1.025), cap(0.997, 1.025)],
      10,
      i === 4 || i === 1 ? signal : shadow,
      i === 4 || i === 1 ? 2.4 : 0,
    )
    for (const angle of [0, 1.3, 3.14, 4.45]) {
      s.patch(2, 3, black, 0, (u, v) => around(cap(0.19 + v * 0.61, 1.19), angle + u * 0.19))
    }
    // Broken lights in the outer groove and three knuckle gills.
    const a = side === 1 ? 0 : Math.PI
    for (let k = 0; k < 3; k++) {
      s.patch(1, 1, k === 0 ? signal : darkSignal(leader), 2.2, (u, v) =>
        around(cap(0.348 + v * 0.051 + k * 0.076, 1.215), a + u * 0.136),
      )
      s.patch(3, 1, black, 0, (u, v) =>
        around(cap(0.41 + v * 0.047 + k * 0.102 + 0.076 * u, 1.192), a + 0.42 + u * 0.52),
      )
      s.patch(2, 1, titanium, 0, (u, v) =>
        around(cap(0.473 + v * 0.021 + k * 0.102 + 0.076 * u, 1.196), a + 0.52 + u * 0.33),
      )
    }
    s.patch(1, 3, shadow, 0, (u, v) => around(cap(0.12 + v * 0.75, 1.2), a - 0.7 + u * 0.1))
  }
  const [x, y, z, w, h] = p[4]
  s.body(
    [
      [x, y + h * 0.5, z - h * 0.69, w * 0.65, 4],
      [x, y + h, z - h * 0.35, w * 0.58, h * 0.35],
      [x, y + h * 0.91, z + h * 0.31, w * 0.48, h * 0.29],
      [x, y + h * 0.38, z + h * 1.85, 1, 1],
    ],
    7,
    shadow,
  )
  const blade = p.slice(7).map(([a, b, c, r, t]): Section => [a + side * r * 0.92, b, c, r * 0.35, t * 0.32])
  s.body(blade, 6, indigo)
  s.body(p.slice(9), 6, titanium)
}

/** The central lens is recessed behind an open array of overlapping scales. */
export function iris(s: Shell, x: number, y: number, z: number, r: number, lod: Lod, leader = false) {
  const signal = leader ? gold : red
  if (lod === 2) {
    s.lens(
      x,
      y,
      z,
      r,
      [
        [0, 1.25, black],
        [0.24, 0.001, signal, 3.8],
      ],
      5,
    )
  } else if (lod === 1) {
    s.lens(
      x,
      y,
      z,
      r,
      [
        [-1, 1.25, black],
        [0, 1.15, charcoal],
        [0.17, 0.71, signal, 2.2],
        [0.28, 0.001, hot, 3],
      ],
      10,
    )
  } else {
    s.lens(
      x,
      y,
      z,
      r,
      [
        [-1.4, 0.96, black],
        [-0.33, 1.17, shadow],
        [-0.27, 1.22, indigo],
        [-0.03, 1.18, black],
        [0.1, 1.09, titanium],
        [0.09, 0.98, black],
        [0.06, 0.89, signal, 2.5],
        [-0.09, 0.87, darkSignal(leader), 1],
        [-0.18, 0.63, black],
        [-0.12, 0.56, titanium],
        [-0.08, 0.51, signal, 2.9],
        [0.01, 0.34, signal, 4],
        [0.06, 0.22, hot, 4],
        [0.07, 0.001, 0xffc793, 6],
      ],
      48,
    )
    // Crescent iris leaves, running from the underside of the retaining
    // ring towards the centre of the aperture. The dark gaps rotate inward.
    for (let j = 0; j < 27; j++) {
      const a = (TAU * j) / 27
      s.patch(2, 3, j % 3 === 0 ? blue : black, 0, (u, v) => {
        const t = a + 0.193 * u + 0.34 * v
        const d = r * (1.03 - v * (j % 3 === 0 ? 0.6 : 0.47))
        return [x + Math.cos(t) * d, y + Math.sin(t) * d, z + r * (0.154 - 0.13 * v)]
      })
      s.patch(1, 3, j % 3 === 0 ? signal : shadow, j % 3 === 0 ? 2 : 0, (u, v) => {
        const t = a + 0.048 + 0.056 * u + 0.174 * v
        const d = r * (0.958 - v * 0.338)
        return [x + Math.cos(t) * d, y + Math.sin(t) * d, z + r * (0.157 - 0.059 * v)]
      })
    }
    for (let k = 0; k < 12; k++) {
      const t = (k * TAU) / 12
      s.patch(
        4,
        3,
        k % 2 ? blue : indigo,
        0,
        (u, v) => {
          const a = t + u * 0.454 + v * 0.36
          const rad = r * (1.36 - v * 0.38)
          return [
            x + Math.cos(a) * rad,
            y + Math.sin(a) * rad,
            z + r * (-0.6 + v * 0.839 - 0.17 * Math.abs(u - 0.5)),
          ]
        },
        false,
        (u, v) => 0.31 + 0.79 * Math.sin(u * Math.PI) * v,
      )
    }
  }
}

function crown(s: Shell, side: number, lod: Lod) {
  // Additional bladed outriggers and tracking lenses on the command hull.
  const collar: Section[] = [
    [177 * side, 132, -312, 1, 1],
    [152 * side, 124, -201, 12, 11],
    [131 * side, 97, -119, 27, 16],
    [127 * side, 77, -22, 33, 21],
    [106 * side, 70, 74, 37, 22],
    [73 * side, 61, 121, 18, 19],
  ]
  s.body(collar, lod ? 5 : 10, indigo)
  if (lod === 0) {
    s.body(
      collar.map(([x, y, z, w, h]) => [x, y + h - 1, z, w / 6 + 1, 2] as Section),
      6,
      gold,
      3,
    )
    for (const [x, y, z] of [
      [73, 61, 120],
      [35, 82, 130],
    ]) {
      s.lens(
        x * side,
        y,
        z,
        15,
        [
          [-1.8, 1.25, black],
          [0.18, 1.13, blue],
          [0.37, 0.94, black],
          [0.35, 0.56, gold, 2],
          [0.49, 0.001, hot, 5],
        ],
        12,
      )
    }
  }
}

export function harvest(s: Shell, kind: Family, lod: Lod) {
  const leader = kind === 'harbinger',
    d = kind === 'destroyer'
  const p = d ? shield : mantle
  const y = d ? -34 : -17,
    z = d ? 45 : 152,
    r = d ? 73 : 45
  if (lod === 2) {
    s.body([[0, 42, -500, 1, 1], p[6], [0, y, z, r, r]], 4, indigo)
    for (const side of [-1, 1]) limb(s, d ? hook : outer, side, lod, leader)
    iris(s, 0, y, z, r, lod, leader)
    return
  }
  if (lod === 1) s.body(p, 10, blue)
  else carapace(s, p, leader)
  tail(s, d, lod, leader)
  for (const side of [-1, 1]) {
    if (leader) crown(s, side, lod)
    for (const profile of d ? [hook, inner] : [outer, upper, belly]) limb(s, profile, side, lod, leader)
  }
  iris(s, 0, y, z, r, lod, leader)
  if (lod === 1) return
  // Five small interleaved feelers in a shallow fan below the lens.
  for (let j = -2; j <= 2; j++) {
    const pitch = 1.39 - Math.abs(j) * 0.37
    s.body(
      [
        [r * 0.39 * j, y - pitch * r * 0.53, z - 72, 13, 12],
        [r * 0.58 * j, y - r * pitch * 0.887, z - 31, 10, 11],
        [r * 0.704 * j, y - r * pitch, z + 13, 6, 7],
        [r * 0.57 * j, y - r * pitch * 0.79, z + 68, 5, 4],
        [r * 0.417 * j, y - r * pitch * 0.51, z + 102, 1, 1],
      ],
      7,
      indigo,
    )
  }
  // Lit vertebrae under the abdomen.
  for (let i = 0; i < 11; i++) {
    const [, cy, cz, , h] = station(p, 1.41 + i * 0.54)
    s.body(
      [
        [0, cy - h, cz - 4, 4, 3],
        [0, cy - h - 4, cz, 8, 5],
        [0, cy - h - 7, cz + 6, 4, 3],
      ],
      6,
      leader ? gold : red,
      2.9,
    )
  }
}
