import { BufferGeometry, Float32BufferAttribute, Color, Vector3 } from 'three'

// Construction units are thousandths of a ship's length. Z runs from bow to stern.
// A station is [z, x, y, half beam, half depth, optional deck slope across x].
export type Station = [number, number, number, number, number, number?]
export type Point = [number, number, number]
export type Quad = [Point, Point, Point, Point]
export type Drive = [number, number, number, number]
export const bone = 0xbac7d2,
  frost = 0x95a5b0,
  flank = 0x607386,
  blue = 0x14458b
export const voidBlack = 0x09101d,
  dark = 0x1b2634,
  steel = 0x354456,
  alloy = 0x7c93a7
export const ion = 0x53cfff,
  glass = 0xa5f6ff,
  amber = 0xffab49
const paint = new Map<number, Color>()
function pigment(c: number) {
  let col = paint.get(c)
  if (!col) {
    col = new Color(c)
    paint.set(c, col)
  }
  return col
}

function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}
function dist(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}
function normal(a: Point, b: Point, c: Point) {
  return new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    .cross(new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]))
    .normalize()
}

/** Parametric addressing lets markings follow swept plates and canted flanks. */
export class Skin {
  n: Vector3
  width: number
  length: number
  constructor(
    public kit: Forge,
    public q: Quad,
  ) {
    this.n = normal(q[0], q[1], q[3])
    this.width = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2
    this.length = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2
  }
  point(u: number, v: number, h: number): Point {
    const p = mix(mix(this.q[0], this.q[1], u), mix(this.q[3], this.q[2], u), v)
    return [p[0] + h * this.n.x, p[1] + h * this.n.y, p[2] + h * this.n.z]
  }
  outline(u: number, v: number, w: number, l: number, h: number, skew = 0): Quad {
    return [
      this.point(u, v, h),
      this.point(u + w, v + skew, h),
      this.point(u + w, v + l + skew, h),
      this.point(u, v + l, h),
    ]
  }
  patch(c: number, u: number, v: number, w: number, l: number, h = 1, glow = 0, skew = 0) {
    this.kit.quad(this.outline(u, v, w, l, h, skew), c, glow)
  }
  // Raised plates with sloping reveals and a narrow shadow seam.
  panel(c: number, u: number, v: number, w: number, l: number, h = 1, tint = 1) {
    const a = this.outline(u, v, w, l, 0)
    const du = Math.min(w * 0.1, (h * 0.55) / this.width),
      dv = Math.min(l * 0.1, (h * 0.55) / this.length)
    const b = this.outline(u + du, v + dv, w - du * 2, l - dv * 2, h)
    this.kit.connect(a, b, c, 0, tint * 0.56)
    this.kit.quad(b, c, 0, tint)
  }
  /** Irregular panel breaks with occasional vents and flush access covers. */
  plate(c: number, scale = 1) {
    if (!this.kit.close || this.width < 5 || this.length < 8) return
    const rows = Math.max(1, Math.round(this.width / (24 * scale)))
    for (let i = 0; i < rows; i++) {
      const count = Math.max(1, Math.round(this.length / ((29 + this.kit.random() * 48) * scale)))
      let v = 0
      for (let j = 0; j < count; j++) {
        const next = j + 1 === count ? 1 : (j + 0.75 + 0.5 * this.kit.random()) / count
        const u = i / rows + 0.38 / this.width,
          w = 1 / rows - 0.76 / this.width,
          l = next - v - 0.75 / this.length
        const height = 0.5 + this.kit.random() * 0.7
        this.panel(c, u, v + 0.375 / this.length, w, l, height, 0.68 + 0.36 * this.kit.random())
        if (this.width * w > 10 && this.length * l > 24 && this.kit.random() < 0.34) {
          if (this.kit.random() > 0.42) {
            this.patch(steel, u + 0.12 * w, v + 0.12 * l, 0.28 * w, 0.29 * l, height + 0.14)
            for (let t = 0; t < 5; t++)
              this.patch(dark, u + 0.14 * w, v + (0.14 + t * 0.055) * l, 0.24 * w, 0.031 * l, height + 0.23)
          } else {
            this.patch(flank, u + 0.22 * w, v + 0.18 * l, 0.32 * w, 0.25 * l, height + 0.13)
            this.patch(c, u + 0.26 * w, v + 0.2 * l, 0.24 * w, 0.2 * l, height + 0.23)
          }
        }
        v = next
      }
    }
  }
  lights(u: number, v = 0, l = 1, c = ion, spacing = 6.2) {
    const count = Math.floor((l * this.length) / spacing)
    if (count < 1 || !this.kit.close) return
    const w = Math.min(0.32, 5.8 / this.width)
    this.patch(steel, u - w * 0.58, v, w * 1.16, l, 1.52)
    this.patch(voidBlack, u - w * 0.43, v, w * 0.86, l, 1.66)
    for (let i = 0; i < count; i++) {
      if (this.kit.random() > 0.82) continue
      this.patch(
        this.kit.random() < 0.09 ? amber : c,
        u - w * 0.14,
        v + ((i + 0.17) * l) / count,
        w * 0.28,
        (0.47 * l) / count,
        1.9,
        1.3,
      )
    }
  }
}

/** Bakes each hull to a single, indexed draw. Hard edges share no normals. */
export class Forge {
  private positions: number[] = []
  private colors: number[] = []
  private normals: number[] = []
  private glow: number[] = []
  private index: number[] = []
  drives: Drive[] = []
  private state = 923
  constructor(public lod: number) {}
  get close() {
    return this.lod === 0
  }
  get far() {
    return this.lod === 2
  }
  random() {
    this.state = (1664525 * this.state + 1013904223) >>> 0
    return this.state / 4294967296
  }
  pair(build: () => void) {
    const start = this.glow.length,
      from = this.index.length,
      d = this.drives.length
    build()
    const n = this.glow.length,
      end = this.index.length,
      last = this.drives.length
    for (let i = start; i < n; i++) {
      const j = i * 3
      this.positions.push(-this.positions[j], this.positions[j + 1], this.positions[j + 2])
      this.normals.push(-this.normals[j], this.normals[j + 1], this.normals[j + 2])
      this.colors.push(this.colors[j], this.colors[j + 1], this.colors[j + 2])
      this.glow.push(this.glow[i])
    }
    for (let i = from; i < end; i += 3)
      this.index.push(this.index[i] + n - start, this.index[i + 2] + n - start, this.index[i + 1] + n - start)
    for (let i = d; i < last; i++) {
      const [x, y, z, r] = this.drives[i]
      this.drives.push([-x, y, z, r])
    }
  }
  face(points: Point[], c: number, emission = 0, tint = 1) {
    const n = normal(points[0], points[1], points[2])
    const col = pigment(c),
      off = this.glow.length
    for (const p of points) {
      this.positions.push(p[0], p[1], p[2])
      this.colors.push(col.r * tint, col.g * tint, col.b * tint)
      this.normals.push(n.x, n.y, n.z)
      this.glow.push(emission)
    }
    for (let i = 1; i < points.length - 1; i++) this.index.push(off, off + i, off + i + 1)
  }
  quad(q: Quad, c: number, emission = 0, tint = 1) {
    this.face(q, c, emission, tint)
  }
  connect(a: Point[], b: Point[], c: number, emission = 0, tint = 1) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      this.quad([a[i], a[j], b[j], b[i]], c, emission, tint)
    }
  }
  // Weld adjacent rings so that the shell shares smooth vertex normals across
  // its longitudinal seams. The end caps retain hard normals.
  shell(rows: Station[], c: number, emit = 0) {
    const count = this.close ? 24 : 8
    const rings: Point[][] = []
    const slices = this.close ? 3 : 1
    for (let i = 0; i < rows.length - 1; i++) {
      const from = rows[i],
        to = rows[i + 1]
      for (let s = 0; s < slices; s++) {
        const t = s / slices
        // Catmull-Rom tangents limited to avoid folds at tightly spaced stations.
        const cubic = (j: 1 | 2 | 3 | 4) => {
          const p = rows[Math.max(0, i - 1)][j],
            q = rows[Math.min(rows.length - 1, i + 2)][j]
          const a = from[j],
            b = to[j]
          const slope = (left: number, right: number) =>
            left * right <= 0 ? 0 : (2 * left * right) / (left + right)
          return (
            a +
            (b - a) * t * t * (3 - 2 * t) +
            t * (1 - t) * ((1 - t) * slope(a - p, b - a) - t * slope(b - a, q - b))
          )
        }
        const x = cubic(1),
          y = cubic(2),
          w = cubic(3),
          h = cubic(4),
          z = from[0] + t * (to[0] - from[0])
        rings.push(this.ring(x, y, z, 1, count).map(([a, b]): Point => [x + (a - x) * w, y + (b - y) * h, z]))
      }
    }
    const [z, x, y, w, h] = rows[rows.length - 1]
    rings.push(this.ring(x, y, z, 1, count).map(([a, b]): Point => [x + (a - x) * w, y + (b - y) * h, z]))
    this.face([...rings[0]].reverse(), c, emit)
    this.face(rings[rings.length - 1], c, emit)
    const start = this.glow.length,
      col = pigment(c)
    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i],
        prev = rings[Math.max(0, i - 1)],
        next = rings[Math.min(rings.length - 1, i + 1)]
      for (let j = 0; j < count; j++) {
        const a = ring[(j + count - 1) % count],
          b = ring[(j + 1) % count],
          p = prev[j],
          q = next[j]
        const n = normal([0, 0, 0], [b[0] - a[0], b[1] - a[1], 0], [q[0] - p[0], q[1] - p[1], q[2] - p[2]])
        this.positions.push(...ring[j])
        this.normals.push(n.x, n.y, n.z)
        this.colors.push(col.r, col.g, col.b)
        this.glow.push(emit)
        if (i === 0) continue
        const left = start + (i - 1) * count + j,
          right = start + (i - 1) * count + ((j + 1) % count)
        this.index.push(left, right, right + count, left, right + count, left + count)
      }
    }
  }
  /** Eight planes per segment. 0 starboard, 2 dorsal, 4 port, 6 keel. */
  body(rows: Station[], c: number, bevel = 0.3, plating = false, emit = 0): Skin[][] {
    const rings = rows.map(([z, x, y, w, h, slope = 0]) => {
      const bw = 1 - bevel,
        bh = 1 - Math.min(0.74, bevel * 1.2)
      const section = this.far
        ? [
            [1, -1],
            [1, 1],
            [-1, 1],
            [-1, -1],
          ]
        : [
            [1, -bh],
            [1, bh],
            [bw, 1],
            [-bw, 1],
            [-1, bh],
            [-1, -bh],
            [-bw, -1],
            [bw, -1],
          ]
      return section.map(([i, j]): Point => [x + i * w, y + j * h + i * w * slope, z])
    })
    this.face([...rings[0]].reverse(), c, emit, 0.8)
    this.face(rings[rings.length - 1], c, emit, 0.74)
    const spans: Skin[][] = []
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1],
        b = rings[k],
        seg: Skin[] = []
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length,
          q: Quad = [a[i], a[j], b[j], b[i]]
        const shade = i > 4 ? 0.72 : 1
        const skin = new Skin(this, q)
        this.quad(q, c, emit, plating && this.close ? 0.34 : shade)
        if (plating) skin.plate(c)
        seg.push(skin)
      }
      spans.push(seg)
    }
    return spans
  }
  block(x: number, y: number, z: number, w: number, h: number, l: number, c: number, emission = 0) {
    const points = (s: number): Point[] => [
      [x + w / 2, y - h / 2, s],
      [x + w / 2, y + h / 2, s],
      [x - w / 2, y + h / 2, s],
      [x - w / 2, y - h / 2, s],
    ]
    const a = points(z - l / 2),
      b = points(z + l / 2)
    this.face([...a].reverse(), c, emission)
    this.connect(a, b, c, emission)
    this.face(b, c, emission)
  }
  ring(x: number, y: number, z: number, r: number, n: number): Point[] {
    return Array.from({ length: n }, (_, i) => {
      const t = ((i + 0.5) * Math.PI * 2) / n
      return [x + r * Math.cos(t), y + r * Math.sin(t), z]
    })
  }
  finish() {
    // Keep cladding on sharp prow edges within the same reference envelope
    // at all levels of detail. Drive anchors never shift with panel relief.
    for (let i = 2; i < this.positions.length; i += 3)
      this.positions[i] = Math.max(-500, Math.min(500, this.positions[i]))
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    g.setAttribute(
      'emissive',
      new Float32BufferAttribute(
        this.colors.map((x, i) => x * this.glow[Math.floor(i / 3)]),
        3,
      ),
    )
    g.setIndex(this.index)
    g.scale(0.001, 0.001, 0.001)
    g.userData.engines = this.drives.map((drive) => drive.map((v) => v * 0.001))
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
}
