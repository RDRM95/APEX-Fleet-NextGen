/** Intrusive hashed 3D grid. The id of each body is its array index. Buckets
 * can collide, so every caller still tests the exact squared distance. */
export class Grid {
  readonly next: Int32Array
  readonly cell: Int32Array
  private readonly head: Int32Array
  private readonly mask: number
  constructor(
    capacity: number,
    readonly width: number,
  ) {
    this.next = new Int32Array(capacity)
    this.cell = new Int32Array(capacity)
    this.head = new Int32Array(1 << Math.ceil(Math.log2(Math.max(128, 4 * capacity))))
    this.mask = this.head.length - 1
    this.clear()
  }
  clear() {
    this.head.fill(-1)
  }
  key(i: number, j: number, k: number) {
    return (i & 1023) | ((j & 1023) << 10) | ((k & 1023) << 20)
  }
  private index(key: number) {
    const h = Math.imul(key ^ (key >>> 16), 0x85ebca6b)
    return (h ^ (h >>> 13)) & this.mask
  }
  add(id: number, x: number, y: number, z: number) {
    const w = this.width
    const key = this.key(Math.floor(x / w), Math.floor(y / w), Math.floor(z / w))
    this.cell[id] = key
    const c = this.index(key)
    this.next[id] = this.head[c]
    this.head[c] = id
  }
  first(key: number) {
    return this.head[this.index(key)]
  }
}

/** Separate streams for deployment and combat. No Math.random or wall time
 * enters a step, including when a user changes rendering quality or cameras. */
export class Random {
  constructor(public state: number) {}
  next() {
    let v = (this.state = (this.state + 0x6d2b79f5) | 0)
    v = Math.imul(v ^ (v >>> 15), v | 1)
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61)
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}
