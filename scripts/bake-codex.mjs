// Developer-only. Read two local checkouts. No network, writes to either
// checkout, or geometry building on the player's machine.
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { zlibSync } from 'fflate'
import { MeshoptSimplifier as simplify } from 'meshoptimizer'
import * as T from 'three'
import { chooseLod, coverage } from './projections.mjs'

const source = 'b2c89f0075f669c968a61e7fabfb5968e25b1810'
const refit = '554f083e87fc4960afccea8492dc6ae92015a91e'
function checkout(dir, commit) {
  if (!dir) throw new Error('Usage: node scripts/bake-codex.mjs <Codex checkout> <remaster checkout>')
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim()
  assert.equal(git('rev-parse', 'HEAD'), commit)
  assert.equal(git('status', '--porcelain', '--', 'src'), '', 'Need a clean source checkout')
  return resolve(dir, 'src')
}
const original = checkout(process.argv[2], source)
const polish = checkout(process.argv[3], refit)
const mapping = {
  dreadnought: 'alliance_dreadnought',
  cruiser: 'alliance_cruiser',
  frigate: 'alliance_frigate',
  carrier: 'alliance_carrier',
  fighter: 'alliance_fighter',
  agincourt: 'alliance_agincourt',
  valkyrie: 'alliance_valkyrie',
  turian: 'turian_cruiser',
  asari: 'asari_frigate',
  phantom: 'cerberus_phantom',
  geth: 'geth_dreadnought',
  reaper: 'reaper_capital',
  harbinger: 'harbinger',
  destroyer: 'reaper_destroyer',
  oculus: 'reaper_oculus',
  collector: 'collector_cruiser',
}
await mkdir('artifacts', { recursive: true })
await build({
  stdin: {
    contents: `
    export { getShipTemplate } from '@/rendering/ships'
    export { SHIP_CLASSES } from '@/data/ships'
    export { createRefit } from 'polish'
  `,
    resolveDir: process.cwd(),
  },
  alias: { '@': original, polish: resolve(polish, 'rendering/refit/index.ts') },
  plugins: [
    {
      name: 'bind-fittings-to-original-hulls',
      setup(builder) {
        builder.onResolve({ filter: /^\.\.\/ships$/ }, () => ({
          path: resolve(original, 'rendering/ships/index.ts'),
        }))
      },
    },
  ],
  external: ['three', 'three/*'],
  platform: 'node',
  format: 'esm',
  bundle: true,
  outfile: 'artifacts/source.mjs',
})
const { getShipTemplate, SHIP_CLASSES, createRefit } = await import('../artifacts/source.mjs')
await simplify.ready

// Transform every vertex, joint and light with the same rigid turn and uniform
// scale. Both games use +Y up. In NextGen the bow faces -Z instead of +Z.
function flatten(id) {
  const ship = getShipTemplate(id)
  const bounds = new T.Box3().setFromObject(ship.group, true)
  const size = bounds.getSize(new T.Vector3())
  const center = bounds.getCenter(new T.Vector3())
  const turn = new T.Matrix4()
    .makeScale(-1 / size.z, 1 / size.z, -1 / size.z)
    .multiply(new T.Matrix4().makeTranslation(-center.x, 0, -center.z))
  const point = (v) => v.clone().applyMatrix4(turn).toArray()
  const vertices = [],
    indices = [],
    joined = new Map()
  const local = new T.Matrix4(),
    normalMatrix = new T.Matrix3()
  const pos = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color()
  const traverse = (mesh) => {
    if (!mesh.isMesh) return
    const g = mesh.geometry,
      m = mesh.material
    assert.ok(!Array.isArray(m) && !m.map && (m.isMeshStandardMaterial || m.isMeshBasicMaterial))
    local.multiplyMatrices(turn, mesh.matrixWorld)
    normalMatrix.getNormalMatrix(local)
    const { position, normal, color } = g.attributes
    // A visible Reaper uses jointed limbs. traverseVisible excludes their
    // static duplicates. Carry the real hinge locations into the GPU batch.
    let arm = [0, 0, 0, 0],
      elbow = [0, 0, 0, 0]
    for (let p = mesh.parent; p; p = p.parent) {
      const { reaperRig: rig, index } = p.userData
      if (!rig) continue
      const pivot = point(p.getWorldPosition(new T.Vector3()))
      if (rig === 'shoulder' || rig === 'mandible')
        arm = [...pivot, (index + 1) * (rig === 'mandible' ? -1 : 1)]
      if (rig === 'elbow') elbow = [...pivot, 1]
    }
    const count = g.index?.count ?? position.count
    for (let t = 0; t < count; t++) {
      const i = g.index ? g.index.getX(t) : t
      pos.fromBufferAttribute(position, i).applyMatrix4(local)
      n.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix)
      assert.ok(n.lengthSq() > 0.99)
      tint.copy(m.color)
      if (color && m.vertexColors) tint.multiply(new T.Color().fromBufferAttribute(color, i))
      const lit = m.isMeshBasicMaterial
      const emission = lit ? tint : m.emissive.clone().multiplyScalar(m.emissiveIntensity)
      const vertex = [
        ...pos,
        ...n,
        ...(lit ? [0, 0, 0] : tint.toArray()),
        ...emission.toArray(),
        m.roughness ?? 1,
        m.metalness ?? 0,
        ...arm,
        ...elbow,
      ].map(Math.fround)
      const key = vertex.join(',')
      let j = joined.get(key)
      if (j === undefined) {
        j = vertices.length
        vertices.push(vertex)
        joined.set(key, j)
      }
      indices.push(j)
    }
  }
  ship.group.updateMatrixWorld(true)
  ship.group.traverseVisible(traverse)
  const base = { vertices: vertices.slice(), indices: new Uint32Array(indices) }
  const trim = createRefit(id)
  trim.matrixAutoUpdate = false
  trim.matrix.copy(ship.group.matrixWorld)
  trim.updateMatrixWorld(true)
  trim.traverseVisible(traverse)
  const full = { vertices, indices: new Uint32Array(indices) }
  const engines = ship.engineNodes.map((v, i) => {
    const at = point(v)
    // Radius of the brightest circular section about this exhaust marker.
    const distances = new Map()
    for (const row of base.vertices) {
      const r = Math.round(Math.hypot(at[0] - row[0], at[1] - row[1]) * 10000)
      if (row[9] + row[10] + row[11] < 1.8 || Math.abs(at[2] - row[2]) > 0.026 || r < 30 || r > 550) continue
      distances.set(r, (distances.get(r) ?? 0) + 1)
    }
    const best = Array.from(distances.entries()).sort((a, b) => b[1] - a[1])[0]
    const radius = best && best[1] >= 5 ? best[0] / 10000 : 0.015 * (ship.glowScales?.[i] ?? 1)
    return [...at, Math.max(0.007, Math.min(0.042, radius))]
  })
  return {
    base,
    full,
    spec: {
      id,
      metres: SHIP_CLASSES[id].lengthM.value,
      dimensions: [size.x / size.z, size.y / size.z, center.y / size.z],
      glow: ship.glowColor,
      engines,
      light: ship.muzzle ? point(ship.muzzle) : null,
    },
  }
}

// Preserve all Float32 bits, including plate relief and material seams. Store
// one compressed stream per model and level, ordered by attribute byte plane.
function pack({ vertices, indices }) {
  const count = vertices.length
  assert.ok(count < 65536 && vertices.every((v) => v.length === 22 && v.every(Number.isFinite)))
  const record = Buffer.alloc(8 + count * 88 + indices.length * 2)
  record.writeUInt32LE(count)
  record.writeUInt32LE(indices.length, 4)
  const floats = Buffer.alloc(88)
  vertices.forEach((row, i) => {
    row.forEach((v, c) => floats.writeFloatLE(v, c * 4))
    for (let j = 0; j < 88; j++) record[8 + j * count + i] = floats[j]
  })
  indices.forEach((n, i) => record.writeUInt16LE(n, 8 + count * 88 + i * 2))
  return Buffer.from(zlibSync(record, { level: 7 })).toString('base64')
}
const catalogue = {},
  assets = {},
  results = []
for (const [kind, id] of Object.entries(mapping)) {
  const { base, full, spec } = flatten(id)
  const models = [full, chooseLod(base, 1496), chooseLod(base, 80)]
  const score = coverage(base, 320)
  const stats = models.map((m) => ({
    triangles: m.indices.length / 3,
    overlap: score(m).map((x) => Number(x.toFixed(4))),
  }))
  const lengths = models.map((m) => m.indices.length / 3)
  catalogue[kind] = spec
  assets[kind] = models.map(pack)
  results.push({ kind, id, sourceTriangles: base.indices.length / 3, stats })
  console.log(kind, lengths.join('/'), stats.map((s) => Math.round(100 * Math.min(...s.overlap))).join('/'))
}
await writeFile('src/codex/models.json', JSON.stringify(catalogue, null, 2) + '\n')
await writeFile('src/codex/geometry.json', JSON.stringify(assets, null, 1) + '\n')
await writeFile('docs/hull-coverage.json', JSON.stringify({ source, refit, results }, null, 2) + '\n')
