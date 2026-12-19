import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Vector3, Scene, Quaternion, InstancedMesh, PerspectiveCamera } from 'three'
import { kinds } from '../src/types'
import { designs, drawingLength, hullDimensions } from '../src/codex/catalogue'
import { buildModel } from '../src/codex/hulls'
import audit from '../docs/hull-coverage.json'
import { Fleet } from '../src/fleet'
import { Effects } from '../src/effects'
import { Battle } from '../src/sim'

test('each first-pass slot has a unique Codex design and matching delivered meshes', () => {
  assert.equal(kinds.length, 16)
  assert.equal(new Set(kinds.map((k) => designs[k].id)).size, 16)
  assert.deepEqual(Object.keys(designs).sort(), [...kinds].sort())
  for (const kind of kinds) {
    const model = designs[kind],
      auditRow = audit.results.find((r) => r.kind === kind)!
    assert.equal(auditRow.id, model.id)
    assert.ok(model.metres > 0 && model.dimensions.every(Number.isFinite))
    assert.ok(!model.light || model.light[2] < 0)
    for (const level of [0, 1, 2] as const) {
      const g = buildModel(kind, level)
      const stat = auditRow.stats[level]
      assert.equal(g.index!.count, stat.triangles * 3)
      assert.ok(Math.min(...stat.overlap) > [0.97, 0.88, 0.7][level])
      for (const key of ['mount', 'coupler', 'coating']) {
        const a = g.getAttribute(key)
        assert.equal(a.count, g.getAttribute('position').count)
        assert.ok(a.array.every(Number.isFinite))
      }
      if (!level) {
        const box = g.boundingBox as Box3
        const size = box.getSize(new Vector3())
        const [x, y, cy] = hullDimensions[kind]
        assert.ok(Math.abs(size.x - x) < 1e-5 && Math.abs(size.y - y) < 1e-5, kind)
        assert.ok(Math.abs(box.getCenter(new Vector3()).y - cy) < 1e-5, kind)
        assert.ok(stat.triangles > auditRow.sourceTriangles)
      }
      g.dispose()
    }
  }
})

test('capital and destroyer arms retain separate real anchors including elbows and mandibles', () => {
  for (const [kind, arms] of [
    ['harbinger', 6],
    ['reaper', 6],
    ['destroyer', 4],
  ] as const) {
    const g = buildModel(kind, 0)
    const base = g.getAttribute('mount'),
      end = g.getAttribute('coupler')
    const shoulders = new Set(),
      elbows = new Set(),
      jaw = new Set()
    for (let i = 0; i < base.count; i++) {
      const joint = base.getW(i)
      if (joint < 0) jaw.add(joint)
      if (joint > 0) shoulders.add(joint)
      if (end.getW(i)) elbows.add(joint)
    }
    assert.equal(shoulders.size, arms)
    assert.deepEqual(shoulders, elbows)
    assert.equal(jaw.size, 5)
    g.dispose()
  }
})

test('battle scale uses authored metres and still puts matching ships in one GPU batch', () => {
  const scene = new Scene()
  const fx = new Effects(scene),
    fleet = new Fleet(scene, fx)
  const sim = new Battle({ scenario: 'sol', timeline: 'apex', count: 128, seed: 2186 })
  const camera = new PerspectiveCamera(48, 1, 0.001, 5000)
  camera.position.z = 4
  camera.updateMatrixWorld()
  fx.begin(sim, 0)
  fleet.begin(camera, 0, 1, 'sol')
  const ship = sim.ships.find((s) => s.kind === 'dreadnought')!
  const old = ship.spec.length
  const attitude = new Quaternion()
  for (let i = 0; i < 10; i++) fleet.ship(ship, { x: 0, y: 0, z: 0 }, true, attitude)
  fleet.end()
  const batches = scene.children.filter(
    (o) => o instanceof InstancedMesh && o.geometry.name === 'alliance_dreadnought/0',
  ) as InstancedMesh[]
  assert.equal(batches.length, 1)
  assert.equal(batches[0].count, 10)
  assert.equal(drawingLength(ship.kind), 0.888)
  assert.equal(ship.spec.length, old)
  assert.ok(Math.abs(batches[0].instanceMatrix.getX(0) - 0.888) < 1e-6)
  assert.equal(drawingLength('fighter'), 0.018)
})
