export const kinds = [
  'geth',
  'valkyrie',
  'harbinger',
  'dreadnought',
  'cruiser',
  'frigate',
  'carrier',
  'fighter',
  'agincourt',
  'turian',
  'asari',
  'phantom',
  'reaper',
  'destroyer',
  'oculus',
  'collector',
] as const
export type Kind = (typeof kinds)[number]
export type Vec = { x: number; y: number; z: number }
export type Side = 0 | 1 // Coalition / Harvest
export type Order = 'engage' | 'hold' | 'focus' | 'move' | 'regroup' | 'withdraw' | 'escort'
export type Formation = 'line' | 'wedge' | 'sphere' | 'column'
export type Power = 'balanced' | 'drive' | 'barrier' | 'attack'
export type Timeline = 'apex' | 'standard'
export interface Config {
  count: number
  seed: number
  timeline: Timeline
  scenario: 'sol' | 'palaven' | 'veil' | 'custom'
  roster?: Partial<Record<Kind, number>>
}
export interface Spec {
  name: string
  faction: string
  length: number
  hull: number
  barrier: number
  armor: number
  speed: number
  range: number
  cooldown: number
  damage: number
  description: string
}
export interface Ship extends Vec {
  id: number
  kind: Kind
  side: Side
  name: string
  wing: number
  alive: boolean
  spec: Spec
  vx: number
  vy: number
  vz: number
  yaw: number
  pitch: number
  roll: number // YXZ, facing -Z, yaw positive left
  hull: number
  barrier: number
  armor: number
  heat: number // all absolute except heat 0-1
  target: number
  order: Order
  power: Power
  kills: number
  cooldown: number
}
export type EventType = 'beam' | 'bolt' | 'rail' | 'missile' | 'impact' | 'shield' | 'death' | 'launch'
export interface SimEvent extends Vec {
  type: EventType
  from: number
  to: number
  end: Vec
  size: number
  side: Side
} // start xyz, end, IDs or -1, size in km
export interface Command {
  order?: Order
  target?: number
  point?: Vec
  formation?: Formation
  power?: Power
  recall?: boolean
  holdFire?: boolean
}
export interface Helm {
  id: number
  yaw: number
  pitch: number
  roll: number
  throttle: number
  strafe: number
  lift: number
  fire: boolean
  target: number
} // turn inputs -1..1, throttle -1..1
export interface Simulation {
  ships: Ship[] // id === index, remains stable
  config: Config
  time: number
  tick: number
  events: SimEvent[] // array reset each step
  alive: [number, number]
  winner: Side | null | 'draw'
  command(ids: number[], c: Command): void
  step(helm?: Helm): void
}
