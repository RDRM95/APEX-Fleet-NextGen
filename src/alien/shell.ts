/**
 * Small indexed surface builder for layered hulls. Author in thousandths of
 * a hull length. Sections move from stern to bow. Positive y faces the deck.
 */
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

export type Point = [x: number, y: number, z: number]
export type Section = [x: number, y: number, z: number, width: number, height: number]
export const TAU = 2 * Math.PI
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
const paints = new Map<number, Color>()

/** Continuous along the section stack. Parameter is the fractional row index. */
export function station(rows: Section[], t: number): Section {
  const k = Math.max(0, Math.min(rows.length - 2, Math.floor(t)))
  const a = rows[k],
    b = rows[k + 1],
    v = t - k
  return [mix(a[0], b[0], v), mix(a[1], b[1], v), mix(a[2], b[2], v), mix(a[3], b[3], v), mix(a[4], b[4], v)]
}

export function around([x, y, z, w, h]: Section, a: number, expand = 0): Point {
  return [x + (w + expand) * Math.cos(a), y + (h + expand) * Math.sin(a), z]
}

export class Shell {
  private pos: number[] = []
  private idx: number[] = []
  private colors: number[] = []
  private light: number[] = []

  /** A grid with angular edges joined for closed circumferences. */
  patch(
    w: number,
    h: number,
    paint: number,
    light: number,
    point: (u: number, v: number) => Point,
    close = false,
    shade?: (u: number, v: number) => number,
  ) {
    let color = paints.get(paint)
    if (!color) paints.set(paint, (color = new Color(paint)))
    const stride = close ? w : w + 1
    for (let j = 0; j <= h; j++) {
      const offset = this.pos.length / 3
      for (let i = 0; i < stride; i++) {
        const [x, y, z] = point(i / w, j / h)
        // Turn the loft to face the fleet convention, -Z.
        this.pos.push(-x / 1000, y / 1000, -z / 1000)
        const k = shade ? shade(i / w, j / h) : 1
        this.colors.push(color.r * k, color.g * k, color.b * k)
        this.light.push(color.r * light * k, color.g * light * k, color.b * light * k)
        if (j && i < w) {
          const a = offset + i,
            b = offset + ((i + 1) % stride)
          this.idx.push(a - stride, b - stride, a, b - stride, b, a)
        }
      }
    }
  }

  body(rows: Section[], edges: number, paint: number, light = 0, start = 0) {
    this.patch(
      edges,
      rows.length - 1,
      paint,
      light,
      (u, v) => around(rows[Math.round(v * (rows.length - 1))], u * TAU + start),
      true,
    )
  }

  lens(
    x: number,
    y: number,
    z: number,
    radius: number,
    profile: Array<[number, number, number, number?]>,
    edges: number,
  ) {
    for (let i = 1; i < profile.length; i++) {
      const [z0, r0] = profile[i - 1],
        [z1, r1, paint, light] = profile[i]
      this.body(
        [
          [x, y, z + z0 * radius, radius * r0, radius * r0],
          [x, y, z + z1 * radius, radius * r1, radius * r1],
        ],
        edges,
        paint,
        light,
      )
    }
  }

  finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.setAttribute('emissive', new Float32BufferAttribute(this.light, 3))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
}
