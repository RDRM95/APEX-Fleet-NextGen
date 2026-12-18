import type { Command, Config, Helm, Side, Simulation } from './types'
import { deploy, type Unit } from './sim/deploy'
import { issue } from './sim/command'
import { avoid, DT, steer } from './sim/flight'
import { Grid, Random } from './sim/spatial'
import { Tracks } from './sim/targets'
import { Combat } from './sim/combat'

export { DT } from './sim/flight'
export { rosterFor } from './sim/deploy'

/** Single fixed-step authority. Input and snapshots use indices into a stable
 * array. There are no camera-dependent shortcuts or cosmetic ship records. */
export class Battle implements Simulation {
  readonly ships: Unit[]
  readonly config: Config
  readonly alive: [number, number] = [0, 0]
  readonly escaped: [number, number] = [0, 0]
  readonly combat: Combat
  private readonly tracks: Tracks
  private readonly proximity: Grid
  winner: Side | null | 'draw' = null
  tick = 0
  time = 0
  get events() {
    return this.combat.events
  }

  constructor(config: Config) {
    this.ships = deploy(config)
    this.config = { ...config, count: this.ships.length, roster: config.roster && { ...config.roster } }
    this.proximity = new Grid(this.ships.length, 3)
    this.combat = new Combat(this.ships, new Random(config.seed ^ 0x4385c73), config.timeline)
    this.tracks = new Tracks(this.ships, new Random(config.seed ^ 0x696c1b5))
    for (const u of this.ships) this.alive[u.side]++
    this.outcome()
  }
  command(ids: number[], command: Command) {
    if (this.winner === null) issue(this.ships, ids, command)
  }
  private outcome() {
    if (!this.alive[0] || !this.alive[1]) this.winner = this.alive[0] ? 0 : this.alive[1] ? 1 : 'draw'
  }
  step(helm?: Helm) {
    this.events.length = 0
    if (this.winner !== null) return
    this.tracks.rebuild()
    avoid(this.ships, this.proximity)
    for (const u of this.ships) {
      if (!u.alive) continue
      const controls = helm?.id === u.id ? helm : undefined
      this.combat.prepare(u, this.tick)
      this.tracks.lock(u, this.tick, controls?.target)
      steer(u, this.ships, this.tick, controls)
      if (u.order === 'withdraw' && u.point && Math.abs(u.z - u.point.z) < 0.16 && !controls) {
        u.alive = false
        this.escaped[u.side]++
        this.alive[u.side]--
      }
    }
    for (const u of this.ships)
      if (u.alive) this.combat.fire(u, this.tick, helm?.id === u.id ? helm.fire : undefined)
    this.combat.resolve(this.tick, this.alive)
    this.tick++
    this.time = this.tick * DT
    this.outcome()
  }
}
