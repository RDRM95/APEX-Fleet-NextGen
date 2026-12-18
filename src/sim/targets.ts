import type { Side } from '../types'
import type { Unit } from './deploy'
import { Grid, type Random } from './spatial'

/** Bounded work on dense fronts. Each ship considers its current track, a
 * local scan, a scan ahead and a seeded sample from the entire opposing side.
 * The latter keeps a distant survivor discoverable even during a withdrawal. */
export class Tracks {
  private readonly radar: [Grid, Grid]
  readonly live: [number[], number[]] = [[], []]
  private readonly reservations: Int32Array
  constructor(
    private readonly ships: Unit[],
    private readonly rng: Random,
  ) {
    this.radar = [new Grid(ships.length, 6), new Grid(ships.length, 6)]
    this.reservations = new Int32Array(ships.length)
  }
  rebuild() {
    this.radar[0].clear()
    this.radar[1].clear()
    this.live[0].length = this.live[1].length = 0
    this.reservations.fill(0)
    for (const u of this.ships) {
      if (!u.alive) continue
      this.live[u.side].push(u.id)
      this.radar[u.side].add(u.id, u.x, u.y, u.z)
      if (u.target >= 0) this.reservations[u.target]++
    }
  }
  lock(u: Unit, tick: number, manualTarget?: number) {
    const old = u.target
    const foe = (1 - u.side) as Side
    const fixed = this.ships[manualTarget ?? u.focus]
    const manual = manualTarget !== undefined
    let best = -1
    if (fixed?.alive && fixed.side === foe) {
      best = fixed.id
    } else {
      if (!manual && this.ships[old]?.alive && tick < u.nextTrack) return
      if (!manual && u.focus >= 0) {
        u.focus = -1
        if (u.order === 'focus') u.order = 'engage'
      }
      const ids = this.live[foe]
      const cp = Math.cos(u.pitch),
        fx = -Math.sin(u.yaw) * cp,
        fy = Math.sin(u.pitch),
        fz = -Math.cos(u.yaw) * cp
      const grid = this.radar[foe]
      let score = Infinity
      const weight =
        u.wing === 0
          ? [0.58, 1, 1.4, 0.83, 3.6]
          : u.wing === 4
            ? [1.5, 1.2, 1.1, 1, 0.69]
            : u.wing === 2 || u.kind === 'carrier'
              ? [1.4, 1, 1, 1, 0.79]
              : [0.89, 0.87, 1.03, 1.05, 2]
      const candidate = (id: number) => {
        const b = this.ships[id]
        if (!b?.alive || b.side !== foe) return
        const x = b.x - u.x,
          y = b.y - u.y,
          z = b.z - u.z
        const d2 = x * x + y * y + z * z,
          d = Math.sqrt(d2)
        const facing = (x * fx + y * fy + z * fz) / (d || 0.0001)
        if (manual && (facing < 0.82 || d > u.spec.range)) return
        const ranged = Math.max(0, d - u.spec.range)
        const targetLoad = this.reservations[id] / (1 + b.spec.length * 3)
        const turn = (1 - facing) * (manual ? 200 : 3.2 / u.turn)
        const value =
          (d + 2 + turn + ranged * 2.8) *
          weight[b.wing] *
          (1 + 0.18 * Math.min(7, targetLoad)) *
          (id === old && !manual ? 0.64 : 1) *
          (0.81 + (0.19 * b.hull) / b.spec.hull)
        if (value < score) {
          score = value
          best = id
        }
      }
      if (ids.length <= 48 || manual) {
        for (let i = 0; i < ids.length; i++) candidate(ids[i])
      } else {
        if (old >= 0) candidate(old)
        const w = grid.width
        for (let pass = 0; pass < 2; pass++) {
          const reach = pass ? Math.min(16, u.spec.range * 0.8) : 0
          const a = Math.round((u.x + fx * reach) / w),
            b = Math.round((u.y + fy * reach) / w),
            c = Math.round((u.z + fz * reach) / w)
          for (let x = a - 1; x <= a; x++)
            for (let y = b - 1; y <= b; y++)
              for (let z = c - 1; z <= c; z++) {
                const key = grid.key(x, y, z)
                let depth = 0
                for (let id = grid.first(key); id >= 0 && depth < 5; id = grid.next[id]) {
                  if (grid.cell[id] !== key) continue
                  depth++
                  candidate(id)
                }
              }
        }
        for (let i = 0; i < 18; i++) candidate(ids[Math.floor(this.rng.next() * ids.length)])
      }
      // Stagger the next scan. Geth distributed control shortens the lock cycle.
      u.nextTrack = tick + (u.kind === 'geth' ? 8 : 15) + ((u.id + tick) % 13)
    }
    if (best !== old) {
      if (old >= 0) this.reservations[old]--
      if (best >= 0) this.reservations[best]++
      u.target = best
      u.trackSince = tick
    }
  }
}
