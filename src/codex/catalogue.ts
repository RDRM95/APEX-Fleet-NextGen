import { kinds, type Kind } from '../types'
import models from './models.json'

// Keep the design metadata independent of the combat profiles. Replays
// still depend on the first edition's nominal radii and formation spacing.
export const designs = models satisfies Record<
  Kind,
  {
    id: string
    dimensions: number[]
    metres: number
    engines: number[][]
    light: number[] | null
    glow: number
  }
>
// Beam, height and vertical centre in fractions of the hull length.
export const hullDimensions = {} as Record<Kind, readonly [number, number, number]>
for (const kind of kinds) {
  const [beam, height, centerY] = designs[kind].dimensions
  hullDimensions[kind] = [beam, height, centerY]
}

// Rendering uses the Codex dimensions; collision, turns, targeting and replay
// stay on the existing simulation clock and its original balance table.
export const drawingLength = (kind: Kind) => designs[kind].metres / 1000
