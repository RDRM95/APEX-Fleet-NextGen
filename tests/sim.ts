import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Battle, DT, rosterFor } from '../src/sim'
import { availableKind, profile, sideOf, specs } from '../src/catalog'
import { kinds, type Config, type Helm, type Timeline } from '../src/types'

const sol: Config = { scenario: 'sol', count: 128, timeline: 'apex', seed: 2186 }
function custom(roster: Config['roster'], seed = 1, timeline: Timeline = 'standard') {
  return new Battle({ scenario: 'custom', roster, seed, timeline, count: 0 })
}
function run(b: Battle, seconds: number, helm?: Helm) {
  for (let t = 0; t < Math.round(seconds / DT) && b.winner === null; t++) b.step(helm)
}
function quiet(b: Battle) {
  for (const u of b.ships) b.command([u.id], { order: 'hold', holdFire: true })
}

test('roster preview and deployment agree across theatres and timelines', () => {
  for (const scenario of ['sol', 'palaven', 'veil'] as const) {
    for (const timeline of ['apex', 'standard'] as const) {
      const config = { ...sol, scenario, timeline }
      const b = new Battle(config)
      const preview = rosterFor(config)
      assert.equal(b.ships.length, config.count)
      for (const kind of kinds) {
        const group = b.ships.filter((u) => u.kind === kind)
        assert.equal(group.length, preview[kind] ?? 0)
        for (const s of group) {
          assert.equal(s.side, sideOf(kind))
          assert.equal(availableKind(s.kind, timeline), kind)
          assert.equal(s.hull, s.spec.hull)
        }
      }
    }
  }
})

test('refit isolation, substitutions, inventory validation and empty deployments', () => {
  const baseline = structuredClone(specs)
  assert.ok(profile('dreadnought', 'apex').barrier > profile('dreadnought', 'standard').barrier)
  assert.deepEqual(profile('reaper', 'apex'), profile('reaper', 'standard'))
  assert.deepEqual(specs, baseline)
  const b = custom({ agincourt: 3, valkyrie: 1, phantom: 1, reaper: 2 })
  assert.deepEqual(b.alive, [5, 2])
  assert.equal(b.ships.filter((s) => s.kind === 'dreadnought').length, 4)
  assert.equal(b.ships.filter((s) => s.kind === 'frigate').length, 1)
  assert.throws(() => custom({ fighter: -1 }), RangeError)
  assert.throws(() => custom({ fighter: 4.5 }), RangeError)
  assert.equal(custom({}).winner, 'draw')
  assert.equal(custom({ destroyer: 1 }).winner, 1)
})

test('replaying tick-indexed changes reproduces movement, combat and event positions', () => {
  const a = new Battle(sol),
    b = new Battle(sol)
  const c = new Battle({ ...sol, seed: sol.seed + 1 })
  assert.notEqual(a.ships[1].x, c.ships[1].x)
  for (let i = 0; i < 200; i++) {
    for (const s of [a, b]) {
      if (i === 30) s.command([0, 1, 3], { order: 'focus', target: s.alive[0], power: 'attack' })
      if (i === 100) s.command([0, 2], { order: 'move', point: { x: 4, y: -2, z: 2 } })
      s.step()
    }
    assert.deepEqual(a.events, b.events)
  }
  assert.equal(a.time, 10)
  assert.deepEqual(a.ships, b.ships)
  assert.ok(a.combat.shots > 0 && a.combat.hits > 0)
})

test('8192 independent bodies move and acquire real opposing tracks on the first step', () => {
  const b = new Battle({ ...sol, count: 8192 })
  const origins = b.ships.map((u) => u.z)
  b.step()
  assert.equal(b.alive[0] + b.alive[1], 8192)
  assert.equal(b.ships.length, 8192)
  assert.ok(
    b.ships.every((u, i) => u.id === i && u.z !== origins[i] && b.ships[u.target]?.side === 1 - u.side),
  )
  assert.ok(b.ships.every((u) => Number.isFinite(u.yaw + u.pitch + u.roll + u.vx + u.vy + u.vz)))
})

test('individual three-axis waypoint is reached and held, with invalid orders ignored', () => {
  const b = custom({ dreadnought: 2, reaper: 1 })
  quiet(b)
  const p = { x: 2, y: 2, z: 5 }
  b.command([0, -1, 999], { order: 'move', point: p, power: 'drive' })
  b.command([0], { order: 'move', point: { x: NaN, y: 1, z: 1 } })
  b.command([0], { order: 'focus', target: 1 })
  const [u, other] = b.ships
  assert.deepEqual(u.point, p)
  assert.equal(other.power, 'balanced')
  run(b, 15)
  assert.equal(u.order, 'hold')
  assert.ok(Math.hypot(u.x - p.x, u.y - p.y, u.z - p.z) < 0.12)
  assert.equal(b.combat.shots, 0)
})

test('formations, regroup, escort, hostile focus and release affect the selected group only', () => {
  const b = custom({ frigate: 8, destroyer: 2 })
  const group = [1, 2, 3, 4, 5]
  const slots = new Set<string>()
  for (const formation of ['wedge', 'line', 'column', 'sphere'] as const) {
    b.command(group, { formation })
    slots.add(JSON.stringify(group.map((i) => b.ships[i].offset)))
  }
  assert.equal(slots.size, 4)
  b.command(group, { order: 'regroup' })
  assert.ok(b.ships[1].point)
  assert.equal(b.ships[2].anchor, 1)
  b.command(group, { order: 'escort', target: 0 })
  b.step()
  assert.ok(group.every((i) => b.ships[i].escort === 0))
  b.command(group, { order: 'focus', target: 9 })
  b.step()
  assert.ok(group.every((i) => b.ships[i].target === 9))
  b.command(group, { order: 'engage' })
  assert.ok(group.every((i) => b.ships[i].anchor === -1 && b.ships[i].focus === -1))
  assert.equal(b.ships[0].order, 'engage')
})

test('helm input changes attitude and momentum, with trigger and arc constraints', () => {
  const b = custom({ dreadnought: 1, reaper: 1 })
  quiet(b)
  const u = b.ships[0]
  const helm: Helm = {
    id: 0,
    throttle: 0.9,
    yaw: 0,
    pitch: 0,
    roll: 0,
    lift: 0,
    strafe: 0,
    fire: false,
    target: 1,
  }
  run(b, 3, helm)
  assert.equal(b.combat.shots, 0)
  b.step({ ...helm, fire: true })
  assert.equal(b.combat.shots, 1)
  assert.ok(u.heat > 0 && u.cooldown > 0)
  run(b, 3, { ...helm, yaw: 0.7, pitch: 0.37, roll: -0.6, lift: 0.4, strafe: 0.2 })
  assert.ok(u.yaw > 0 && u.pitch > 0 && u.roll < 0 && u.y > 0 && u.z < 7.5)
  b.step({ ...helm, fire: true })
  assert.equal(b.combat.shots, 1)
})

test('withdrawal preserves hull and ends control of the field', () => {
  const b = custom({ frigate: 1, destroyer: 1 })
  quiet(b)
  b.command([0], { order: 'withdraw' })
  run(b, 30)
  assert.equal(b.winner, 1)
  assert.deepEqual(b.escaped, [1, 0])
  assert.equal(b.ships[0].hull, b.ships[0].spec.hull)
  assert.equal(b.ships[1].kills, 0)
  const tick = b.tick
  b.step()
  assert.equal(b.tick, tick)
  assert.equal(b.events.length, 0)
})

test('carrier recall, replenishment and relaunch use an actual surviving parent', () => {
  const b = custom({ carrier: 1, fighter: 2, destroyer: 1 })
  quiet(b)
  const wing = b.ships.filter((s) => s.kind === 'fighter')
  for (const f of wing) {
    assert.equal(f.parent, 0)
    f.ammo = 0
  }
  b.command([0], { recall: true })
  run(b, 9)
  assert.ok(wing.every((f) => f.recalling && f.ammo === 2))
  b.command([0], { recall: false })
  b.command(
    wing.map((f) => f.id),
    { order: 'engage', holdFire: false },
  )
  let launches = 0,
    missiles = 0
  for (let i = 0; i < 500; i++) {
    b.step()
    for (const e of b.events) {
      if (e.type === 'launch' && e.to === 0) launches++
      if (e.type === 'missile') missiles++
    }
  }
  assert.ok(launches > 0 && missiles >= 4)
  assert.ok(wing.every((f) => !f.recalling && f.ammo >= 0 && f.ammo <= 2))
})

test('Collector bypass, beam leakage and pure kinetic absorption differ', () => {
  for (const foe of ['collector', 'reaper', 'destroyer'] as const) {
    const b = custom({ dreadnought: 1, [foe]: 1 })
    const [u, v] = b.ships
    quiet(b)
    b.command([1], { holdFire: false })
    v.cooldown = 0
    run(b, 0.2)
    assert.ok(u.hull < u.spec.hull)
    assert.equal(u.barrier === u.spec.barrier, foe === 'collector')
  }
  const b = custom({ dreadnought: 1, reaper: 1 })
  quiet(b)
  b.command([0], { holdFire: false })
  run(b, 5)
  assert.equal(b.ships[1].hull, b.ships[1].spec.hull)
  assert.ok(b.combat.hits > 0)
})

test('HADES is finite and only activates after breaking through', () => {
  const b = custom({ dreadnought: 1, reaper: 1 }, 1, 'apex')
  quiet(b)
  b.command([0], { holdFire: false })
  run(b, 3)
  assert.equal(b.combat.penetrations, 0)
  assert.ok(b.ships[0].ammo < 6)
  b.ships[1].barrier = 0
  b.ships[1].projector = 0
  run(b, 22)
  assert.equal(b.ships[0].ammo, 0)
  assert.ok(b.combat.penetrations > 0 && b.combat.penetrations < 6)
})

test('ARTEMIS continues through at most five collinear hulls in distance order', () => {
  const b = custom({ agincourt: 1, destroyer: 6 }, 1, 'apex')
  for (let i = 1; i < b.ships.length; i++) {
    const u = b.ships[i]
    u.x = u.y = u.vz = 0
    u.z = -i * 2
  }
  quiet(b)
  b.command([0], { order: 'focus', target: 1, holdFire: false })
  run(b, 3)
  const losses = b.ships.slice(1).map((s) => s.spec.barrier - s.barrier + s.spec.hull - s.hull)
  assert.equal(b.combat.shots, 1)
  assert.equal(b.combat.hits, 5)
  assert.equal(losses[5], 0)
  assert.ok(losses.slice(1).every((l, i) => l < losses[i]))
})

test('the standard capital benchmark and cruiser duel retain distinct outcomes', (t) => {
  const victories: number[] = []
  for (const roster of [
    { dreadnought: 2, reaper: 1 },
    { dreadnought: 3, reaper: 1 },
    { dreadnought: 4, reaper: 1 },
    { cruiser: 1, destroyer: 1 },
  ]) {
    let won = 0
    for (let seed = 1; seed <= 16; seed++) {
      const b = custom(roster, seed)
      run(b, 280)
      assert.notEqual(b.winner, null)
      if (b.winner === 0) won++
    }
    victories.push(won)
  }
  t.diagnostic('Coalition wins out of 16 in the 2, 3, 4 and cruiser cases = ' + victories.join(', '))
  assert.equal(victories[0], 0)
  assert.ok(victories[1] > 0 && victories[1] < 16)
  assert.ok(victories[2] >= 14)
  assert.ok(victories[3] > 0 && victories[3] < 16)
})
