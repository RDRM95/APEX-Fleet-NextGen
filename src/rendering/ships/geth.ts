import * as THREE from 'three';
import { at, taperedTube, zCylinder } from '../geometry';
import { assemble, newParts, type Parts } from './alliance';
import { buildFighter, type FighterSpec } from './fighterKit';
import { loft, loftSurface, loftWidth, type LoftStation } from './loft';
import type { BuiltShip } from './types';

/**
 * Geth hull family. Original machine-organic shell construction, recessed eyes and low forward pods.
 * The dreadnought has a heavy mantle, the cruiser a split cheek and aft saddle, and the frigate a slim remora profile. The fighter is the project's own. Pale blue-white lights throughout. Original procedural models.
 */

const GLOW = 0xe8f0ff;

/**
 * Geth dreadnought, about 1.1 km. Rebuilt on 3 Dec 2026 against the owner's reference atlas (the views are listed
 * in `docs/apex/REFERENCE_ATLAS_2026-12-03.md`); it had been the cruiser's ribbed tube with a ring round it, which
 * the references do not show.
 *
 * A broad, dark carapace in three overlapping shells, humped a third of the way back, over a deeper black belly;
 * a long raised spine shell between two lit troughs; a crescent brow over a blunt forehead; the main gun in a
 * wedge-shaped pod slung forward and below on a neck; a flat tail that narrows to a point and carries three round
 * wells on its back; hooked claws under the belly. Sizes are in shares of the length, +z the bow.
 */
export function buildGethDreadnought(): BuiltShip {
  return gethCarapace(11, 'geth_dreadnought', 0xa8c4ff, { belly: 20, shell: 24, tail: 20, well: 16, spine: 14, trough: 10, tube: 14, backLights: 6, flankLights: 9, claws: 2 });
}

/**
 * Geth cruiser, about 520 m. The owner's references show the cruiser as the same design as the dreadnought (which
 * in the games is this hull enlarged): the humped carapace, the gun pod slung below the bow, the wells in a flat
 * tail. It had been a ribbed tube with a hooded head between mandibles. The AU cruiser now uses reduced forward armour, an aft saddle and split cheeks, with
 * one pair of claws and pale plating instead of duplicating the dreadnought silhouette.
 */
export function buildGethCruiser(): BuiltShip {
  return gethCarapace(5.2, 'geth', GLOW, { belly: 12, shell: 14, tail: 12, well: 8, spine: 8, trough: 6, tube: 8, backLights: 3, flankLights: 5, claws: 1, cruiser: true });
}

/** How finely a carapace hull is drawn: faces round each loft, and how many lights and claws it carries. */
interface CarapaceDetail { belly: number; shell: number; tail: number; well: number; spine: number; trough: number; tube: number; backLights: number; flankLights: number; claws: 1 | 2; cruiser?: boolean }

function gethCarapace(L: number, palette: string, glow: number, d: CarapaceDetail): BuiltShip {
  const parts = newParts();
  const add = (layer: keyof Parts, ...gs: THREE.BufferGeometry[]): void => { for (const g of gs) parts[layer].push(g.scale(L, L, L)); };
  const tube = (points: [number, number, number][], radius: (t: number) => number, sides = 6): THREE.BufferGeometry =>
    taperedTube(new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), radius, d.tube, sides);
  const P = 2.6;
  // The belly: what shows below and between the shells.
  const belly: LoftStation[] = [
    { z: 0.305, w: 0.05, top: 0.03, bottom: 0.03, y: -0.03 }, { z: 0.27, w: 0.098, top: 0.05, bottom: 0.05, y: -0.034 }, { z: 0.16, w: 0.122, top: 0.06, bottom: 0.062, y: -0.036 },
    { z: 0.02, w: 0.124, top: 0.06, bottom: 0.07, y: -0.036 }, { z: -0.1, w: 0.106, top: 0.05, bottom: 0.068, y: -0.036 }, { z: -0.2, w: 0.086, top: 0.03, bottom: 0.05, y: -0.04 },
    { z: -0.26, w: 0.05, top: 0.016, bottom: 0.03, y: -0.044 },
  ];
  add('hullDark', loft(belly, { sides: d.belly, power: P }));
  // Three shells, each lapping over the one behind: the step and the dark gap under it are the segment lines.
  const fore: LoftStation[] = [
    { z: 0.325, w: 0.04, top: 0.02, bottom: 0.03, y: -0.004 }, { z: 0.31, w: 0.088, top: 0.04, bottom: 0.044, y: -0.002 }, { z: 0.27, w: 0.122, top: 0.058, bottom: 0.05, y: 0.002 },
    { z: 0.2, w: 0.138, top: 0.07, bottom: 0.05, y: 0.008 }, { z: 0.145, w: 0.143, top: 0.076, bottom: 0.048, y: 0.012 },
  ];
  const mid: LoftStation[] = [
    { z: 0.165, w: 0.134, top: 0.068, bottom: 0.044, y: 0.012 }, { z: 0.1, w: 0.138, top: 0.072, bottom: 0.044, y: 0.012 }, { z: 0.02, w: 0.137, top: 0.066, bottom: 0.042, y: 0.008 },
    { z: -0.035, w: 0.132, top: 0.06, bottom: 0.04, y: 0.004 },
  ];
  const aft: LoftStation[] = [
    { z: -0.015, w: 0.124, top: 0.052, bottom: 0.036, y: 0.004 }, { z: -0.08, w: 0.118, top: 0.046, bottom: 0.036, y: -0.004 }, { z: -0.15, w: 0.104, top: 0.036, bottom: 0.034, y: -0.014 },
    { z: -0.195, w: 0.092, top: 0.03, bottom: 0.03, y: -0.02 },
  ];
  // The cruiser uses a thinner forehead and a broad aft saddle, not a small dreadnought.
  if (d.cruiser) {
    for (const st of fore) { st.w *= 0.83; st.top *= 0.84; }
    for (const st of mid) { st.w *= 0.89; st.top *= 0.91; }
    for (const st of aft) { st.w *= 1.16; st.top *= 0.76; }
  }
  for (const shell of [fore, mid, aft]) add('hull', loft(shell, { sides: d.shell, power: P }));
  // The tail: flat, swelling a little abaft the waist, then narrowing to a point that droops.
  const tail: LoftStation[] = [
    { z: -0.17, w: 0.08, top: 0.024, bottom: 0.028, y: -0.03 }, { z: -0.215, w: 0.1, top: 0.024, bottom: 0.03, y: -0.034 }, { z: -0.28, w: 0.108, top: 0.022, bottom: 0.028, y: -0.04 },
    { z: -0.36, w: 0.092, top: 0.018, bottom: 0.022, y: -0.05 }, { z: -0.44, w: 0.056, top: 0.012, bottom: 0.016, y: -0.062 }, { z: -0.487, w: 0.022, top: 0.006, bottom: 0.008, y: -0.07 },
    { z: -0.5, w: 0, top: 0, y: -0.073 },
  ];
  add('hull', loft(tail, { sides: d.tail, power: 3 }));
  // Three wells in the tail's back: a raised rim and a black floor.
  for (const [x, z, r] of [[0.05, -0.265, 0.03], [-0.05, -0.265, 0.03], [0, -0.355, 0.027]] as const) {
    const y = loftSurface(tail, x, z, 3);
    add('hull', at(new THREE.TorusGeometry(r, r * 0.26, d.well > 12 ? 6 : 5, d.well).rotateX(Math.PI / 2), x, y - r * 0.05, z));
    add('hullDark', at(new THREE.CylinderGeometry(r * 0.9, r * 0.9, r * 0.3, d.well), x, y - r * 0.02, z));
    add('windows', at(new THREE.CylinderGeometry(r * 0.16, r * 0.16, r * 0.32, 8), x, y - r * 0.015, z));
  }
  // The spine shell down the back, and the troughs of lights either side of it.
  const within = (shell: readonly LoftStation[], x: number, z: number): number => (z <= shell[0].z && z >= shell[shell.length - 1].z ? loftSurface(shell, x, z, P) : -1);
  const top = (x: number, z: number): number => Math.max(within(fore, x, z), within(mid, x, z), within(aft, x, z));
  const spine: LoftStation[] = [];
  for (const [z, w] of [[0.285, 0], [0.25, 0.018], [0.17, 0.036], [0.06, 0.042], [-0.04, 0.036], [-0.12, 0.022], [-0.165, 0]] as const) {
    spine.push({ z, w, top: w > 0 ? 0.014 + w * 0.2 : 0, bottom: 0.012, y: top(0, z) - 0.004 });
  }
  add('accent', loft(spine, { sides: d.spine, power: 2.4 }));
  for (const side of [-1, 1] as const) {
    const trough: LoftStation[] = [];
    for (const [z, w] of [[0.215, 0], [0.19, 0.012], [0.1, 0.018], [0.02, 0.016], [-0.02, 0]] as const) {
      const x = side * 0.066;
      trough.push({ z, w, top: 0.003, bottom: 0.006, x, y: top(x, z) });
    }
    add('hullDark', loft(trough, { sides: d.trough, power: 4 }));
    for (let i = 0; i < d.backLights; i++) { const z = 0.18 - i * (0.204 / d.backLights), x = side * (0.066 + (i % 2 ? 0.006 : -0.006)); add('windows', at(new THREE.BoxGeometry(0.005, 0.002, 0.012), x, top(side * 0.066, z) + 0.0036, z)); }
    // Lights in the gap between shells and belly, and under the forehead.
    for (let i = 0; i < d.flankLights; i++) { const z = 0.25 - i * (0.45 / d.flankLights); add('windows', at(new THREE.BoxGeometry(0.003, 0.004, 0.014), side * (loftWidth(belly, z) * 0.985), -0.04 + (i % 3) * 0.005, z)); }
    // Dark laps under each shell's after edge.
    for (const [shell, z] of [[fore, 0.147], [mid, -0.033]] as const) {
      const rim: [number, number, number][] = [];
      for (let i = 0; i <= 6; i++) { const x = side * loftWidth(shell, z) * (0.12 + 0.86 * i / 6); rim.push([x, loftSurface(shell, x, z, P) - 0.004, z - 0.004]); }
      add('hullDark', tube(rim, () => 0.006, 5));
    }
    // Claws under the belly: two pairs, hooked forward.
    for (const [z, reach] of ([[0.06, 0.05], [-0.01, 0.042]] as const).slice(0, d.claws)) {
      add('hullDark', tube([[side * 0.06, -0.085, z], [side * 0.075, -0.115, z + 0.012], [side * 0.07, -0.085 - reach, z + 0.04], [side * 0.058, -0.094 - reach, z + 0.06]], (t) => 0.0085 * (1 - 0.8 * t) + 0.0012));
    }
    // Flank plates on the tail and stub fins at its waist.
    add('hull', at(loft([{ z: -0.2, w: 0.004, top: 0.014, bottom: 0.016 }, { z: -0.3, w: 0.006, top: 0.012, bottom: 0.016 }, { z: -0.4, w: 0.003, top: 0.007, bottom: 0.01 }], { section: 'chamfer' }), 0, 0, 0)
      .applyMatrix4(new THREE.Matrix4().makeTranslation(side * 0.1, -0.042, 0)));
  }
  if (d.cruiser) {
    // The shell's deeply recessed cheeks continue into a pair of aft-biased fins.
    for (const side of [-1,1]) {
      add('hull', loft([
        {z:.245,w:.006,top:.009,bottom:.012,x:side*.085,y:-.005},
        {z:.12,w:.018,top:.025,bottom:.025,x:side*.109,y:-.006},
        {z:-.045,w:.025,top:.023,bottom:.025,x:side*.122,y:-.01},
        {z:-.18,w:.018,top:.012,bottom:.018,x:side*.131,y:-.025},
        {z:-.255,w:.005,top:.004,bottom:.006,x:side*.121,y:-.039},
      ], {sides:8,power:2.15}));
      add('hullDark', loft([
        {z:.15,w:.004,top:.006,bottom:.004,x:side*.108,y:.014},
        {z:.02,w:.006,top:.006,bottom:.005,x:side*.126,y:.014},
        {z:-.14,w:.004,top:.004,bottom:.004,x:side*.133,y:-.009},
      ],{sides:6,power:2.6}));
    }
  }
  // The crescent brow over the forehead, its horns hooked forward.
  add('hull', tube([[-0.085, 0.03, 0.305], [-0.078, 0.056, 0.268], [-0.04, 0.078, 0.246], [0, 0.086, 0.24], [0.04, 0.078, 0.246], [0.078, 0.056, 0.268], [0.085, 0.03, 0.305]], (t) => 0.004 + 0.009 * Math.sin(Math.PI * t), 7));
  // Neck and gun pod, slung forward and below.
  add('hullDark', loft([
    { z: 0.29, w: 0.03, top: 0.02, bottom: 0.02, y: -0.022 }, { z: 0.33, w: 0.024, top: 0.016, bottom: 0.016, y: -0.03 }, { z: 0.37, w: 0.024, top: 0.014, bottom: 0.016, y: -0.048 },
  ], { sides: 10 }));
  for (const z of [0.318, 0.334, 0.35]) add('accent', loft([{ z: z - 0.004, w: 0.028, top: 0.019, bottom: 0.019, y: -0.028 - (z - 0.318) * 0.45 }, { z: z + 0.004, w: 0.028, top: 0.019, bottom: 0.019, y: -0.03 - (z - 0.318) * 0.45 }], { sides: 10 }));
  add('hull', loft([
    { z: 0.352, w: 0.04, top: 0.03, bottom: 0.03, y: -0.058 }, { z: 0.372, w: 0.05, top: 0.036, bottom: 0.036, y: -0.06 }, { z: 0.43, w: 0.046, top: 0.028, bottom: 0.034, y: -0.068 },
    { z: 0.475, w: 0.03, top: 0.014, bottom: 0.024, y: -0.082 }, { z: 0.5, w: 0.01, top: 0.004, bottom: 0.008, y: -0.094 },
  ], { section: 'chamfer', chamfer: 0.36 }));
  // The slot in the pod's upper face, the bore in it, and its sensor.
  add('hullDark', at(new THREE.BoxGeometry(0.034, 0.012, 0.07).rotateX(0.3), 0, -0.05, 0.445));
  for (const x of [-0.022, 0, 0.022]) for (const z of [0.385, 0.405]) add('hullDark', at(new THREE.BoxGeometry(0.011, 0.004, 0.011), x, -0.0235 - (z - 0.372) * 0.14, z));
  add('windows', at(new THREE.BoxGeometry(0.02, 0.003, 0.004), 0, -0.047, 0.418));
  const muzzle = new THREE.Vector3(0, -0.074 * L, 0.488 * L);
  add('hullDark', at(zCylinder(0.007, 0.009, 0.06, 10), 0, -0.074, 0.458));
  // Drives: three under the tail's after edge.
  const nodes = [new THREE.Vector3(0, -0.07 * L, -0.462 * L), new THREE.Vector3(0.062 * L, -0.06 * L, -0.38 * L), new THREE.Vector3(-0.062 * L, -0.06 * L, -0.38 * L)];
  for (const n of nodes) {
    const x = n.x / L, y = n.y / L, z = n.z / L;
    add('hullDark', at(zCylinder(0.014, 0.017, 0.05, 10), x, y, z + 0.028));
    add('engine', at(zCylinder(0.011, 0.009, 0.004, 10), x, y, z + 0.004));
  }
  return assemble(parts, palette, nodes, L, muzzle, glow);
}

/**
 * Geth frigate, about 150 m. A slender remora-style escort with aft fins in the fewest faces
 * (5 Dec 2026: the owner asked for every hull in its template's likeness): one humped shell with two dark laps
 * across it where the larger ships' shells overlap, over a black belly; the gun pod slung below the bow on a neck;
 * a flat tail with two wells; two drives under it. It had been a ribbed tube with a hooded head between mandibles.
 */
export function buildGethFrigate(): BuiltShip {
  const L = 1.5, P = 2.6;
  const parts = newParts();
  const add = (layer: keyof Parts, ...gs: THREE.BufferGeometry[]): void => { for (const g of gs) parts[layer].push(g.scale(L, L, L)); };
  add('hullDark', loft([
    { z: 0.3, w: 0.05, top: 0.03, bottom: 0.03, y: -0.03 }, { z: 0.16, w: 0.091, top: 0.045, bottom: 0.048, y: -0.036 }, { z: -0.1, w: 0.087, top: 0.04, bottom: 0.048, y: -0.036 },
    { z: -0.26, w: 0.05, top: 0.016, bottom: 0.03, y: -0.044 },
  ], { sides: 8, power: P }));
  const shell: LoftStation[] = [
    { z: 0.325, w: 0.04, top: 0.02, bottom: 0.03, y: -0.004 }, { z: 0.27, w: 0.122, top: 0.058, bottom: 0.05, y: 0.002 }, { z: 0.145, w: 0.143, top: 0.076, bottom: 0.048, y: 0.012 },
    { z: 0.02, w: 0.137, top: 0.066, bottom: 0.042, y: 0.008 }, { z: -0.08, w: 0.118, top: 0.046, bottom: 0.036, y: -0.004 }, { z: -0.195, w: 0.092, top: 0.03, bottom: 0.03, y: -0.02 },
  ];
  for (const st of shell) { st.w *= .78; st.top *= .76; }
  add('hull', loft(shell, { sides: 10, power: P }));
  // The laps: dark bands across the back where the larger ships' shells overlap.
  for (const z of [0.14, -0.03]) {
    const w = loftWidth(shell, z), top = loftSurface(shell, 0, z, P), y = top - 0.03;
    add('hullDark', loft([{ z: z - 0.006, w: w + 0.0015, top: 0.0315, bottom: 0.004, y }, { z: z + 0.006, w: w + 0.0015, top: 0.0315, bottom: 0.004, y }], { sides: 10, power: P }));
  }
  // The spine shell down the back, as the larger ships carry.
  add('accent', loft(([[0.25, 0], [0.17, 0.03], [-0.02, 0.032], [-0.15, 0]] as const).map(([z, w]) => ({ z, w, top: w > 0 ? 0.018 : 0, bottom: 0.008, y: loftSurface(shell, 0, z, P) - 0.006 })), { sides: 6, power: 2.4 }));
  const tail: LoftStation[] = [
    { z: -0.17, w: 0.08, top: 0.024, bottom: 0.028, y: -0.03 }, { z: -0.28, w: 0.108, top: 0.022, bottom: 0.028, y: -0.04 }, { z: -0.44, w: 0.056, top: 0.012, bottom: 0.016, y: -0.062 },
    { z: -0.5, w: 0, top: 0, y: -0.073 },
  ];
  add('hull', loft(tail, { sides: 8, power: 3 }));
  for (const side of [-1, 1]) {
    // A well in the tail's back: a raised rim, a black floor, a light at its centre.
    const x = side * 0.05, z = -0.265, r = 0.03, y = loftSurface(tail, x, z, 3);
    add('hull', at(new THREE.TorusGeometry(r, r * 0.26, 4, 8).rotateX(Math.PI / 2), x, y - r * 0.05, z));
    add('hullDark', at(new THREE.CylinderGeometry(r * 0.9, r * 0.9, r * 0.3, 8), x, y - r * 0.02, z));
    add('windows', at(new THREE.CylinderGeometry(r * 0.18, r * 0.18, r * 0.32, 6), x, y - r * 0.015, z));
    // Lights in the gap between shell and belly.
    for (const lz of [0.2, 0.08, -0.04]) add('windows', at(new THREE.BoxGeometry(0.004, 0.006, 0.02), side * (loftWidth(shell, lz) * 0.9), -0.042, lz));
  }
  // Thin raised swept fins form the remora's unmistakable forked stern.
  for (const side of [-1,1]) {
    add('hull', loft([
      {z:.025,w:.006,top:.005,bottom:.008,x:side*.076,y:-.016},
      {z:-.10,w:.012,top:.012,bottom:.013,x:side*.109,y:-.018},
      {z:-.28,w:.02,top:.015,bottom:.017,x:side*.128,y:-.031},
      {z:-.438,w:.004,top:.006,bottom:.007,x:side*.147,y:-.045},
    ],{sides:6,power:2.2}));
    add('hullDark',loft([
      {z:-.10,w:.006,top:.003,bottom:.003,x:side*.103,y:-.006},
      {z:-.28,w:.009,top:.003,bottom:.003,x:side*.127,y:-.016},
      {z:-.42,w:.003,top:.002,bottom:.002,x:side*.144,y:-.039},
    ],{sides:6}));
  }
  // Neck and gun pod, slung forward and below; the bore ends at the muzzle.
  add('hullDark', loft([{ z: 0.29, w: 0.03, top: 0.02, bottom: 0.02, y: -0.022 }, { z: 0.33, w: 0.024, top: 0.016, bottom: 0.016, y: -0.03 }, { z: 0.37, w: 0.024, top: 0.014, bottom: 0.016, y: -0.048 }], { sides: 6 }));
  add('hull', loft([
    { z: 0.352, w: 0.04, top: 0.03, bottom: 0.03, y: -0.058 }, { z: 0.372, w: 0.05, top: 0.036, bottom: 0.036, y: -0.06 }, { z: 0.43, w: 0.046, top: 0.028, bottom: 0.034, y: -0.068 },
    { z: 0.475, w: 0.03, top: 0.014, bottom: 0.024, y: -0.082 }, { z: 0.5, w: 0.01, top: 0.004, bottom: 0.008, y: -0.094 },
  ], { section: 'chamfer', chamfer: 0.36 }));
  add('hullDark', at(new THREE.BoxGeometry(0.034, 0.012, 0.07).rotateX(0.3), 0, -0.05, 0.445));
  add('windows', at(new THREE.BoxGeometry(0.02, 0.004, 0.005), 0, -0.047, 0.418));
  add('hullDark', at(zCylinder(0.007, 0.009, 0.06, 6), 0, -0.074, 0.458));
  const muzzle = new THREE.Vector3(0, -0.074 * L, 0.488 * L);
  const nodes = [new THREE.Vector3(0.062 * L, -0.06 * L, -0.38 * L), new THREE.Vector3(-0.062 * L, -0.06 * L, -0.38 * L)];
  for (const n of nodes) {
    add('hullDark', at(zCylinder(0.016, 0.02, 0.05, 8), n.x / L, n.y / L, n.z / L + 0.028));
    add('engine', at(zCylinder(0.013, 0.011, 0.004, 8), n.x / L, n.y / L, n.z / L + 0.004));
  }
  return assemble(parts, 'geth', nodes, L, muzzle, GLOW);
}

/** Geth fighter: no pilot, so no canopy. A sensor lens in a bulbous body between two forward-swept mandibles. */
export const GETH_FIGHTER: FighterSpec = {
  faction: 'geth', length: 0.32, glowColor: GLOW,
  body: { width: 0.16, height: 0.14, sides: 8, eye: true },
  wing: { span: 0.3, root: 0.16, tip: 0.04, sweep: -0.3, z: -0.12, rise: -0.06 },
  tipPods: { radius: 0.02, length: 0.14 },
  engines: { count: 1, x: 0, radius: 0.06, length: 0.16 },
};
export function buildGethFighter(): BuiltShip {
  return buildFighter(GETH_FIGHTER);
}

