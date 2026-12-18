import * as T from 'three';
import type { BuiltShip } from '../ships/types';
import type { RefitKit } from './kit';

/**
 * Find long, unbroken runs on an existing panel. Intersect several
 * longitudinal sections with the skin in model space. Reject gaps, steps,
 * paint flashes and the edges of swept wings. Shorter hulls have fewer ports.
 */
export function serviceRuns(ship: BuiltShip, k: RefitKit, fighter: boolean) {
  const L = ship.lengthUnits;
  const limit = new T.Box3().setFromObject(ship.group, true);
  const centre = limit.getCenter(new T.Vector3()),
    span = limit.getSize(new T.Vector3());
  const dark = 0x111c2a,
    steel = 0x576579;
  const lamp = ship.glowColor;
  const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const runs = Math.min(78, Math.max(22, Math.round(L * 6)));
  const step = (span.z * 0.75) / runs;
  const at = limit.min.z + 0.117 * span.z;
  const inverse = ship.group.matrixWorld.clone().invert();
  const colour = new T.Color(lamp).lerp(new T.Color(0xf3fcff), 0.39).getHex();
  // On either side project in X. For deck bands project from above.
  const stripes = [-1, 1].flatMap((side) =>
    [
      { side, deck: false, cut: centre.y + 0.07 * span.y },
      { side, deck: true, cut: centre.x + side * 0.181 * span.x },
    ].map((stripe) => ({
      ...stripe,
      hits: new Float64Array(runs + 1).fill(-Infinity),
      skin: new Uint8Array(runs + 1),
    })),
  );
  ship.group.traverseVisible((o) => {
    const mesh = o as T.Mesh;
    if (!mesh.isMesh) return;
    const geom = mesh.geometry,
      p = geom.getAttribute('position'),
      idx = geom.index;
    const count = idx?.count ?? p.count;
    const surface = /^(hull|hullDark|body|armor|armour|plates|shell)/i.test(mesh.name);
    for (let i = 0; i < count; i += 3) {
      for (let j = 0; j < 3; j++)
        v[j].fromBufferAttribute(p, idx ? idx.getX(i + j) : i + j).applyMatrix4(mesh.matrixWorld);
      const [a, b, c] = v;
      const lo = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - at) / step));
      const hi = Math.min(runs, Math.floor((Math.max(a.z, b.z, c.z) - at) / step));
      if (lo > hi) continue;
      for (const line of stripes) {
        const { side, deck, cut, hits, skin } = line;
        const axis = deck ? 'x' : 'y',
          depth = deck ? 'y' : 'x',
          sign = deck ? 1 : side;
        const a0 = a[axis],
          b0 = b[axis],
          c0 = c[axis];
        if (cut < Math.min(a0, b0, c0) || cut > Math.max(a0, b0, c0)) continue;
        const ux = b0 - a0,
          uy = b.z - a.z,
          vx = c0 - a0,
          vy = c.z - a.z,
          den = ux * vy - uy * vx;
        if (Math.abs(den) < 1e-12) continue;
        for (let j = lo; j <= hi; j++) {
          const y = at + j * step - a.z;
          const u = ((cut - a0) * vy - vx * y) / den,
            w = (ux * y - uy * (cut - a0)) / den;
          if (u < -0.0001 || w < -0.0001 || u + w > 1.0001) continue;
          const z = sign * (a[depth] + u * (b[depth] - a[depth]) + w * (c[depth] - a[depth]));
          if (z > hits[j]) {
            hits[j] = z;
            skin[j] = +surface;
          }
        }
      }
    }
  });
  const depth = Math.min(0.011, L * 0.0027),
    thick = Math.min(0.059, L * 0.011, span.y * 0.084);
  for (const { side, deck, cut, hits, skin } of stripes) {
    for (let i = 1; i < runs - 1; i++) {
      if (!skin[i] || !skin[i + 1] || !skin[i - 1]) continue;
      const dz = hits[i + 1] - hits[i];
      if (Math.abs(dz) > step * 0.36 || Math.abs(hits[i - 1] - hits[i] + dz) > step * 0.12) continue;
      const slope = Math.atan2(dz, step);
      const z = at + (i + 0.5) * step;
      const length = Math.hypot(step, dz);
      const plate = (col: number, x: number, y: number, len: number, width: number, elev: number, lit = false) => {
        const pos = 0.5 * (hits[i] + hits[i + 1]) + depth * elev;
        const g = new T.BoxGeometry(deck ? width : depth, deck ? depth : width, len);
        g.translate(deck ? x : 0, deck ? 0 : x, y);
        if (deck) g.rotateX(-slope).translate(cut, pos, z);
        else g.rotateY(side * slope).translate(side * pos, cut, z);
        k.part(g.applyMatrix4(inverse), col, lit);
      };
      if (deck) {
        // Dorsal inspection covers in short banks of three, with a cool edge
        // on the hinge. Leave open breaks between successive banks.
        if (i % 10 >= 4) continue;
        plate(steel, 0, 0, length * 0.88, thick * 1.1, 0.1);
        plate(dark, 0, 0, length * 0.74, thick * 0.79, 0.2);
        for (let fin = -1; fin <= 1; fin++)
          plate(0x707985, 0, fin * length * 0.214, length * 0.067, thick * 0.7, 0.29);
        if (i % 10 === 2) plate(lamp, thick * 0.63 * side, 0, length * 0.49, thick * 0.13, 0.4, true);
      } else {
        if (i % 19 === 0 || i % 19 === 1) continue;
        plate(steel, 0, 0, length * 0.993, thick, 0.06);
        plate(dark, 0, 0, length * 0.98, thick * 0.67, 0.18);
        if (fighter) continue;
        for (const j of [-1, 0, 1]) {
          if ((i * 7 + j + 1) % 5 === 0) continue;
          plate(
            (i + j) % 8 === 1 ? 0xffce86 : colour,
            0,
            j * length * 0.28,
            length * 0.12,
            thick * 0.18,
            0.25,
            true,
          );
        }
      }
    }
  }
}
