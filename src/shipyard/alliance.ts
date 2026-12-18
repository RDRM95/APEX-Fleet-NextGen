import {
  Forge,
  Skin,
  blue,
  bone,
  frost,
  flank,
  dark,
  voidBlack,
  steel,
  alloy,
  glass,
  ion,
  amber,
} from './forge'

function flash(s: Skin, u = 0.2, v = 0.05, w = 0.56, l = 0.8, color = blue, skew = 0.08) {
  s.patch(color, u, v, w, l, 2.1, 0, skew)
  if (!s.kit.close) return
  s.patch(color, u, v + l + 0.013, w, 0.026, 2.15, 0, skew)
  s.patch(color, u, v + l + 0.048, w, 0.011, 2.15, 0, skew)
}

/** Low observatory, wraparound promenade, comms fairings. */
function island(k: Forge, x: number, y: number, z: number, size = 1) {
  const a = k.body(
    [
      [z - 87 * size, x, y + 3 * size, 19 * size, 4 * size],
      [z - 38 * size, x, y + 10 * size, 32 * size, 12 * size],
      [z + 64 * size, x, y + 11 * size, 32 * size, 12 * size],
      [z + 85 * size, x, y + 3 * size, 18 * size, 4 * size],
    ],
    frost,
    0.32,
    true,
  )
  for (const i of [0, 4]) a[1][i].patch(voidBlack, 0.13, 0.02, 0.65, 0.96, 1.6)
  if (!k.close) return
  for (const i of [0, 4]) {
    a[1][i].lights(0.5, 0.1, 0.82)
    a[0][i].lights(0.5, 0.1, 0.82, glass, 6)
  }
  k.block(x, y + 24 * size, z + 9 * size, 47 * size, 5 * size, 84 * size, dark)
  k.body(
    [
      [z - 43 * size, x, y + 27 * size, 12 * size, 2 * size],
      [z - 30 * size, x, y + 30 * size, 27 * size, 4 * size],
      [z + 52 * size, x, y + 30 * size, 24 * size, 4 * size],
    ],
    bone,
    0.26,
    true,
  )
  k.block(x, y + 25 * size, z - 33 * size, 29 * size, 2 * size, 2 * size, glass, 2)
  for (const [off, h] of [
    [-8, 19],
    [5, 13],
    [11, 32],
  ]) {
    k.block(x + off * size, y + (34 + h * 0.5) * size, z + 25 * size, 2 * size, h * size, 3 * size, steel)
    k.block(x + off * size, y + (34 + h) * size, z + 25 * size, 2.2 * size, 2 * size, 3.2 * size, amber, 4)
  }
}

function cooling(k: Forge, x: number, y: number, z: number, count: number, w: number) {
  if (!k.close) return
  k.block(x, y, z, w + 3, 2, count * 6 + 3, voidBlack)
  for (let i = 0; i < count; i++) {
    const at = z - count * 3 + i * 6
    k.block(x, y + 2, at, w, 3, 3, i % 4 ? steel : flank)
    k.block(x, y + 2, at + 1, w * 0.6, 0.8, 1.6, amber, 0.9)
  }
}

function antenna(k: Forge, x: number, y: number, z: number) {
  if (!k.close) return
  k.body(
    [
      [z - 12, x, y + 2, 6, 3],
      [z - 6, x, y + 5, 9, 6],
      [z + 11, x, y + 5, 9, 6],
    ],
    dark,
  )
  k.block(x, y + 10, z, 12, 5, 15, flank)
  k.block(x, y + 13, z, 3, 1.6, 10, glass, 1.3)
  for (const s of [-1, 1]) k.block(x + s * 4, y + 8, z - 14, 2.5, 2, 20, steel)
}

// Angled Alliance chevron and serial stencil. Decals are geometry, so all
// instances share them with the hull, without texture lookups or extra draws.
function stencil(s: Skin) {
  if (!s.kit.close) return
  const k = s.kit,
    p = (u: number, v: number) => s.point(u, v, 2.55)
  k.quad([p(0.12, 0.13), p(0.5, 0.07), p(0.5, 0.102), p(0.12, 0.162)], bone)
  k.quad([p(0.5, 0.07), p(0.88, 0.13), p(0.88, 0.162), p(0.5, 0.102)], bone)
  for (let i = 0; i < 3; i++) s.patch(bone, 0.19 + 0.12 * i, 0.18, 0.075, 0.024, 2.5)
  s.patch(bone, 0.62, 0.179, 0.19, 0.025, 2.5)
}

function ribbedIntake(s: Skin, v: number, l: number) {
  if (!s.kit.close) return
  s.panel(steel, 0.04, v, 0.92, l, 2.7)
  s.patch(voidBlack, 0.09, v + 0.04 * l, 0.82, 0.92 * l, 2.87)
  for (let j = 0; j < 9; j++) {
    const p = v + l * (j * 0.1 + 0.06)
    s.patch(flank, 0.13, p, 0.74, 0.052 * l, 3.05, 0, 0.012)
    s.patch(alloy, 0.13, p, 0.74, 0.009 * l, 3.2, 0, 0.012)
  }
}

function shuttleBay(s: Skin) {
  if (!s.kit.close) return
  s.panel(steel, 0.11, 0.26, 0.76, 0.48, 2.9)
  s.patch(voidBlack, 0.18, 0.3, 0.62, 0.4, 3.1)
  for (const u of [0.23, 0.71]) {
    s.patch(ion, u, 0.35, 0.038, 0.29, 3.22, 1.35)
    for (let i = 0; i < 2; i++) s.patch(amber, u, 0.313 + i * 0.34, 0.068, 0.018, 3.26, 2.6)
  }
  for (let i = 0; i < 8; i++) s.patch(dark, 0.28, 0.336 + i * 0.042, 0.42, 0.034, 3.2)
  s.patch(bone, 0.29, 0.49, 0.41, 0.009, 3.31)
}

/** Central armoured slab over a deep service trench and two canted keels. */
export function dreadnought(k: Forge, royal: boolean) {
  const line = royal ? 0x193f84 : blue
  const spine = k.body(
    [
      [-473, 0, 22, 18, 11],
      [-412, 0, 22, 39, 22],
      [-167, 0, 24, 59, 23],
      [38, 0, 25, 79, 25],
      [267, 0, 25, 78, 25],
      [390, 0, 24, 71, 24],
      [432, 0, 22, 61, 21],
    ],
    bone,
    0.3,
    true,
  )
  k.body(
    [
      [-455, 0, -3, 14, 8],
      [-282, 0, 1, 45, 32],
      [0, 0, -2, 80, 42],
      [339, 0, -4, 87, 43],
      [404, 0, -9, 67, 30],
    ],
    dark,
    0.29,
    true,
  )
  for (let i = 0; i < spine.length; i++) {
    for (const s of [0, 4]) {
      spine[i][s].lights(0.5, 0.08, 0.85)
      if (i > 0 && i < 4) spine[i][s].lights(s === 0 ? 0.21 : 0.79, 0.17, 0.57, glass, 8)
    }
    for (const s of [1, 3]) {
      spine[i][s].patch(line, 0.09, 0, 0.82, 1, 1.95)
      if (k.close) spine[i][s].patch(glass, 0.48, 0.14, 0.075, 0.47, 2.1, 1.2)
    }
  }
  flash(spine[1][2], 0.13, 0.07, 0.74, 0.77, line, 0.04)
  stencil(spine[1][2])
  flash(spine[2][2], 0.18, 0.01, 0.64, 0.6, line, 0.1)
  flash(spine[4][2], 0.29, 0.05, 0.42, 0.78, line, 0.04)
  if (k.close)
    for (const i of [0, 4]) {
      shuttleBay(spine[3][i])
      for (const j of [1, 2]) {
        const s = spine[j][i]
        const u = i === 0 ? 0.75 : 0.11
        s.patch(steel, u, 0.06, 0.14, 0.85, 1.66)
        for (let t = 0; t < 15; t++) s.patch(frost, u, 0.073 + t * 0.056, 0.14, 0.045, 1.85)
      }
    }
  const deck = k.body(
    [
      [-149, 0, 47, 12, 1],
      [-61, 0, 53, 29, 7],
      [273, 0, 55, 42, 8],
      [391, 0, 51, 28, 8],
    ],
    frost,
    0.33,
    true,
  )
  deck[1][2].patch(steel, 0.26, 0.05, 0.48, 0.89, 1.65)
  island(k, 0, 62, 162)
  k.pair(() => {
    const r = royal ? 8 : 0
    k.body(
      [
        [-500, 17, -13, 4, 4],
        [-396, 24, -17, 8, 7],
        [-303, 37, -19, 13, 15],
      ],
      steel,
      0.32,
    )
    const keel = k.body(
      [
        [-421, 23, -16, 4, 4, -0.23],
        [-325, 43, -18, 16, 10, -0.23],
        [-68, 79, -22, 32, 20, -0.22],
        [75, 103, -26, 44, 26, -0.21],
        [312, 113, -28, 44 + r, 29 + r, -0.2],
        [424, 116, -31, 38 + r, 27 + r, -0.16],
      ],
      bone,
      0.33,
      true,
    )
    for (const s of keel) {
      s[0].lights(0.52, 0.08, 0.82)
      s[6].patch(flank, 0.12, 0.01, 0.76, 0.97, 1.56)
      s[1].patch(line, 0.05, 0.002, 0.87, 0.996, 1.7)
    }
    for (const i of [1, 2, 3, 4]) flash(keel[i][2], 0.12, 0.03, 0.62, 0.76, line, 0.11)
    ribbedIntake(keel[3][2], 0.49, 0.32)
    ribbedIntake(keel[2][7], 0.09, 0.45)
    shuttleBay(keel[3][0])
    flash(keel[3][7], 0.1, 0.06, 0.73, 0.72, line, 0.11)
    k.body(
      [
        [-214, 56, -19, 13, 10],
        [14, 77, -17, 36, 21],
        [366, 97, -18, 33, 30],
      ],
      steel,
      0.3,
      true,
    )
    // Repeated braces, trapezoidal vent beds and rows of service lights.
    if (k.close) {
      for (let i = 0; i < 17; i++) {
        const z = 5 + i * 20
        k.block(83 + i * 0.38, 0, z, 17, 20, 9, i % 3 === 0 ? alloy : steel)
        k.block(83 + i * 0.38, 11, z, 8, 2, 4, i % 4 === 0 ? amber : ion, 1.6)
      }
      k.block(95, 6, 173, 4, 7, 282, dark)
      k.block(95, 10, 173, 1.7, 1.4, 275, flank)
      k.block(68, -39, 292, 32, 22, 118, dark)
      for (let i = 0; i < 9; i++) k.block(69, -49, 237 + i * 13, 33, 9, 7, steel)
      cooling(k, 54, 50.5, 196, 16, 15)
      cooling(k, 18, 64, 13, 10, 13)
      for (const z of [8, 57, 109, 263]) antenna(k, 48, 51, z)
      for (let i = 0; i < 10; i++) k.block(55, -40, 19 + 31 * i, 20, 7, 15 + (i % 4) * 2, steel)
      k.block(33, -47, 126, 2, 2, 247, ion, 1.9)
      k.block(19, -10, -449, 2, 1.5, 81, ion, 2)
    }
    // Aft drive cowls sit clear of the luminous rings.
    const hood = k.body(
      [
        [307, 38, 32, 23, 15],
        [366, 37, 24, 32, 31],
        [420, 37, 24, 35, 29],
      ],
      dark,
      0.34,
      true,
    )
    hood[1][2].patch(flank, 0.08, 0.08, 0.84, 0.85, 1.6)
    if (royal) {
      const vane = k.body(
        [
          [-105, 103, -25, 7, 5, -0.5],
          [88, 157, -38, 30, 12, -0.38],
          [300, 196, -46, 33, 19, -0.28],
          [387, 205, -48, 21, 17, -0.12],
        ],
        frost,
        0.24,
        true,
      )
      for (const s of vane) {
        s[2].patch(line, 0.18, 0.005, 0.58, 0.99, 1.8)
        s[2].patch(0xffb752, 0.35, 0.02, 0.095, 0.96, 2.1, 0.55)
        s[0].lights(0.5, 0.03, 0.94)
      }
      k.body(
        [
          [125, 115, -8, 12, 8, 1],
          [259, 151, 20, 13, 17, 1.4],
          [381, 198, 80, 6, 17, 1.7],
          [422, 221, 111, 3, 4, 1.7],
        ],
        line,
        0.26,
        true,
      )
    }
  })
  if (royal) {
    k.body(
      [
        [-496, 0, -10, 9, 13],
        [-382, 0, -12, 23, 25],
        [-106, 0, -9, 29, 21],
      ],
      steel,
    )
    k.face(k.ring(0, -11, -497, 10, 12).reverse(), 0x968bff, 4)
  }
}

export function cruiser(k: Forge) {
  k.body(
    [
      [-425, 0, 1, 19, 10],
      [-175, 0, 6, 36, 29],
      [140, 0, 3, 55, 39],
      [409, 0, -1, 54, 31],
    ],
    dark,
    0.28,
    true,
  )
  const deck = k.body(
    [
      [-456, 0, 10, 7, 5],
      [-342, 0, 23, 24, 14],
      [-25, 0, 29, 39, 24],
      [374, 0, 31, 43, 23],
    ],
    bone,
    0.26,
    true,
  )
  for (const d of deck) {
    d[2].patch(blue, 0.31, 0.003, 0.38, 0.994, 1.74)
    d[0].lights(0.56)
    d[4].lights(0.44)
  }
  island(k, 0, 54, 181, 0.81)
  k.pair(() => {
    k.body(
      [
        [-500, 16, -7, 4, 3],
        [-320, 21, -7, 6, 7],
        [-180, 31, -12, 9, 9],
      ],
      steel,
    )
    const wing = k.body(
      [
        [-347, 23, -5, 6, 4, -0.18],
        [-99, 46, -6, 19, 14, -0.18],
        [195, 75, -12, 46, 30, -0.14],
        [423, 85, -18, 45, 36, -0.14],
      ],
      bone,
      0.34,
      true,
    )
    for (const s of wing) {
      flash(s[2], 0.18, 0.05, 0.67, 0.78)
      s[0].lights(0.52, 0.03, 0.94)
      s[7].patch(blue, 0.16, 0.01, 0.63, 0.98, 1.6)
    }
    const fin = k.body(
      [
        [162, 82, 18, 11, 2],
        [282, 86, 30, 12, 12],
        [407, 95, 47, 4, 8],
      ],
      frost,
      0.29,
      true,
    )
    fin[1][0].patch(blue, 0.22, 0.15, 0.57, 0.8, 1.6)
    for (const z of [52, 113]) antenna(k, 21, 55, z)
    cooling(k, 16, 55, 304, 15, 12)
  })
}

export function carrier(k: Forge) {
  const hull = k.body(
    [
      [-234, 0, -17, 44, 19],
      [-50, 0, -5, 83, 48],
      [377, 0, 0, 82, 52],
      [437, 0, 2, 57, 30],
    ],
    steel,
    0.26,
    true,
  )
  hull[1][2].patch(flank, 0.24, 0.09, 0.52, 0.82, 1.8)
  k.body(
    [
      [-157, 0, 18, 31, 7],
      [-43, 0, 36, 55, 18],
      [337, 0, 42, 65, 23],
      [420, 0, 22, 41, 16],
    ],
    bone,
    0.3,
    true,
  )
  island(k, 0, 65, 210, 1.4)
  k.pair(() => {
    const arm = k.body(
      [
        [k.close ? -497 : -500, 105, -8, 38, 19],
        [-388, 111, -1, 46, 33],
        [208, 116, 2, 58, 44],
        [395, 113, 5, 54, 45],
      ],
      bone,
      0.18,
      true,
    )
    const runway = arm[1][2]
    runway.patch(dark, 0.095, 0.015, 0.81, 0.97, 2)
    for (const u of [0.13, 0.84]) runway.patch(amber, u, 0.016, 0.03, 0.97, 2.4, 0.64)
    if (k.close) {
      for (let i = 0; i < 22; i++) runway.patch(bone, 0.482, 0.024 + i * 0.0437, 0.036, 0.021, 2.36, 0.1)
      for (let i = 0; i < 11; i++) {
        runway.patch(glass, 0.2, 0.042 + i * 0.087, 0.046, 0.008, 2.4, 1.8)
        runway.patch(glass, 0.75, 0.042 + i * 0.087, 0.046, 0.008, 2.4, 1.8)
      }
      for (let i = 0; i < 9; i++) {
        const v = i * 0.109 + 0.018
        arm[1][0].panel(dark, 0.17, v, 0.66, 0.095, 2.6)
        arm[1][0].patch(voidBlack, 0.26, v + 0.014, 0.48, 0.064, 2.9)
        arm[1][0].patch(ion, 0.67, v + 0.014, 0.05, 0.064, 3.5, 2.9)
        arm[1][0].patch(amber, 0.26, v + 0.014, 0.042, 0.064, 3.5, 2.9)
      }
      k.block(105, -7, -498, 62, 23, 2, voidBlack)
      k.block(105, 3, -499, 58, 3, 2, ion, 3)
      k.block(105, -18, -499, 60, 2, 2, amber, 3)
      cooling(k, 33, 59, 58, 17, 17)
    }
    for (const s of arm) {
      s[1].patch(blue, 0.03, 0.003, 0.94, 0.994, 1.89)
      s[7].patch(blue, 0.08, 0.003, 0.84, 0.994, 1.89)
    }
    flash(arm[2][2])
  })
}

export function agincourt(k: Forge) {
  k.body(
    [
      [-166, 0, 0, 44, 31],
      [81, 0, 6, 64, 41],
      [405, 0, 6, 66, 36],
    ],
    steel,
    0.3,
    true,
  )
  const wedge = k.body(
    [
      [-218, 0, 32, 21, 5],
      [-143, 0, 38, 39, 20],
      [369, 0, 41, 61, 20],
      [422, 0, 23, 57, 19],
    ],
    bone,
    0.3,
    true,
  )
  flash(wedge[1][2], 0.26, 0.04, 0.48, 0.45)
  island(k, 0, 61, 182, 0.9)
  k.pair(() => {
    k.body(
      [
        [-500, 13, 0, 5, 8],
        [-172, 13, 0, 7, 12],
        [-88, 27, 0, 12, 14],
      ],
      frost,
    )
    if (k.close) k.block(8, 0, -349, 2, 6, 294, 0x59ffcb, 3)
    const keel = k.body(
      [
        [-192, 37, -16, 8, 7],
        [-28, 72, -17, 21, 13],
        [271, 102, -18, 40, 28],
        [418, 110, -23, 39, 32],
      ],
      bone,
      0.3,
      true,
    )
    for (const s of keel) {
      flash(s[2])
      s[0].lights(0.5)
    }
    k.body(
      [
        [22, 55, -12, 10, 11],
        [221, 77, -13, 29, 30],
        [370, 88, -19, 28, 29],
      ],
      dark,
      0.32,
      true,
    )
    if (k.close)
      for (let i = 0; i < 10; i++) {
        k.block(72, -3, 42 + i * 33, 24, 34, 19, steel)
        k.block(72, 15, 42 + i * 33, 19, 4, 9, 0x58ffaf, 1.1)
      }
  })
  if (k.close)
    for (let i = 0; i < 9; i++) {
      const z = -495 + 37 * i,
        a = k.ring(0, 0, z, 20 + i * 0.7, 14),
        b = k.ring(0, 0, z + 6, 20 + i * 0.7, 14)
      const c = k.ring(0, 0, z, 13, 14),
        d = k.ring(0, 0, z + 6, 13, 14)
      k.connect(a, b, steel)
      k.connect(c, a, flank)
      k.connect(b, d, dark)
      k.connect(d, c, 0x40ffbe, 3)
    }
}
