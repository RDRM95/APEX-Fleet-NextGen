import { Vector3 } from 'three';
import type { FighterSpec } from '../ships/fighterKit';
import { ALLIANCE_FIGHTER } from '../ships/alliance';
import { ALLIANCE_INTERCEPTOR } from '../ships/allianceExpansion';
import { ASARI_FIGHTER } from '../ships/asari';
import { CERBERUS_FIGHTER } from '../ships/cerberus';
import { GETH_FIGHTER } from '../ships/geth';
import { QUARIAN_FIGHTER } from '../ships/quarian';
import { SALARIAN_FIGHTER } from '../ships/salarian';
import { TURIAN_FIGHTER } from '../ships/turian';
import { Inlay, type Patch } from './contours';

const wings: Record<string, FighterSpec> = {
  alliance_fighter: ALLIANCE_FIGHTER,
  alliance_interceptor: ALLIANCE_INTERCEPTOR,
  asari_fighter: ASARI_FIGHTER,
  cerberus_fighter: CERBERUS_FIGHTER,
  geth_fighter: GETH_FIGHTER,
  quarian_fighter: QUARIAN_FIGHTER,
  salarian_fighter: SALARIAN_FIGHTER,
  turian_fighter: TURIAN_FIGHTER,
};

/** Lay in the swept leading edge, segmented trailing flaps, a striped access
 * panel, and a recessed tip lamp. Follow the wing kit's native span / chord
 * coordinates, including the compressed fore-aft scale of the Trident.
 * All four surfaces stay outboard of the canopy and below its sightline. */
export function wingTrim(id: string, trim: number, frame: number, plate: number, lamp: number) {
  const spec = wings[id];
  if (!spec) return;
  const { wing, body, length: L } = spec;
  const shaft = Math.max(0.5, spec.guns?.to ?? 0.5) + 0.5;
  const thickness = Math.max(0.012, L * body.height * 0.22);
  const d = new Inlay();
  for (const sign of [-1, 1])
    for (const top of [-1, 1]) {
      const p: Patch = {
        length: wing.span * 320,
        width: wing.root * 320,
        face: top === 1 ? 'top' : 'bottom',
        pitch: 120,
        dark: false,
        vertex: (s, t, h) => {
          const x = L * sign * (body.width * 0.3 + wing.span * s);
          const y = L * (wing.rise ?? 0) * s + top * (thickness * 0.5 * (1 - 0.55 * s) + (L * h) / 1000);
          const chord = wing.root * (1 - s) + wing.tip * s;
          return new Vector3(x, y, L * ((0.5 + wing.z - wing.sweep * s - t * chord) / shaft - 0.5));
        },
      };
      const a = wing.stripe ? 0.48 : 0.29;
      const b = spec.tipPods ? 0.84 : 0.935;
      // Outboard metal leading edge and tapering trim slip.
      d.band(p, frame, 0.38, 0.25, b, 0.022, 0.107, false, 0, 0, true);
      d.band(p, plate, 0.53, 0.26, b - 0.02, 0.034, 0.065);
      d.band(p, trim, 0.48, a, b, 0.13, 0.18);
      // Independently keyed flaps. Keep the original paint flash in the clear.
      const count = id === 'alliance_interceptor' ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const u = a + (i * (b - a)) / count,
          v = u + (b - a) / count - 0.008;
        d.band(p, frame, 0.38, u, v, 0.74, 0.965, false, 0, 0, true);
        d.band(p, plate, 0.48, u + 0.007, v - 0.007, 0.77, 0.926);
        d.band(p, frame, 0.58, u + 0.024, v - 0.024, 0.802, 0.831);
      }
      d.band(p, frame, 0.31, a + 0.025, a + 0.19, 0.28, 0.68, false, 0, 0, true);
      for (let i = 0; i < 5; i++) {
        const t = 0.31 + i * 0.067;
        d.band(p, plate, 0.47, a + 0.041, a + 0.17, t, t + 0.045, false, 0.008);
      }
      if (!spec.tipPods) {
        d.band(p, trim, 0.44, 0.855, 0.979, 0.25, 0.655, false, 0.026, 0.24, true);
        d.band(p, 0x121c28, 0.56, 0.87, 0.951, 0.33, 0.58, false, 0.025);
        d.band(p, lamp, 0.64, 0.884, 0.936, 0.399, 0.485, true, 0.019);
      }
    }
  return d;
}
