import { buildModel } from './codex/hulls'
import { sideOf } from './catalog'
import type { Kind } from './types'

export function buildHull(kind: Kind, lod: 0 | 1 | 2) {
  if (sideOf(kind)) throw new Error('Unknown coalition class ' + kind)
  return buildModel(kind, lod)
}
