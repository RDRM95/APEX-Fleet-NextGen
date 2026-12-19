import { MeshoptSimplifier as meshopt } from 'meshoptimizer'

// Score each candidate by rendered silhouette, not vertex count. Deck,
// broadside and bow masks are all in the same unit-length projection.
function masks({ vertices, indices }, resolution) {
  const masks = Array.from({ length: 3 }, () => new Uint8Array(resolution * resolution))
  rasterize(vertices, indices, resolution, (axis, start, end) => masks[axis].fill(1, start, end))
  return masks
}
function rasterize(vertices, indices, resolution, span) {
  const scale = resolution * 0.8
  const p = vertices.map((v) => v.slice(0, 3).map((c) => resolution * 0.5 + scale * c))
  for (let i = 0; i < indices.length; i += 3) {
    const a = p[indices[i]],
      b = p[indices[i + 1]],
      c = p[indices[i + 2]]
    for (const [axis, x, y] of [
      [0, 0, 2],
      [1, 2, 1],
      [2, 0, 1],
    ]) {
      let left = a,
        mid = b,
        right = c
      if (left[y] > mid[y]) [left, mid] = [mid, left]
      if (mid[y] > right[y]) [mid, right] = [right, mid]
      if (left[y] > mid[y]) [left, mid] = [mid, left]
      for (let row = Math.ceil(left[y] - 0.5); row < right[y] - 0.5; row++) {
        const h = row + 0.5
        const u = h < mid[y] ? left : mid,
          v = h < mid[y] ? mid : right
        const x0 = left[x] + ((right[x] - left[x]) * (h - left[y])) / (right[y] - left[y])
        const x1 = u[x] + ((v[x] - u[x]) * (h - u[y])) / (v[y] - u[y])
        const start = Math.ceil(Math.min(x0, x1) - 0.5),
          end = Math.ceil(Math.max(x0, x1) - 0.5)
        if (end > start) span(axis, row * resolution + start, row * resolution + end)
      }
    }
  }
}
export function coverage(reference, resolution) {
  const ref = masks(reference, resolution)
  return (model) =>
    masks(model, resolution).map((mask, i) => {
      let union = 0,
        intersection = 0
      for (let p = 0; p < mask.length; p++) {
        union += mask[p] | ref[i][p]
        intersection += mask[p] & ref[i][p]
      }
      return intersection / union
    })
}

function compact(base, indices, positions) {
  const order = new Map(),
    vertices = []
  indices = indices.map((index) => {
    if (!order.has(index)) {
      order.set(index, vertices.length)
      const vertex = base.vertices[index].slice()
      if (positions) for (let c = 0; c < 3; c++) vertex[c] = positions[index * 3 + c]
      vertices.push(vertex)
    }
    return order.get(index)
  })
  const z = vertices.map((v) => v[2]),
    min = Math.min(...z),
    max = Math.max(...z)
  if (max - min < 0.65) return
  // Only the lower detail meshes may lose their last tiny extremity.
  // Preserve exact model length and the original world-space engine anchors.
  for (const v of vertices) v[2] = (v[2] - min) / (max - min) - 0.5
  return { vertices, indices }
}

export function chooseLod(base, budget) {
  if (base.indices.length <= budget * 3) return base
  const xyz = Float32Array.from(base.vertices.flatMap((v) => v.slice(0, 3)))
  const remap = meshopt.generatePositionRemap(xyz, 3)
  const welded = base.indices.map((i) => remap[i])
  const score = coverage(base, budget > 80 ? 164 : 140)
  let best = -1,
    chosen
  function consider(indices, positions) {
    if (!indices.length || indices.length > budget * 3) return
    const model = compact(base, indices, positions)
    if (!model) return
    const [deck, side, bow] = score(model)
    const value = deck * 0.3 + side * 0.25 + bow * 0.2 + Math.min(deck, side, bow) * 0.25
    if (value > best) {
      best = value
      chosen = model
    }
  }
  // Test both split material seams and position-only welds. Smooth shells
  // and multi-deck lofts have quite different behaviour at distant LODs.
  for (const input of [base.indices, welded]) {
    for (const flags of [
      ['Permissive', 'Prune'],
      ['Permissive', 'Prune', 'RegularizeLight'],
    ]) {
      const altered = xyz.slice(),
        bounded = input.slice()
      const [count] = meshopt.simplifyWithUpdate(
        bounded,
        altered,
        3,
        new Float32Array(0),
        0,
        [],
        null,
        budget * 3,
        1,
        flags,
      )
      consider(bounded.subarray(0, count), altered)
      const [simplified] = meshopt.simplify(input, xyz, 3, 3 * budget, 1, flags)
      consider(simplified)
      if (best > 0.989 && chosen.vertices.some((v) => v[9] + v[10] + v[11] > 0)) return chosen
    }
  }
  if (!chosen || best < 0.88) {
    for (const s of [1, 1.25, 1.65, 2.5, 3.5]) {
      const points = xyz.map((v, i) => (i % 3 === 1 ? v * s : v))
      const [simplified] = meshopt.simplifySloppy(welded, points, 3, null, budget * 3, 1)
      consider(simplified)
    }
  }
  if (!chosen) throw Error('No reduction within budget')
  if (budget <= 80 || best < 0.945) refine(base, chosen, budget <= 80)
  if (!chosen.vertices.some((v) => v[9] + v[10] + v[11] > 0)) {
    const brightest = base.vertices.reduce((a, b) => (a[9] + a[10] + a[11] > b[9] + b[10] + b[11] ? a : b))
    const d = (v) => (v[0] - brightest[0]) ** 2 + (v[1] - brightest[1]) ** 2 + (v[2] - brightest[2]) ** 2
    const nearest = chosen.vertices.reduce((a, b) => (d(a) < d(b) ? a : b))
    for (let j = 9; j < 12; j++) nearest[j] = brightest[j] * 0.24
  }
  return chosen
}

// At fleet range fit the surviving corners to all three reference masks.
// Move coincident vertices together, hold the bow and stern, and restrict
// shifts to about a single pixel on a ship that spans 32 pixels.
function refine(base, model, distant) {
  const groups = new Map()
  for (const v of model.vertices) {
    const id = v.slice(0, 3).join(',')
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(v)
  }
  const resolution = distant ? 152 : 172
  // Each shift affects only the triangles meeting this corner. Keep counts
  // of how many faces cover each pixel, removing the old projection before
  // testing a new position. Shared seams stay welded while the model moves.
  const ref = masks(base, resolution)
  const layers = ref.map((m) => new Uint16Array(m.length))
  const hits = [0, 0, 0],
    union = ref.map((m) => m.reduce((sum, x) => sum + x, 0))
  const adjust = (patch, delta) =>
    rasterize(patch.vertices, patch.indices, resolution, (axis, start, end) => {
      const layer = layers[axis],
        target = ref[axis]
      for (let p = start; p < end; p++) {
        const before = layer[p]
        layer[p] += delta
        if (before === 0 || layer[p] === 0) {
          if (target[p]) hits[axis] += delta
          else union[axis] += delta
        }
      }
    })
  adjust(model, 1)
  const patches = [...groups.values()].map((group) => {
    const vertices = [],
      indices = []
    for (let i = 0; i < model.indices.length; i += 3) {
      const a = model.vertices[model.indices[i]],
        b = model.vertices[model.indices[i + 1]],
        c = model.vertices[model.indices[i + 2]]
      if (group.includes(a) || group.includes(b) || group.includes(c)) {
        const k = vertices.length
        vertices.push(a, b, c)
        indices.push(k, k + 1, k + 2)
      }
    }
    return { group, vertices, indices }
  })
  const value = () => {
    const [deck, side, bow] = hits.map((n, i) => n / union[i])
    return deck * 0.32 + side * 0.3 + bow * 0.24 + Math.min(deck, side, bow) * 0.14
  }
  let best = value()
  for (const step of distant ? [0.026, 0.014, 0.008, 0.004] : [0.009, 0.004]) {
    for (const patch of patches)
      for (let axis = 0; axis < 3; axis++) {
        const group = patch.group
        const center = group[0][axis]
        if (axis === 2 && Math.abs(center) === 0.5) continue
        let at = center
        for (const direction of [-1, 1]) {
          const candidate = center + step * direction
          if (axis === 2 && Math.abs(candidate) > 0.5) continue
          adjust(patch, -1)
          for (const v of group) v[axis] = candidate
          adjust(patch, 1)
          const s = value()
          if (s > best) {
            best = s
            at = candidate
          }
        }
        adjust(patch, -1)
        for (const v of group) v[axis] = at
        adjust(patch, 1)
      }
  }
}
