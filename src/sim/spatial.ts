/** Intrusive hashed 3D grid. The id of each body is its array index. Buckets
 * can collide, so every caller still tests the exact squared distance. */
export class Grid {
  readonly next: Int32Array
  private readonly head: Int32Array
  private readonly mask: number
  constructor(capacity: number, readonly width: number) {
    this.next = new Int32Array(capacity)
    this.head = new Int32Array(1 << Math.ceil(Math.log2(Math.max(128, 4 * capacity))))
    this.mask = this.head.length - 1
    this.clear()
  }
  clear() { this.head.fill(-1) }
  private index(i: number, j: number, k: number) {
    return (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & this.mask
  }
  add(id: number, x: number, y: number, z: number) {
    const w = this.width
    const c = this.index(Math.floor(x / w), Math.floor(y / w), Math.floor(z / w))
    this.next[id] = this.head[c]
    this.head[c] = id
  }
  first(i: number, j: number, k: number) {
    return this.head[this.index(i,j,k)]
  }
}

/** Separate streams for deployment and combat. No Math.random or wall time
 * enters a step, including when a user changes rendering quality or cameras. */
export class Random {
  constructor(public state: number) {}
  next() {
    let v = this.state = (this.state + 0x6d2b79f5) | 0
    v = Math.imul(v ^ (v >>> 15), v | 1)
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61)
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}
