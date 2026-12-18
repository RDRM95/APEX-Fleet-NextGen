import type { Command, Formation, Vec } from '../types'
import type { Unit } from './deploy'

function slot(i: number, n: number, shape: Formation, spacing: number, facing: number): Vec {
  if (!i) return { x: 0, y: 0, z: 0 }
  const col = (i + 1) >> 1,
    side = i % 2 ? 1 : -1
  const width = Math.ceil(Math.cbrt(n) * 1.9)
  if (shape === 'sphere') {
    const a = i * 2.399963
    const y = n > 2 ? ((i - 1) / (n - 2)) * 2 - 1 : 0
    const r =
      spacing * Math.max(1, 0.72 * Math.cbrt(n)) * (n <= 128 ? 1 : Math.cbrt((((i * 547) % n) + 1) / n))
    const d = r * Math.sqrt(1 - y * y)
    return { x: d * Math.cos(a), y: y * r, z: d * Math.sin(a) }
  }
  if (shape === 'column') {
    const row = i % (2 * width)
    const depth = Math.ceil(width / 3)
    const band = Math.floor(i / (2 * width)),
      file = band % depth
    const level = Math.floor(band / depth)
    return {
      x: Math.ceil(file / 2) * (file % 2 ? 1 : -1) * spacing,
      y: Math.ceil(level / 2) * (level % 2 ? 1 : -1) * spacing,
      z: facing * row * spacing,
    }
  }
  const band = Math.floor((col - 1) / width),
    lane = ((col - 1) % width) + 1
  const height = Math.ceil(width * 0.45)
  const row = band % height,
    rank = Math.floor(band / height)
  return {
    x: side * lane * spacing,
    y: Math.ceil(row / 2) * (row % 2 ? 1 : -1) * spacing,
    z: facing * spacing * (rank + (shape === 'wedge' ? lane * 0.57 : 0)),
  }
}

function validPoint(p: Vec | undefined): p is Vec {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)
}

export function issue(ships: Unit[], ids: number[], c: Command) {
  const group = [...new Set(ids)].map((id) => ships[id]).filter((u) => u?.alive)
  if (!group.length) return
  const side = group[0].side
  const members = group.filter((u) => u.side === side)
  let length = 0.25,
    x = 0,
    y = 0,
    z = 0
  for (const u of members) {
    length = Math.max(length, u.spec.length)
    x += u.x
    y += u.y
    z += u.z
  }
  const n = members.length,
    facing = side ? -1 : 1
  x /= n
  y /= n
  z /= n
  const spacing = Math.max(0.4, Math.min(length * 1.35, n > 200 ? 1.2 : 2.8))
  const leader = members.reduce((a, b) => (a.wing <= b.wing ? a : b))
  const index = members.indexOf(leader)
  members[index] = members[0]
  members[0] = leader
  const target = ships[c.target ?? -1]
  const recalledParents = new Set<number>()
  for (let i = 0; i < n; i++) {
    const u = members[i]
    if (c.power) u.power = c.power
    if (c.holdFire !== undefined) u.holdFire = c.holdFire
    if (c.recall !== undefined) {
      recalledParents.add(u.id)
      if (u.parent !== -1) u.recalling = c.recall
    }
    if (c.order === 'focus' && (!target?.alive || target.side === side)) continue
    if (c.order === 'escort' && (!target?.alive || target.side !== side || target === u)) continue
    if (c.order === 'move' && !validPoint(c.point)) continue
    if (c.order) {
      u.order = c.order
      u.focus = u.escort = -1
      if (c.order === 'engage' || c.order === 'move') u.anchor = -1
      u.point = null
      u.nextTrack = 0
      if (c.order === 'focus') u.target = u.focus = target.id
      if (c.order === 'escort') u.escort = target.id
      if (c.order === 'hold') u.point = { x: u.x, y: u.y, z: u.z }
      if (c.order === 'withdraw') {
        u.point = { x: u.x, y: u.y, z: facing * Math.max(28, u.z * facing + 4) }
        u.anchor = -1
      }
    }
    // Reposition orders keep the current spread until an explicit shape
    // is selected. A formation by itself steers the wing about its lead.
    if (c.formation || c.order === 'regroup' || c.order === 'escort') {
      u.offset = slot(i, n, c.formation ?? 'wedge', spacing, facing)
      u.anchor = i === 0 ? -1 : leader.id
      if (u.order === 'move' && !c.order) u.order = 'hold'
      if (u.order === 'hold') u.point = { x: x + u.offset.x, y: y + u.offset.y, z: z + u.offset.z }
      if (u.order === 'escort') {
        u.offset.x += i ? 0 : length + (ships[u.escort]?.spec.length ?? 0) * 0.6
        u.offset.z -= facing * 1.5
      }
      if (u.order === 'regroup' && !i) u.point = { x, y, z }
    }
    if (c.order === 'move' && c.point) {
      const offset = c.formation ? u.offset : { x: u.x - x, y: u.y - y, z: u.z - z }
      u.point = { x: c.point.x + offset.x, y: c.point.y + offset.y, z: c.point.z + offset.z }
    }
    if (c.target !== undefined && !c.order && target?.alive && target.side !== side)
      u.target = u.focus = target.id
  }
  if (c.recall !== undefined) {
    for (const u of ships) if (recalledParents.has(u.parent)) u.recalling = c.recall
  }
}
