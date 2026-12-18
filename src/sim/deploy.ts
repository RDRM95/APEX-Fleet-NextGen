import { kinds, type Config, type Kind, type Ship, type Side, type Spec, type Vec } from '../types'
import { availableKind, profile, sideOf, wingOf } from '../catalog'
import { Random } from './spatial'

/** Stable slots. An evacuated ship retains its hull and id for debriefs. */
export interface Unit extends Ship {
  parent: number
  recalling: boolean
  rearm: number
  ammo: number
  launchAt: number
  holdFire: boolean
  focus: number
  escort: number
  point: Vec | null
  anchor: number
  offset: Vec
  nextTrack: number
  trackSince: number
  secondary: number
  lastHit: number
  jamUntil: number
  engine: number
  projector: number
  pointDefence: number
  turn: number
  radius: number
  ax: number
  ay: number
  az: number
  bank: number
}

const groups: Record<Exclude<Config['scenario'], 'custom'>, [Kind[], Kind[]]> = {
  sol: [
    [
      'dreadnought',
      'cruiser',
      'frigate',
      'turian',
      'carrier',
      'fighter',
      'fighter',
      'asari',
      'dreadnought',
      'phantom',
      'fighter',
      'fighter',
      'cruiser',
      'agincourt',
      'frigate',
      'geth',
    ],
    [
      'reaper',
      'destroyer',
      'destroyer',
      'oculus',
      'oculus',
      'reaper',
      'oculus',
      'oculus',
      'destroyer',
      'collector',
    ],
  ],
  palaven: [
    [
      'dreadnought',
      'turian',
      'turian',
      'carrier',
      'fighter',
      'fighter',
      'dreadnought',
      'turian',
      'asari',
      'turian',
      'fighter',
      'fighter',
      'geth',
      'turian',
      'turian',
      'frigate',
    ],
    [
      'reaper',
      'destroyer',
      'destroyer',
      'destroyer',
      'oculus',
      'oculus',
      'destroyer',
      'oculus',
      'reaper',
      'oculus',
    ],
  ],
  veil: [
    [
      'dreadnought',
      'phantom',
      'geth',
      'frigate',
      'asari',
      'carrier',
      'fighter',
      'fighter',
      'cruiser',
      'asari',
      'fighter',
      'fighter',
      'phantom',
      'agincourt',
      'geth',
      'frigate',
    ],
    [
      'collector',
      'destroyer',
      'oculus',
      'oculus',
      'collector',
      'oculus',
      'oculus',
      'destroyer',
      'reaper',
      'destroyer',
    ],
  ],
}

const names: Partial<Record<Kind, string[]>> = {
  dreadnought: ['SSV Kilimanjaro', 'SSV Tai Shan', 'SSV Shasta', 'SSV Elbrus', 'SSV Fuji', 'SSV Orizaba'],
  valkyrie: ['SSV Normandy Valkyrie'],
  agincourt: ['SSV Agincourt'],
  cruiser: ['SSV Trafalgar', 'SSV Marathon', 'SSV Salamis'],
  turian: ['PFS Aurelian', 'PFS Tempest', 'PFS Meridian'],
  frigate: ['SSV Mistral', 'SSV Chinook', 'SSV Typhoon'],
  carrier: ['SSV Hokkaido', 'SSV Sumatra', 'SSV Borneo'],
  asari: ['Asteria', 'Theia', 'Callisto'],
  geth: ['Consensus Prime'],
}

export function rosterFor(config: Config): Partial<Record<Kind, number>> {
  const byKind: Partial<Record<Kind, number>> = {}
  for (const fleet of roster(config)) {
    for (const kind of fleet) byKind[kind] = (byKind[kind] ?? 0) + 1
  }
  return byKind
}

function roster(config: Config): [Kind[], Kind[]] {
  const list: [Kind[], Kind[]] = [[], []]
  const total = config.count
  if (config.scenario === 'custom' && config.roster) {
    let n = 0
    for (const kind of kinds) {
      const amount = config.roster[kind] ?? 0
      if (!Number.isSafeInteger(amount) || amount < 0 || (n += amount) > 100000) {
        throw new RangeError('Invalid fleet size')
      }
      const k = availableKind(kind, config.timeline)
      for (let i = 0; i < amount; i++) list[sideOf(k)].push(k)
    }
    return list
  }
  if (!Number.isSafeInteger(total) || total < 2 || total > 100000) throw new RangeError('Invalid fleet size')
  const theatre = config.scenario === 'custom' ? 'sol' : config.scenario
  const split = Math.round(total * (theatre === 'palaven' ? 0.56 : theatre === 'veil' ? 0.545 : 0.58))
  for (let i = 0; i < total; i++) {
    const side = i < split ? 0 : 1
    const index = list[side].length
    const template = groups[theatre][side]
    let k = template[index % template.length]
    if (index === 8 && side === 0 && theatre === 'sol') k = 'valkyrie'
    if (index === 5 && side === 1 && theatre === 'sol' && total >= 96) k = 'harbinger'
    list[side].push(availableKind(k, config.timeline))
  }
  return list
}

/** An ellipsoid of staggered lanes. Keep a clean line of sight astern of
 * the lead ship for the opening chase shot. */
function lanes(n: number) {
  const positions: (Vec & { score: number })[] = []
  const rows = Math.ceil(Math.cbrt(n))
  for (let z = 0; z <= rows; z++)
    for (let y = -rows; y <= rows; y++)
      for (let x = -rows * 2; x <= rows * 2; x++) {
        if (z && !x && !y) continue
        const score = x * x + 4 * y * y + 11 * z * z
        positions.push({ x, y, z, score })
      }
  return positions.sort((a, b) => a.score - b.score)
}

export function deploy(config: Config): Unit[] {
  const random = new Random(config.seed)
  const units: Unit[] = []
  const profiles = new Map<Kind, Spec>()
  const counts = new Map<Kind, number>()
  const fleets = roster(config)
  const positions = lanes(Math.max(...fleets.map((f) => f.length)))
  for (const side of [0, 1] as const) {
    const parents: number[] = []
    const direction = side ? -1 : 1
    const list = fleets[side]
    let lane = 0,
      child = 0
    // Parents precede their craft even when the imported roster is unordered.
    for (const k of list.sort((a, b) => +(wingOf[a] === 4) - +(wingOf[b] === 4))) {
      const number = counts.get(k) ?? 0
      counts.set(k, number + 1)
      if (!profiles.has(k)) profiles.set(k, profile(k, config.timeline))
      const spec = profiles.get(k)!
      const wing = wingOf[k]
      const name = names[k]?.[number] ?? spec.name + ' ' + String(number + 1).padStart(3, '0')
      const parent = wing === 4 && parents.length ? parents[child % parents.length] : -1
      const yaw = side ? Math.PI : 0
      let x: number,
        y: number,
        z: number,
        launchAt = -1
      if (parent >= 0 && child < parents.length * 12) {
        const base = units[parent],
          rank = Math.floor(child++ / parents.length)
        const distance = base.spec.length
        x = base.x + (rank % 2 ? 1 : -1) * (0.19 + (rank >> 1) * 0.05) * distance
        y = base.y + (random.next() - 0.5) * 0.1
        z = base.z - direction * (0.58 + (rank >> 1) * 0.12) * distance
        launchAt = Math.min(5, Math.floor(rank / 2)) * 5
      } else {
        if (parent >= 0) child++
        const slot = positions[lane++]
        const jitter = () => (lane === 1 ? 0 : random.next() - 0.5)
        x = slot.x * (side ? 2.8 : 2.05) + jitter() * 0.95 + (slot.z % 2) * 0.74
        y = slot.y * 1.86 + jitter() * 0.86 + Math.sin(slot.x * 1.13) * 0.34
        z = direction * (7.5 + 2.43 * slot.z + jitter() * 1.5 + Math.abs(slot.x) * 0.12)
        if (config.scenario === 'palaven') z += direction * Math.abs(x) * 0.26
        if (config.scenario === 'veil' && side) {
          x += (lane % 2 ? 1 : -1) * 4.2
          y += x > 0 ? 2 : -2
          z += 4
        }
      }
      const id = units.length
      if (k === 'carrier' || k === 'reaper' || k === 'collector' || k === 'harbinger') parents.push(id)
      const turn = wing === 4 ? 2.9 : wing === 0 ? 0.43 : wing === 2 || k === 'destroyer' ? 1.23 : 0.69
      units.push({
        id,
        side,
        wing,
        kind: k,
        name,
        spec,
        x,
        y,
        z,
        yaw,
        pitch: 0,
        roll: 0,
        vx: 0,
        vy: 0,
        vz: launchAt > 0 ? units[parent].vz : -direction * spec.speed * (wing === 4 ? 0.75 : 0.36),
        hull: spec.hull,
        armor: spec.armor,
        barrier: spec.barrier,
        heat: 0,
        alive: true,
        power: 'balanced',
        order: 'engage',
        kills: 0,
        target: -1,
        cooldown: k === 'turian' ? 0.7 : 0.08 + random.next() * Math.min(2.2, spec.cooldown),
        parent,
        recalling: false,
        rearm: 0,
        launchAt,
        holdFire: false,
        focus: -1,
        escort: -1,
        ammo: k === 'fighter' ? 2 : config.timeline === 'apex' && k === 'dreadnought' ? 6 : 0,
        point: null,
        anchor: -1,
        offset: { x: 0, y: 0, z: 0 },
        nextTrack: 0,
        trackSince: 0,
        secondary: random.next() * 1.6,
        lastHit: -100,
        jamUntil: 0,
        engine: 1,
        projector: 1,
        pointDefence: 0,
        turn,
        radius: spec.length * 0.44,
        ax: 0,
        ay: 0,
        az: 0,
        bank: 0,
      })
    }
  }
  return units
}
