import { PerspectiveCamera, Scene } from 'three'
import type { Ship, Simulation } from './types'
import { cabinMaterial } from './bridge/fabrication'
import { cabin, type Cabin, type Layout } from './bridge/room'

/** A separate camera keeps centimetre-scale fittings independent of system-scale
 * depth precision. Render over the world after clearing only the depth buffer. */
export class Bridge {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(60, 16 / 9, 0.02, 25)
  private material = cabinMaterial()
  private rooms = new Map<Layout, Cabin>()
  private lastStrike = -1
  private previous: Ship | undefined
  private protection = 0

  update(ship: Ship, sim: Simulation, time: number, yaw: number, pitch: number, aspect: number) {
    const layout =
      ship.side === 1
        ? 'optic'
        : ship.kind === 'fighter'
          ? 'flight'
          : ship.kind === 'geth'
            ? 'network'
            : 'flag'
    let room = this.rooms.get(layout)
    if (!room) {
      room = cabin(layout, this.material)
      this.rooms.set(layout, room)
      this.scene.add(room.root)
    }
    for (const r of this.rooms.values()) r.root.visible = r === room
    if (this.camera.aspect !== aspect) {
      this.camera.aspect = aspect
      this.camera.updateProjectionMatrix()
    }
    this.camera.rotation.set(pitch, yaw, 0, 'YXZ')
    const total = ship.hull + ship.barrier
    if (ship !== this.previous || time < this.lastStrike) this.lastStrike = -1
    else if (total < this.protection) this.lastStrike = time
    this.protection = total
    this.previous = ship
    const lights = this.material.uniforms
    lights.alert.value =
      layout === 'optic' ? 0.9 : ship.hull < 0.36 * ship.spec.hull ? 0.45 + 0.43 * Math.sin(time * 5.4) : 0
    lights.strike.value = Math.max(0, 1 - (time - this.lastStrike) * 5) * 2.1
    room.p.update(ship, sim, time)
    for (const station of room.crew) station.update(time)
  }
}
