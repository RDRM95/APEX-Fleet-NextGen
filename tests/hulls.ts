import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildAlien } from '../src/alien'
import { sideOf, specs } from '../src/catalog'
import { buildHull } from '../src/shipyard'
import { kinds } from '../src/types'

// Fleet.draw multiplies a unit-length model by its catalogue length. These
// ceilings apply per instance, before screen-space LOD and frustum culling.
const triangleBudget = [36_000, 1_500, 80] as const

for (const kind of kinds) {
  test(`${kind} keeps its dimensions and material contract at all three detail levels`, () => {
    const coalition = sideOf(kind) === 0
    const build = coalition ? buildHull : buildAlien
    let closeEngines: number[][] | undefined
    let previousCount = Infinity

    for (const lod of [0, 1, 2] as const) {
      const g = build(kind, lod)
      const label = `${kind} LOD ${lod}`
      const position = g.getAttribute('position')
      assert.ok(position.count > 0, label)
      for (const key of ['position', 'normal', 'color', 'emissive']) {
        const attr = g.getAttribute(key)
        assert.equal(attr.itemSize, 3, `${label} ${key} must be a vec3`)
        assert.equal(attr.count, position.count, `${label} missing ${key} vertices`)
        assert.ok(attr.array.every(Number.isFinite), `${label} contains non-finite ${key}`)
      }
      const normals = g.getAttribute('normal')
      for (let i = 0; i < normals.count; i++) {
        const n2 = normals.getX(i) ** 2 + normals.getY(i) ** 2 + normals.getZ(i) ** 2
        assert.ok(Math.abs(n2 - 1) < 0.001, label)
      }
      assert.ok(
        g.getAttribute('emissive').array.some((c) => c > 0),
        `${label} has no lights`,
      )
      const indices = g.getIndex()
      assert.ok(indices && indices.count > 0, label)
      assert.equal(indices.count % 3, 0, label)
      assert.ok(
        indices.array.every((i) => i >= 0 && i < position.count),
        `${label} invalid vertex reference`,
      )
      const triangles = indices.count / 3
      assert.ok(triangles < previousCount, `${label} does not simplify the mesh`)
      assert.ok(triangles <= triangleBudget[lod], `${label} exceeds budget with ${triangles} triangles`)
      previousCount = triangles

      const bounds = g.boundingBox
      assert.ok(bounds && !bounds.isEmpty(), label)
      assert.ok(
        Math.abs(bounds.min.z + 0.5) < 1e-5 && Math.abs(bounds.max.z - 0.5) < 1e-5,
        `${label} must face -Z and retain unit length when scaled to ${specs[kind].length} km`,
      )
      assert.ok(bounds.max.x > bounds.min.x && bounds.max.y > bounds.min.y, `${label} is flat`)
      // The renderer uses a fixed sphere of this radius, centred on the ship.
      for (let i = 0; i < position.count; i++) {
        const r2 = position.getX(i) ** 2 + position.getY(i) ** 2 + position.getZ(i) ** 2
        assert.ok(r2 <= 0.86 ** 2, `${label} exceeds the culling sphere`)
      }
      if (coalition) {
        const engines: number[][] = g.userData.engines
        assert.ok(engines.length > 0, label)
        for (const engine of engines) {
          assert.equal(engine.length, 4)
          assert.ok(engine.every(Number.isFinite) && engine[2] > 0 && engine[3] > 0, label)
        }
        if (lod === 0) closeEngines = engines
        else assert.deepEqual(engines, closeEngines, `${label} drive plumes moved across the LOD boundary`)
      }
      g.dispose()
    }
  })
}

import { interpolateRoll } from '../src/fleet'
test('helm roll interpolates continuously through the inverted attitude in either direction', () => {
  const inverted = Math.PI - 0.025
  assert.equal(interpolateRoll(inverted, -inverted, 0.5), Math.PI)
  assert.equal(interpolateRoll(-inverted, inverted, 0.5), -Math.PI)
  assert.equal(interpolateRoll(0, 1, 0.25), 0.25)
})
