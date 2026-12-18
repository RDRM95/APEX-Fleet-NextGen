import type { Helm } from '../types'
import type { Unit } from './deploy'
import type { Grid } from './spatial'

export const DT = 1 / 20
const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x))
const dotLimit = Math.PI / 2 - 0.002

/** Soft avoidance, including opposing formations. Pairs are processed once
 * before positions advance. Larger hulls give less way to an approaching ship. */
export function avoid(ships: Unit[], grid: Grid) {
  grid.clear()
  const w = grid.width
  for (const u of ships) {
    if (!u.alive) continue
    u.ax = u.ay = u.az = 0
    const r = u.radius + 1.18
    const xi = Math.floor((u.x - r) / w),
      yi = Math.floor((u.y - r) / w),
      zi = Math.floor((u.z - r) / w)
    const xf = Math.floor((u.x + r) / w),
      yf = Math.floor((u.y + r) / w),
      zf = Math.floor((u.z + r) / w)
    for (let i = xi; i <= xf; i++)
      for (let j = yi; j <= yf; j++)
        for (let k = zi; k <= zf; k++) {
          const key = grid.key(i, j, k)
          for (let id = grid.first(key); id >= 0; id = grid.next[id]) {
            if (grid.cell[id] !== key) continue
            const b = ships[id],
              clearance = u.radius + b.radius + 0.095
            let x = u.x - b.x
            const y = u.y - b.y,
              z = u.z - b.z
            let d2 = x * x + y * y + z * z
            if (d2 >= clearance * clearance || b.id === u.parent) continue
            if (d2 === 0) {
              x = 0.0001
              d2 = 1e-8
            }
            const d = Math.sqrt(d2)
            const force = ((clearance - d) * 3) / (d * (u.radius + b.radius))
            const first = force * b.radius,
              second = force * u.radius
            u.ax += first * x
            u.ay += first * y
            u.az += first * z
            b.ax -= second * x
            b.ay -= second * y
            b.az -= second * z
          }
        }
    grid.add(u.id, u.x, u.y, u.z)
  }
}

function advance(u: Unit, dx: number, dy: number, dz: number, top: number) {
  dx += u.ax
  dy += u.ay
  dz += u.az
  const v2 = dx * dx + dy * dy + dz * dz
  if (v2 > top * top) {
    const scale = top / Math.sqrt(v2)
    dx *= scale
    dy *= scale
    dz *= scale
  }
  dx -= u.vx
  dy -= u.vy
  dz -= u.vz
  const a =
    u.spec.speed *
    (u.wing === 4 ? 1.85 : u.wing === 0 ? 0.5 : 0.88) *
    u.engine *
    DT *
    (u.power === 'drive' ? 1.6 : 1)
  const a2 = dx * dx + dy * dy + dz * dz
  const scale = a2 > a * a ? a / Math.sqrt(a2) : 1
  u.vx += dx * scale
  u.vy += dy * scale
  u.vz += dz * scale
  u.x += u.vx * DT
  u.y += u.vy * DT
  u.z += u.vz * DT
}

export function steer(u: Unit, ships: Unit[], tick: number, helm?: Helm) {
  const turn = u.turn * DT * (u.power === 'drive' ? 1.32 : 1) * u.engine
  const top = u.spec.speed * u.engine * (u.power === 'drive' ? 1.46 : u.power === 'attack' ? 0.86 : 1)
  if (helm) {
    u.yaw += clamp(helm.yaw, 1) * turn
    u.pitch = clamp(u.pitch + clamp(helm.pitch, 1) * turn, dotLimit)
    u.roll += clamp(helm.roll, 1) * turn * 1.5
    u.roll -= Math.round(u.roll / (2 * Math.PI)) * (2 * Math.PI)
    const cy = Math.cos(u.yaw),
      sy = Math.sin(u.yaw),
      cp = Math.cos(u.pitch),
      sp = Math.sin(u.pitch)
    const cr = Math.cos(u.roll),
      sr = Math.sin(u.roll)
    const right = helm.strafe * cr - helm.lift * sr,
      up = helm.strafe * sr + helm.lift * cr
    const ahead = helm.throttle * cp - up * sp
    advance(
      u,
      (cy * right - sy * ahead) * top,
      (up * cp + helm.throttle * sp) * top,
      (-sy * right - cy * ahead) * top,
      top,
    )
    return
  }
  const target = ships[u.target],
    base = ships[u.parent]
  let dx = 0,
    dy = 0,
    dz = 0,
    aiming = target?.alive
  let anchored = false
  const anchor = ships[u.anchor]
  const escort = ships[u.escort]
  if (u.order === 'escort' && !escort?.alive) {
    u.order = 'engage'
    u.anchor = -1
  }
  if (u.order === 'regroup' && !anchor?.alive && !u.point) {
    u.order = 'engage'
    u.anchor = -1
  }
  if (u.launchAt > tick && base?.alive) {
    dx = base.vx
    dy = base.vy
    dz = base.vz
    aiming = false
  } else if (u.point) {
    dx = u.point.x - u.x
    dy = u.point.y - u.y
    dz = u.point.z - u.z
    if (u.order === 'withdraw') aiming = false
    if (dx * dx + dy * dy + dz * dz < 0.01 && u.order === 'move') u.order = 'hold'
    anchored = true
  } else if (u.order === 'escort' || anchor?.alive) {
    const leader = u.order === 'escort' ? escort : anchor
    dx = leader.x + u.offset.x - u.x + leader.vx
    dy = leader.y + u.offset.y - u.y + leader.vy
    dz = leader.z + u.offset.z - u.z + leader.vz
    anchored = true
  } else if (aiming) {
    dx = target.x - u.x
    dy = target.y - u.y
    dz = target.z - u.z
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.00001
    const station =
      u.kind === 'carrier'
        ? 10.35
        : u.wing === 4
          ? 1.45
          : u.kind === 'agincourt'
            ? 18
            : u.side
              ? u.spec.range * 0.29
              : u.spec.range * 0.43
    const speed = clamp((d - station) * 0.7, top) / d
    dx *= speed
    dy *= speed
    dz *= speed
    // Fast craft make offset attack passes through every elevation. Capital
    // ships keep their line and train their bows independently of translation.
    const flank = u.wing === 4 ? 0.85 : u.wing === 2 ? 0.48 : 0.12
    const phase = u.id * 2.39 + tick * (u.wing === 4 ? 0.047 : 0.012)
    dx += Math.cos(phase) * top * flank
    dy += Math.sin(phase) * top * flank
  }
  if (u.wing === 4 && base?.alive && (u.recalling || (u.kind === 'fighter' && u.ammo === 0 && !anchored))) {
    const spacing = base.spec.length * 0.26 * (u.id % 2 ? -1 : 1)
    dx = base.x + spacing - u.x + base.vx * 0.6
    dy = base.y - u.y + base.vy * 0.6
    dz = base.z - (u.side ? -1 : 1) * base.spec.length * 0.55 - u.z + base.vz * 0.6
    aiming = false
    if (dx * dx + dy * dy + dz * dz < 0.34) u.rearm++
    else u.rearm = 0
    if (u.rearm >= 32 && u.kind === 'fighter') u.ammo = 2
    if (u.rearm >= 32 && !u.recalling) {
      u.rearm = 0
      u.launchAt = tick
    }
  } else if (u.wing === 4 && !base?.alive) u.recalling = false

  const x = aiming ? target.x - u.x : dx
  const y = aiming ? target.y - u.y : dy
  const z = aiming ? target.z - u.z : dz
  if (x * x + y * y + z * z > 0.0001) {
    let yaw = Math.atan2(-x, -z) - u.yaw
    yaw -= Math.round(yaw / (Math.PI * 2)) * Math.PI * 2
    u.yaw += clamp(yaw, turn)
    const pitch = Math.atan2(y, Math.sqrt(x * x + z * z))
    u.pitch = clamp(u.pitch + clamp(pitch - u.pitch, turn), dotLimit)
    u.bank = clamp(yaw, 1) * (u.wing === 4 ? 0.8 : 0.26)
  }
  u.roll += (u.bank - u.roll) * 0.09
  advance(u, dx, dy, dz, top)
}
