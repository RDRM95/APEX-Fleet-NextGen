import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/session'
import type { Config } from '../src/types'
const config: Config = { scenario: 'sol', seed: 2186, count: 128, timeline: 'apex' }
test('record and play back a mix of group commands, helm changes and releases', () => {
  const a = new Session(config),
    keys = new Set<string>()
  a.group(0)
  a.command({ order: 'regroup', formation: 'wedge' })
  a.command({ power: 'barrier' })
  for (let i = 0; i < 90; i++) {
    if (i === 12) {
      a.select([0])
      a.helm = true
      keys.add('KeyW')
      keys.add('KeyD')
    }
    if (i === 25) keys.clear()
    if (i === 38) {
      a.helm = false
      a.command({ order: 'move', point: { x: 5, y: 1, z: 4 } })
    }
    if (i === 72) {
      a.group(1)
      a.command({ order: 'focus', target: 75 })
    }
    a.step(keys, i < 20)
    a.refresh()
  }
  const b = new Session(config, JSON.parse(JSON.stringify(a.recording)))
  b.command({ order: 'hold' })
  assert.equal(b.ship.order, 'engage')
  for (let i = 0; i < 90; i++) {
    b.step(new Set(), false)
    b.refresh()
  }
  assert.equal(b.paused, true)
  assert.deepEqual(a.sim.ships, b.sim.ships)
  assert.deepEqual(a.sim.alive, b.sim.alive)
})
test('takeover truncates unplayed commands and leaves source recording intact', () => {
  const a = new Session(config)
  a.command({ order: 'hold' })
  for (let i = 0; i < 20; i++) {
    a.step(new Set(), false)
    if (i === 12) a.command({ order: 'engage' })
  }
  const b = new Session(config, a.recording)
  for (let i = 0; i < 8; i++) b.step(new Set(), false)
  b.takeOver()
  b.command({ order: 'regroup' })
  for (let i = 0; i < 12; i++) b.step(new Set(), false)
  assert.equal(b.recording.inputs[1].tick, 8)
  assert.equal(a.recording.inputs[1].tick, 13)
  assert.notDeepEqual(b.sim.ships, a.sim.ships)
})
test('a selection cannot mix opposing sides and will transfer on loss', () => {
  const a = new Session(config)
  a.select([1, 77], true)
  assert.deepEqual([...a.selection], [0, 1])
  a.ship.alive = false
  assert.equal(a.refresh(), true)
  assert.equal(a.focus, 1)
  a.select([77], true)
  assert.deepEqual([...a.selection], [77])
})
test('playback includes the last command made on a paused tick', () => {
  const s = new Session(config)
  s.helm = true
  s.lock = 75
  s.step(new Set(), false)
  s.command({ order: 'hold' })
  assert.equal(s.lock, -1)
  const b = new Session(config, s.recording)
  b.step(new Set(), false)
  assert.equal(b.ship.order, 'hold')
  assert.deepEqual(b.sim.ships, s.sim.ships)
})

import { frameStats } from '../src/trial'
test('frame measurements count long stalls and report a nearest-rank tail', () => {
  const f = frameStats([...Array(18).fill(10), 30, 90])
  assert.equal(f.total, 300)
  assert.equal(f.p50, 10)
  assert.equal(f.p95, 30)
  assert.equal(f.fps, 20000 / 300)
})
