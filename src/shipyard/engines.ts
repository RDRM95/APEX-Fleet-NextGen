import type { Kind } from '../types'
import { Forge, type Drive, type Point, dark, steel, alloy, voidBlack, ion, glass } from './forge'

type Bank = Drive[] // one side only, omit the reflected bank for x=0
const banks: Partial<Record<Kind, Bank>> = {
  dreadnought: [
    [36, 21, 474, 30],
    [116, -32, 500, 32],
  ],
  valkyrie: [
    [37, 26, 466, 31],
    [120, -20, 500, 38],
    [205, -48, 431, 18],
  ],
  cruiser: [
    [87, -18, 500, 33],
    [0, 23, 463, 22],
  ],
  frigate: [
    [114, -9, 500, 24],
    [0, 0, 462, 39],
  ],
  carrier: [
    [113, 6, 500, 40],
    [45, -26, 468, 28],
  ],
  fighter: [[119, -7, 500, 42]],
  agincourt: [
    [32, 10, 474, 26],
    [110, -23, 500, 33],
  ],
  phantom: [
    [78, -5, 500, 28],
    [157, -7, 445, 21],
  ],
  turian: [
    [38, 0, 500, 31],
    [137, -24, 450, 25],
  ],
  geth: [
    [0, -11, 500, 31],
    [76, -13, 433, 25],
  ],
  asari: [
    [0, 0, 500, 32],
    [152, -5, 412, 18],
  ],
}

function exhaust(k: Forge, [x, y, z, r]: Drive, light: number) {
  k.drives.push([x, y, z, r])
  if (k.far) {
    k.face(k.ring(x, y, z, r, 4), light, 4)
    return
  }
  const n = k.close ? 24 : 8
  const at = (offset: number, scale: number) => k.ring(x, y, z + offset * r, r * scale, n)
  if (!k.close) {
    const a = at(-2.7, 1),
      b = at(0, 0.92)
    k.connect(a, b, dark)
    k.face(b, light, 4)
    return
  }
  // Recessed throat, cooling jackets and a segmented ceramic lip.
  const contour = [
    [-3.7, 0.96, dark],
    [-2.3, 1.19, steel],
    [-1.52, 1.18, dark],
    [-1.34, 1, alloy],
    [-1.15, 0.97, light, 2.5],
    [-1.1, 1.12, voidBlack],
    [-0.74, 1.07, steel],
    [-0.6, 0.96, dark],
    [-0.1, 0.94, steel],
    [0, 0.88, alloy],
    [0, 0.78, dark],
    [-0.17, 0.64, light, 2],
    [-0.32, 0.6, light, 5],
  ]
  let ring: Point[] = at(-3.8, 0.88)
  for (const [offset, radius, c, e] of contour) {
    const b = at(offset, radius)
    k.connect(ring, b, c, e)
    ring = b
  }
  k.face(ring, glass, 9)
  for (let i = 0; i < n; i += 2) {
    const p = at(-1.0, 1.15),
      q = at(-0.1, 1)
    k.quad([p[i], p[i + 1], q[i + 1], q[i]], i % 6 ? alloy : steel)
    const t = at(-0.05, 0.94)
    k.quad([q[i], q[i + 1], t[i + 1], t[i]], steel)
  }
}

export function propulsion(k: Forge, kind: Kind) {
  const light = kind === 'phantom' ? 0xff9646 : kind === 'asari' ? 0x9974ff : kind === 'geth' ? 0x37ffd8 : ion
  for (const drive of banks[kind] ?? []) {
    if (drive[0] === 0) exhaust(k, drive, light)
    else k.pair(() => exhaust(k, drive, light))
  }
}
