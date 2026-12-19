import { BufferGeometry, BufferAttribute } from 'three'
import { unzlibSync } from 'fflate'
import type { Kind } from '../types'
import { designs } from './catalogue'
import geometry from './geometry.json'

const layout = [
  ['position', 3],
  ['normal', 3],
  ['color', 3],
  ['emissive', 3],
  ['coating', 2],
  ['mount', 4],
  ['coupler', 4],
] as const

// Only unpack a mesh when Fleet requests its first instance. All ships
// of that class at that distance share these arrays for the entire session.
export function buildModel(kind: Kind, level: 0 | 1 | 2) {
  const text = atob(geometry[kind][level])
  const zipped = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) zipped[i] = text.charCodeAt(i)
  const raw = unzlibSync(zipped)
  const header = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
  const count = header.getUint32(0, true),
    length = header.getUint32(4, true)
  const floats = layout.reduce((n, row) => n + row[1], 0)
  if (!count || !length || length % 3 || raw.length !== 8 + count * floats * 4 + length * 2)
    throw Error('Invalid model ' + kind)
  let offset = 8
  const mesh = new BufferGeometry()
  for (const [name, width] of layout) {
    const array = new Float32Array(count * width)
    const bytes = new Uint8Array(array.buffer)
    for (let c = 0; c < width * 4; c++) {
      for (let i = 0, out = c; i < count; i++, out += width * 4) bytes[out] = raw[offset++]
    }
    mesh.setAttribute(name, new BufferAttribute(array, width))
  }
  mesh.setIndex(new BufferAttribute(new Uint16Array(raw.buffer, raw.byteOffset + offset, length), 1))
  mesh.computeBoundingBox()
  mesh.computeBoundingSphere()
  mesh.name = designs[kind].id + '/' + level
  mesh.userData.engines = designs[kind].engines
  return mesh
}
