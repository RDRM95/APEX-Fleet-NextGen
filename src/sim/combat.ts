import type { Ship, EventType, SimEvent, Timeline, Vec } from '../types'
import { DT } from './flight'
import type { Unit } from './deploy'
import type { Random } from './spatial'

type Shot = {
  source: Unit
  target: Unit
  type: 'beam' | 'bolt' | 'rail' | 'missile'
  damage: number
  aim: Vec
  hit: boolean
  hades: boolean
}
type ShotType = Shot['type']
const delay = { bolt: 5, beam: 2, rail: 5, missile: 9 }
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

export function facingTarget(u: Ship, b: Ship, d: number) {
  const facing =
    (-Math.cos(u.pitch) * (Math.sin(u.yaw) * (b.x - u.x) + Math.cos(u.yaw) * (b.z - u.z)) +
      Math.sin(u.pitch) * (b.y - u.y)) /
    (d || 0.0001)
  const arc = u.kind === 'agincourt' ? 0.997 : u.wing === 0 ? 0.94 : u.wing === 4 ? 0.52 : 0.32
  return facing >= arc
}

/** A timing wheel lets a round outlive the ship that fired it. Every shooter
 * gets its turn before impacts resolve. No rendering budget affects the queue. */
export class Combat {
  private readonly queue: Shot[][] = Array.from({ length: 16 }, () => [])
  readonly events: SimEvent[] = []
  private disruptionUntil = 0
  shots = 0
  hits = 0
  intercepted = 0
  penetrations = 0
  constructor(
    private readonly ships: Unit[],
    private readonly rng: Random,
    private readonly timeline: Timeline,
  ) {}

  private emit(type: EventType, source: Unit, target: Unit, origin: Vec, end: Vec, size: number) {
    this.events.push({
      type,
      from: source.id,
      to: target.id,
      side: source.side,
      size,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      end: { x: end.x, y: end.y, z: end.z },
    })
  }

  prepare(u: Unit, tick: number) {
    const spec = u.spec
    const disrupted = u.side && this.disruptionUntil > tick
    const cooling = u.kind === 'geth' ? 0.154 : u.wing === 4 ? 0.18 : 0.127
    u.heat = Math.max(0, u.heat - DT * cooling * (u.power === 'barrier' ? 0.78 : 1))
    u.cooldown = Math.max(
      0,
      u.cooldown -
        DT * (disrupted ? 0.76 : 1) * (u.power === 'attack' ? 1.32 : u.power === 'drive' ? 0.83 : 1),
    )
    u.secondary = Math.max(0, u.secondary - DT)
    const capital = u.side && u.wing === 0
    if (u.barrier < spec.barrier && (capital || tick - u.lastHit > 40)) {
      const rate = capital ? 0.035 : u.kind === 'asari' ? 0.042 : 0.018
      const energy = u.power === 'barrier' ? 2.7 : u.power === 'attack' ? 0.43 : 1
      u.barrier = Math.min(spec.barrier, u.barrier + DT * rate * spec.barrier * energy * u.projector)
    }
    if (u.jamUntil && tick >= u.jamUntil) u.jamUntil = 0
  }

  fire(u: Unit, tick: number, trigger?: boolean) {
    if (u.launchAt === tick && u.parent >= 0)
      this.emit('launch', u, this.ships[u.parent], u, u, u.spec.length)
    if (
      trigger === false ||
      (trigger === undefined &&
        (u.holdFire ||
          u.recalling ||
          u.order === 'withdraw' ||
          (u.kind === 'fighter' && u.ammo === 0 && this.ships[u.parent]?.alive))) ||
      u.launchAt > tick ||
      u.heat > 0.91 ||
      u.jamUntil > tick
    )
      return
    const b = this.ships[u.target]
    if (!b?.alive || b.side === u.side) return
    const closeAction = b.wing === 4 && u.wing !== 4 && u.pointDefence <= tick
    if (!closeAction && u.cooldown > 1e-6 && u.kind !== 'valkyrie') return
    const dx = b.x - u.x,
      dy = b.y - u.y,
      dz = b.z - u.z
    const d2 = dx * dx + dy * dy + dz * dz
    if (d2 > u.spec.range * u.spec.range) return
    const d = Math.sqrt(d2) || 0.0001
    if (closeAction && d < 4.8) {
      u.pointDefence = tick + (u.wing === 0 || u.kind === 'carrier' ? 24 : 39)
      this.launch(u, b, tick, 'beam', 67, d)
      u.heat = Math.min(1, u.heat + 0.07)
    }
    if (!facingTarget(u, b, d)) return
    if (u.kind === 'valkyrie' && !u.secondary && d <= 17) {
      this.launch(u, b, tick, 'beam', 455, d)
      u.secondary = 5 / 3
      u.heat = Math.min(1, u.heat + 0.105)
    }
    if (u.cooldown > 1e-6) return
    const missile = u.kind === 'fighter' && b.wing !== 4 && u.ammo > 0
    const type = missile
      ? 'missile'
      : u.kind === 'agincourt'
        ? 'rail'
        : u.side || u.kind === 'phantom' || u.kind === 'asari'
          ? 'beam'
          : 'bolt'
    this.launch(u, b, tick, type, missile ? 255 : u.spec.damage, d)
    u.cooldown = u.spec.cooldown
    const load = type === 'rail' ? 0.84 : u.wing === 4 ? 0.19 : u.wing === 0 ? 0.33 : 0.255
    u.heat = Math.min(1, u.heat + load * (u.power === 'attack' ? 1.16 : 1))
  }

  private launch(u: Unit, b: Unit, tick: number, type: ShotType, damage: number, d: number) {
    const travel = delay[type] * DT
    const aim = {
      x: b.x + b.vx * travel,
      y: b.y + b.vy * travel,
      z: b.z + b.vz * travel,
    }
    const dx = (aim.x - u.x) / d,
      dy = (aim.y - u.y) / d,
      dz = (aim.z - u.z) / d
    const muzzle = { x: u.x + dx * u.radius, y: u.y + dy * u.radius, z: u.z + dz * u.radius }
    const load =
      (b.kind === 'phantom' && b.heat < 0.6 ? 0.22 : 0) +
      (b.wing === 4 && u.wing === 0 ? 0.43 : b.wing === 4 ? 0.11 : 0)
    const precision =
      (u.kind === 'asari' && tick - u.trackSince > 16 ? 0.1 : 0) +
      (u.kind === 'phantom' && tick - u.trackSince < 45 ? 0.09 : 0)
    const hit =
      this.rng.next() <=
      clamp(0.995 - (0.12 * d) / u.spec.range - load + precision - 0.05 * u.heat, 0.3, 0.995)
    if (!hit) {
      const miss = b.radius + 0.38
      aim.x += miss * (this.rng.next() < 0.5 ? 1 : -1)
      aim.y += miss * 0.7
    }
    const hades = u.kind === 'dreadnought' && u.ammo > 0
    if (type === 'missile' || hades) u.ammo--
    const power =
      damage *
      (u.power === 'attack' ? 1.12 : u.power === 'barrier' ? 0.89 : 1) *
      (0.92 + 0.16 * this.rng.next())
    const incoming = this.queue[(tick + delay[type]) & 15]
    incoming.push({ source: u, target: b, type, damage: power, aim, hit, hades })
    this.shots++
    let end = aim
    if (type === 'rail' && hit) {
      // Search only on the rare long-rail discharge. Sorting by projected
      // distance prevents roster order from choosing who absorbs the shot.
      const behind: { b: Unit; t: number }[] = []
      for (const v of this.ships) {
        if (!v.alive || v === b || v.side === u.side) continue
        const x = v.x - u.x,
          y = v.y - u.y,
          z = v.z - u.z
        const t = dx * x + dy * y + dz * z
        if (t <= d || t > u.spec.range) continue
        const radius = v.radius + 0.8
        if ((x - t * dx) ** 2 + (y - t * dy) ** 2 + (z - t * dz) ** 2 < radius * radius)
          behind.push({ b: v, t })
      }
      behind.sort((a, b) => a.t - b.t)
      for (let i = 0; i < Math.min(4, behind.length); i++) {
        const v = behind[i].b
        incoming.push({
          source: u,
          target: v,
          type,
          damage: power * 0.7 ** (i + 1),
          aim: v,
          hit: true,
          hades: false,
        })
      }
      end = { x: u.x + dx * u.spec.range, y: u.y + dy * u.spec.range, z: u.z + dz * u.spec.range }
    }
    this.emit(type, u, b, muzzle, end, u.spec.length)
  }

  resolve(tick: number, alive: [number, number]) {
    const batch = this.queue[tick & 15]
    for (const shot of batch) {
      const { source: u, target: b, type, damage, aim, hit, hades } = shot
      if (!hit || !b.alive) continue
      if (type === 'bolt') {
        const tolerance = b.radius + 0.082
        if ((aim.x - b.x) ** 2 + (aim.y - b.y) ** 2 + (aim.z - b.z) ** 2 > tolerance * tolerance) continue
      }
      if (type === 'missile' && b.wing !== 4 && b.pointDefence <= tick && b.heat < 0.8) {
        b.pointDefence = tick + (b.wing === 0 || b.kind === 'carrier' ? 8 : 19)
        b.heat = Math.min(1, b.heat + 0.075)
        if (this.rng.next() < 0.64) {
          this.intercepted++
          this.emit('impact', u, b, b, aim, 0.08)
          continue
        }
      }
      this.hits++
      const coupling =
        type === 'missile' ? 0.25 : type === 'beam' ? (u.kind === 'collector' ? 0 : u.side ? 0.4 : 0.45) : 1
      const absorbed = Math.min(b.barrier, damage * coupling)
      b.barrier -= absorbed
      b.lastHit = tick
      if (absorbed > 0) this.emit('shield', u, b, b, b, b.spec.length)
      let residual = damage - absorbed
      if (residual <= 0) continue
      const plated = Math.min(residual * 0.86, b.armor * (hades ? 0.18 : 0.39))
      b.armor = Math.max(0, b.armor - plated * 0.32)
      residual -= plated
      if (hades && residual > 0) {
        residual += damage * 0.54
        this.penetrations++
      }
      b.hull = Math.max(0, b.hull - residual)
      this.emit('impact', u, b, b, b, b.spec.length)
      if (b.hull === 0) {
        b.alive = false
        alive[b.side]--
        u.kills++
        this.emit('death', u, b, b, b, b.spec.length)
        if (b.side && b.wing === 0 && this.timeline === 'apex') this.disruptionUntil = tick + 120
      } else if (b.hull < b.spec.hull * 0.65 && residual > b.spec.hull * 0.08) {
        const critical = this.rng.next()
        if (critical < 0.17) b.engine = 0.64
        else if (critical < 0.34) b.projector = 0.48
        else if (critical < 0.49) b.jamUntil = tick + 18
      }
    }
    batch.length = 0
  }
}
