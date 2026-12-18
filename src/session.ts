import { Battle, DT } from './sim'
import type { Command, Config, Helm } from './types'

type Input = { tick: number; ids: number[]; order: Command } | { tick: number; controls: Helm | null }
export interface Recording {
  version: 1
  config: Config
  inputs: Input[]
  end: number
}
export const speeds = [0.25, 0.5, 1, 2, 4, 8]
export class Session {
  sim: Battle
  initial: number[]
  focus = 0
  lock = -1
  selection = new Set<number>([0])
  helm = false
  throttle = 0.4
  speed = 1
  paused = false
  replay: boolean
  recording: Recording
  private cursor = 0
  private last?: Helm
  constructor(config: Config, recording?: Recording) {
    this.sim = new Battle(config)
    this.initial = this.sim.alive.slice()
    this.replay = !!recording
    this.recording = recording ?? { version: 1, config: this.sim.config, inputs: [], end: 0 }
  }
  get ship() {
    return this.sim.ships[this.focus]
  }
  select(ids: number[], add = false) {
    const ships = this.sim.ships
    if (!ids.length) return
    if (!add || this.ship.side !== ships[ids[0]].side) this.selection.clear()
    for (const id of ids) {
      if (ships[id].side !== ships[ids[0]].side || !ships[id].alive) continue
      if (add && this.selection.has(id) && this.selection.size > 1) this.selection.delete(id)
      else this.selection.add(id)
    }
    if (!this.selection.size) return
    this.focus = this.selection.values().next().value!
    this.helm = false
    this.lock = -1
  }
  group(wing: number, side = 0) {
    this.select(
      this.sim.ships
        .filter((s) => s.alive && s.side === side && (wing < 0 || s.wing === wing))
        .map((s) => s.id),
    )
  }
  command(order: Command) {
    if (this.replay) return
    const ids = [...this.selection]
    this.sim.command(ids, order)
    this.recording.inputs.push({ tick: this.sim.tick, ids, order })
    if (order.order) {
      this.helm = false
      this.lock = -1
    }
  }
  takeOver() {
    // A command can be issued on a paused frame. Keep only events already consumed.
    this.recording = {
      version: 1,
      config: this.sim.config,
      end: this.sim.tick,
      inputs: this.recording.inputs.slice(0, this.cursor),
    }
    this.replay = false
  }
  private playInputs() {
    const b = this.sim
    while (this.recording.inputs[this.cursor]?.tick === b.tick) {
      const input = this.recording.inputs[this.cursor++]
      if ('controls' in input) this.last = input.controls ?? undefined
      else b.command(input.ids, input.order)
    }
  }
  step(keys: Set<string>, firing: boolean) {
    const b = this.sim
    if (b.winner !== null) return
    const axis = (a: string, z: string) => Number(keys.has(a)) - Number(keys.has(z))
    let controls: Helm | undefined
    if (this.replay) {
      this.playInputs()
      controls = this.last
    } else {
      if (this.helm) {
        this.throttle = Math.max(-1, Math.min(1, this.throttle + axis('KeyW', 'KeyS') * DT * 0.72))
        controls = {
          id: this.focus,
          throttle: this.throttle,
          yaw: axis('KeyA', 'KeyD'),
          pitch: axis('ArrowUp', 'ArrowDown'),
          strafe: axis('ArrowRight', 'ArrowLeft'),
          roll: axis('KeyQ', 'KeyE'),
          lift: axis('KeyR', 'KeyF'),
          target: this.lock,
          fire: firing || keys.has('KeyJ'),
        }
      }
      if ((controls || this.last) && JSON.stringify(controls) !== JSON.stringify(this.last)) {
        this.recording.inputs.push({ tick: b.tick, controls: controls ?? null })
        this.last = controls
      }
    }
    b.step(controls)
    if (this.replay && b.tick >= this.recording.end) {
      this.playInputs()
      this.takeOver()
      this.paused = true
    }
    if (!this.replay) this.recording.end = b.tick
    if (!b.ships[this.lock]?.alive) this.lock = -1
  }
  refresh() {
    for (const id of this.selection) if (!this.sim.ships[id].alive) this.selection.delete(id)
    if (!this.ship.alive) {
      const side = this.ship.side
      this.helm = false
      this.lock = -1
      const id =
        this.selection.values().next().value ??
        this.sim.ships.find((s) => s.alive && s.side === side)?.id ??
        this.sim.ships.find((s) => s.alive)?.id
      if (id !== undefined) {
        this.focus = id
        this.selection.add(id)
      }
      return true
    }
    return false
  }
}
