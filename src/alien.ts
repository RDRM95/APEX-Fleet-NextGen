import { buildModel } from './codex/hulls'
import { sideOf } from './catalog'
import type { Kind } from './types'

export function buildAlien(kind: Kind, lod: 0 | 1 | 2) {
  if (!sideOf(kind)) throw new Error('Not a Harvest hull — ' + kind)
  return buildModel(kind, lod)
}
