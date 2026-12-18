import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Vector3,
  Color,
  Euler,
  Quaternion,
  Mesh,
  ShaderMaterial,
} from 'three'

export type Point = [number, number, number]
export const steel = 0x3b475a,
  dark = 0x151b25,
  joint = 0x101624,
  ceramic = 0x4d586a,
  edge = 0x9dabc0
export const ice = 0x9edfff,
  diode = 0x30bfff,
  gold = 0xff993d,
  lamp = 0xffdfac,
  red = 0xff4433
const v = (p: Point) => new Vector3(...p)
const place = (p: Point, q: Quaternion) => new Matrix4().makeRotationFromQuaternion(q).setPosition(...p)
const eye = new Vector3(0, 1, 0)
const tmp = new Vector3(),
  normal = new Vector3(),
  delta = new Vector3(),
  pigment = new Color()
type Section = [height: number, width: number, depth: number, offset?: number]

// All the plates, upholstery, electronics and mouldings of one moving part are
// packed together here. Each vertex carries the strength of its internal lamp.
export class Shell {
  private position: number[] = []
  private normals: number[] = []
  private color: number[] = []
  private indices: number[] = []
  private transform = new Matrix4()
  private withMatrix(m: Matrix4, build: () => void) {
    const old = this.transform
    this.transform = old.clone().multiply(m)
    build()
    this.transform = old
  }
  at(p: Point, r: Point, build: () => void) {
    this.withMatrix(place(p, new Quaternion().setFromEuler(new Euler(...r, 'YXZ'))), build)
  }
  get frame() {
    return this.transform.clone()
  }
  private face(pts: Vector3[], paint: number, flux: number) {
    const start = this.position.length / 3
    normal
      .subVectors(pts[1], pts[0])
      .cross(delta.subVectors(pts[2], pts[0]))
      .transformDirection(this.transform)
    pigment.setHex(paint)
    for (const p of pts) {
      tmp.copy(p).applyMatrix4(this.transform)
      this.position.push(tmp.x, tmp.y, tmp.z)
      this.normals.push(normal.x, normal.y, normal.z)
      this.color.push(pigment.r, pigment.g, pigment.b, flux)
    }
    for (let i = 2; i < pts.length; i++) this.indices.push(start, start + i - 1, start + i)
  }
  private join(a: Vector3[], b: Vector3[], paint: number, flux: number) {
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      this.face([a[j], a[i], b[i], b[j]], paint, flux)
    }
  }
  // Clipped corners and a bevel at each end produce separate catches of light.
  plate(x: number, y: number, z: number, w: number, h: number, d: number, paint: number, cut = 0, flux = 0) {
    const corner = Math.min(cut, w * 0.45, h * 0.45)
    const bevel = Math.min(d * 0.27, corner * 0.32, 0.012)
    const ring = (dz: number, shrink: number) => {
      const l = x - w / 2 + shrink,
        r = x + w / 2 - shrink,
        b = y - h / 2 + shrink,
        t = y + h / 2 - shrink
      const c = corner - shrink * 0.6
      const outline =
        c <= 0
          ? [
              [l, b],
              [r, b],
              [r, t],
              [l, t],
            ]
          : [
              [l + c, b],
              [r - c, b],
              [r, b + c],
              [r, t - c],
              [r - c, t],
              [l + c, t],
              [l, t - c],
              [l, b + c],
            ]
      return outline.map(([a, b]) => new Vector3(a, b, z + dz))
    }
    const front = ring(d / 2, bevel),
      back = ring(-d / 2, bevel)
    if (bevel > 0) {
      const ridge = ring(d / 2 - bevel, 0),
        rim = ring(-d / 2 + bevel, 0)
      this.join(ridge, front, paint, flux)
      this.join(rim, ridge, paint, flux)
      this.join(back, rim, paint, flux)
    } else this.join(back, front, paint, flux)
    this.face(front, paint, flux)
    this.face(back.reverse(), paint, flux)
  }
  profile([x, y, z]: Point, sections: Section[], paint: number, sides = 16, flux = 0) {
    let prev: Vector3[] | null = null
    for (const [dy, rx, rz, shift = 0] of sections) {
      const next = Array.from({ length: sides }, (_, i) => {
        const a = (2 * Math.PI * i) / sides
        return new Vector3(x + Math.sin(a) * rx, y + dy, z + Math.cos(a) * rz + shift)
      })
      if (prev) this.join(prev, next, paint, flux)
      else this.face(next.slice().reverse(), paint, flux)
      prev = next
    }
    if (prev) this.face(prev, paint, flux)
  }
  tube(a: Point, b: Point, radius: number, paint: number, sides = 10, flux = 0, endRadius = radius) {
    const diff = v(b).sub(v(a))
    const len = diff.length()
    this.withMatrix(place(a, new Quaternion().setFromUnitVectors(eye, diff.normalize())), () => {
      this.profile(
        [0, 0, 0],
        [
          [0, radius, radius],
          [len, endRadius, endRadius],
        ],
        paint,
        sides,
        flux,
      )
    })
  }
  mesh(material: ShaderMaterial) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    geometry.setAttribute('finish', new Float32BufferAttribute(this.color, 4))
    geometry.setIndex(this.indices)
    return new Mesh(geometry, material)
  }
}

// Directional fill from the canopy and local pools of light from the consoles,
// recessed strip lights and deck. All positions are metres in the room frame.
export function cabinMaterial() {
  return new ShaderMaterial({
    uniforms: { alert: { value: 0 }, strike: { value: 0 } },
    vertexShader: `
      attribute vec4 finish;
      varying vec4 dye;
      varying vec3 p, n;
      void main() {
        dye = finish;
        p = (modelMatrix * vec4(position, 1.)).xyz;
        n = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      uniform float alert, strike;
      varying vec4 dye;
      varying vec3 p,n;
      vec3 surface, N, V;
      vec3 illuminate(vec3 offset, vec3 light, float attenuation) {
        vec3 L = normalize(offset);
        float nl = max(0., dot(N,L));
        float h = max(0., dot(N, normalize(V+L)));
        float sheen = pow(h, 44.) * 0.23 + pow(h, 9.) * .018;
        return light * (nl * surface + sheen * smoothstep(0., .12, nl)) / (1. + attenuation*dot(offset,offset));
      }
      void main() {
        N = normalize(n);
        V = normalize(cameraPosition-p);
        surface = dye.rgb;
        vec3 q = vec3(abs(p.x),p.y,p.z);
        vec3 blue = vec3(.07, .68, 1.);
        vec3 white = vec3(.53, .73, 1.);
        vec3 flame = vec3(1., .36, .07);
        vec3 rgb = surface * (.08 + .06*N.y) * white;
        rgb += illuminate(vec3(-.6,.45,-1.), white*(.34+strike), 0.);
        // Opposing light banks, mirrored around the centre aisle.
        N.x *= sign(p.x);
        V.x *= sign(p.x);
        rgb += illuminate(vec3(2.,1.9,q.z+.8)-q, mix(white,flame,alert)*.65, .37);
        rgb += illuminate(vec3(.2,-.52,-1.62)-q, 1.9*blue, 4.);
        rgb += illuminate(vec3(2.13,-.46,-4.35)-q, 2.3*blue, .9);
        rgb += illuminate(vec3(4.7,.6,-2.5)-q, 1.8*flame, .48);
        rgb += illuminate(vec3(1.,-.52,-1.26)-q, .7*blue, 3.);
        rgb += illuminate(vec3(2.,-.2,1.)-q, vec3(.24,.34,.46), .14);
        float rim = pow(1. - max(0., dot(N,V)), 4.);
        rgb += white * rim * .041;
        rgb += dye.a * surface * mix(vec3(1.),vec3(1.35,.4,.2),alert*.72);
        gl_FragColor = vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

/** Local scatter around light strips, batched independently of the opaque shell. */
export class Haze {
  private positions: number[] = []
  private ink: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  add(b: Shell, [x, y, z]: Point, w: number, h: number, color: number, alpha: number) {
    const matrix = b.frame
    const start = this.positions.length / 3
    pigment.setHex(color)
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      tmp.set(x + (i * w) / 2, y + (j * h) / 2, z).applyMatrix4(matrix)
      this.positions.push(tmp.x, tmp.y, tmp.z)
      this.uv.push(i, j)
      this.ink.push(pigment.r, pigment.g, pigment.b, alpha)
    }
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  mesh() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.setAttribute('ink', new Float32BufferAttribute(this.ink, 4))
    g.setIndex(this.indices)
    return new Mesh(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: `
        attribute vec4 ink;
        varying vec4 tint;
        varying vec2 coord;
        void main(){
          coord=uv;
          tint=ink;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
        fragmentShader: `
        varying vec4 tint;
        varying vec2 coord;
        void main(){
          float x=max(0.,abs(coord.x)-.58)*2.4;
          float a=pow(max(0.,1.-length(vec2(x,coord.y))),3.);
          gl_FragColor=vec4(tint.rgb,tint.a*a);
          #include <colorspace_fragment>
        }
      `,
      }),
    )
  }
}
