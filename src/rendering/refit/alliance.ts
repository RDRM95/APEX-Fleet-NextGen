import * as THREE from 'three';
import type { BuiltShip } from '../ships/types';
import type { RefitKit } from './kit';

/**
 * Alliance yard, line series. Coordinates are thousandths of the individual
 * hull's length, measured on the existing slabs in ships/humanLine.ts.
 * +Z is forward. Attach details in the local frame of the plate they sit on,
 * including the different deck angles of the cruiser and capital keels.
 */
type Point = readonly [number, number, number];
type Surface = (across: number, z: number, relief: number) => Point;
type Section = readonly (readonly [number, number])[];
const soot = 0x0b1422,
  seam = 0x1b293a,
  steel = 0x45576d,
  alloy = 0x788a9b;
const frost = 0xa3b2c2,
  snow = 0xd6e0e5,
  blue = 0x2155a0,
  navy = 0x133469;
const water = 0x194862,
  ice = 0x68d4f6,
  white = 0xb8e6fb,
  gold = 0xffb762;

function sample(rows: Section, z: number): number {
  let i = 0;
  while (i < rows.length - 2 && z > rows[i + 1][0]) i++;
  const [z0, a] = rows[i],
    [z1, b] = rows[i + 1];
  return a + ((b - a) * (z - z0)) / (z1 - z0);
}

const deck =
  (profile: Section): Surface =>
  (x, z, h) => [x, sample(profile, z) + h, z];
const flank =
  (side: number, profile: Section): Surface =>
  (y, z, h) => [side * (sample(profile, z) + h), y, z];
const flat =
  (y: number): Surface =>
  (x, z, h) => [x, y + h, z];

// Keep the local drawings as plates and small faces, then hand a single
// non-indexed buffer per pigment to the parent kit. No mesh per porthole.
class Relief {
  private groups = new Map<number, number[]>();

  private sheet(s: Surface, colour: number, outline: Point[], lit = false) {
    const key = colour + (lit ? 0x1000000 : 0);
    let out = this.groups.get(key);
    if (!out) this.groups.set(key, (out = []));
    const p = outline.map(([x, z, h]) => s(x, z, h));
    const [a, b, c] = p;
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    // Positive relief is outward on both mirrored sides, above and below.
    const [u, v, h] = outline[0],
      test = s(u, v, h + 1);
    const flip = nx * (test[0] - a[0]) + ny * (test[1] - a[1]) < 0;
    for (let i = 1; i < p.length - 1; i++) {
      const q = p[i],
        r = p[i + 1];
      if (flip) out.push(...a, ...r, ...q);
      else out.push(...a, ...q, ...r);
    }
  }

  // A flat decal, vitreous strip or inset liner. Skew moves the far edge
  // along the ship; its four corners still lie on the chosen face.
  strip(s: Surface, c: number, a: number, b: number, from: number, to: number, h: number, skew = 0, lit = false) {
    this.sheet(
      s,
      c,
      [
        [a, from, h],
        [b, from + skew, h],
        [b, to + skew, h],
        [a, to, h],
      ],
      lit,
    );
  }

  panel(s: Surface, c: number, a: number, b: number, from: number, to: number, h: number, base = -0.15) {
    const edge = Math.min((b - a) * 0.2, (to - from) * 0.18);
    const bevel = Math.min((h - base) * 0.68, edge * 0.78);
    const ring = (i: number, y: number): Point[] => [
      [a + i, from + edge, y],
      [a + edge, from + i, y],
      [b - edge, from + i, y],
      [b - i, from + edge, y],
      [b - i, to - edge, y],
      [b - edge, to - i, y],
      [a + edge, to - i, y],
      [a + i, to - edge, y],
    ];
    const low = ring(0, base),
      top = ring(bevel, h);
    this.sheet(s, c, top);
    for (let j = 0; j < 8; j++) {
      const n = (j + 1) % 8;
      this.sheet(s, c, [low[j], low[n], top[n], top[j]]);
    }
  }

  // Graphite surrounds stand just proud of the original lit ports. An
  // interrupted inner line and short panes keep the outer runs legible.
  gallery(s: Surface, y: number, start: number, end: number, h = 2.6, height = 7.6, pitch = 7) {
    const b = height / 2,
      margin = Math.min(3, (end - start) * 0.08);
    this.panel(s, steel, y - b - 0.8, y + b + 0.8, start - 1, end + 1, h - 0.38);
    this.panel(s, soot, y - b, y + b, start, end, h, h - 0.46);
    this.strip(s, water, y - b * 0.67, y + b * 0.42, start + margin, end - margin, h + 0.12);
    this.strip(s, seam, y - b * 0.53, y + b * 0.26, start + margin, end - margin, h + 0.23);
    const count = Math.floor((end - start - margin * 2) / pitch);
    const step = (end - start - margin * 2) / count;
    for (let i = 0; i < count; i++) {
      const z = start + margin + i * step;
      this.strip(s, soot, y - b * 0.72, y + b * 0.63, z, z + 0.72, h + 0.36);
      if (i % 11 === 5 || i % 17 === 8) continue;
      const colour = i % 13 === 3 ? gold : i % 5 === 0 ? white : ice;
      this.strip(s, colour, y - b * 0.34, y + b * 0.18, z + step * 0.22, z + step * 0.77, h + 0.52, 0, true);
    }
  }

  exchanger(s: Surface, x: number, width: number, start: number, end: number, h: number, n: number) {
    const a = x - width / 2,
      b = x + width / 2;
    this.panel(s, steel, a - 1, b + 1, start - 1, end + 1, h);
    this.strip(s, soot, a, b, start, end, h + 0.18);
    const span = (end - start - 4) / n;
    for (let j = 0; j < n; j++) {
      const z = start + 2 + span * j;
      this.strip(s, alloy, a + 0.8, b - 0.8, z, z + span * 0.56, h + 0.36);
      this.strip(s, frost, a + 1, b - 1, z, z + span * 0.13, h + 0.53);
      this.strip(s, steel, a + 1, b - 1, z + span * 0.31, z + span * 0.58, h + 0.54);
    }
  }

  // A deeply framed bay, shutters, tracer strips and pairs of amber beacons.
  bay(s: Surface, y: number, start: number, end: number, height: number, h: number) {
    const a = y - height / 2,
      b = y + height / 2;
    this.panel(s, alloy, a - 1, b + 1, start - 2, end + 2, h - 0.82);
    this.panel(s, seam, a, b, start, end, h, h - 1);
    this.strip(s, soot, a + 1, b - 1, start + 2, end - 2, h + 0.18);
    const step = (end - start - 14) / 8;
    for (let i = 0; i < 8; i++) {
      const z = start + 7 + i * step;
      this.strip(s, i === 3 || i === 4 ? water : seam, a + 2, b - 2, z + 0.6, z + step - 0.6, h + 0.35);
    }
    for (const u of [a + 2, b - 3]) {
      this.strip(s, ice, u, u + 0.9, start + 9, end - 9, h + 0.51, 0, true);
      for (const z of [start + 4, end - 6]) this.strip(s, gold, u - 0.25, u + 1.25, z, z + 2, h + 0.56, 0, true);
    }
    this.strip(s, alloy, a + 2, b - 2, (start + end) / 2 - 0.5, (start + end) / 2 + 0.5, h + 0.48);
  }

  emit(k: RefitKit, unit: number, livery?: Map<number, number>) {
    for (const [key, batch] of this.groups) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(batch, 3));
      g.scale(unit, unit, unit);
      g.computeVertexNormals();
      const paint = key & 0xffffff;
      k.part(g, livery?.get(paint) ?? paint, key > 0xffffff);
    }
  }
}

function bowMark(r: Relief, s: Surface, wide: number, aft: number, fore: number) {
  // Flush sapphire stripe, silver key lines, swept chevron and three bars.
  for (const sign of [-1, 1]) {
    const half: Surface = (x, z, h) => s(sign * x, z, h);
    r.strip(half, navy, 0, wide, aft, fore, 0.44, -wide * 0.52);
    r.strip(half, blue, 1, wide - 1.4, aft + 1.3, fore - 1.4, 0.63, -wide * 0.52);
    r.strip(half, snow, 0, wide * 0.76, fore - wide * 1.7, fore - wide * 1.46, 0.89, -wide * 0.61);
    r.strip(half, snow, wide + 1.6, wide + 2.6, aft + 3, fore - wide, 0.62);
    for (let j = 0; j < 3; j++) {
      const z = aft + 8 + j * 4;
      r.strip(half, snow, 2, wide * 0.79, z, z + 1.7, 0.88, -2);
    }
  }
}

// Trim the existing ventral armour in place. Each panel has a different
// slope, so its service doors and runners share that panel's local datum.
function ventral(r: Relief, plates: readonly [number, number, number, number, number][]) {
  for (const [a, b, ya, yb, width] of plates) {
    const s: Surface = (x, z, h) => [x, ya + ((yb - ya) * (z - a)) / (b - a) - h, z];
    const middle = (a + b) / 2;
    r.bay(s, 0, a + 11, middle + 8, width * 0.68, 1.53);
    r.exchanger(s, 0, width * 0.52, middle + 17, b - 9, 1.28, 10);
    for (const sign of [-1, 1]) {
      const lane: Surface = (x, z, h) => s(sign * x, z, h);
      r.panel(lane, frost, width * 0.47, width * 0.74, a + 6, b - 7, 0.84);
      r.strip(lane, navy, width * 0.51, width * 0.63, a + 11, b - 15, 1.16, 2);
      for (let i = 0; i < 3; i++) {
        const z = b - 42 + i * 6;
        r.strip(lane, snow, width * 0.5, width * 0.67, z, z + 2, 1.46, 2);
      }
    }
  }
}

// References to the canted hull frames, not a second copy of their geometry.
function cant(side: number, root: number, y: number, angle: number) {
  const a = Math.cos(angle),
    b = Math.sin(angle);
  return (x: number, rise: number, z: number): Point => [
    side * (root + (x - root) * a + rise * b),
    y + rise * a - (x - root) * b,
    z,
  ];
}

function capital(r: Relief, omaha: boolean) {
  const fore = deck([
    [100, 76],
    [395, 71],
  ]);
  const back = flat(84);
  const beam = omaha ? 1.12 : 1;
  const width: Section = [
    [-440, 114],
    [-340, 132],
    [-220, 136],
    [-50, 128],
    [200, 98],
    [370, 68],
  ];
  const outer = (z: number) => 60 + beam * (sample(width, z) - 60);
  bowMark(r, fore, omaha ? 17 : 16, omaha ? 175 : 149, 365);
  ventral(r, [
    [-400, -250, -50.55, -53.27, 34],
    [-210, -20, -54, -51.11, 36],
    [20, 240, -48.67, -35.22, 28],
  ]);
  // Each cooling fin has a visible raised shoulder, even when the paint is
  // washed out on a sunward pass.
  const slots = omaha
    ? [
        [-355, -305],
        [-49, 9],
      ]
    : [
        [-292, -236],
        [-207, -150],
        [-126, -68],
      ];
  for (const [a, b] of slots) {
    const well =
      a < -300
        ? deck([
            [-475, 82],
            [-300, 84],
          ])
        : back;
    r.exchanger(well, 0, 10, a, b, 2.05, 12);
  }
  for (const side of [-1, 1]) {
    const cheek = flank(side, [
      [100, 40],
      [395, 30],
    ]);
    const wall = flank(
      side,
      omaha
        ? [
            [-220, 55],
            [100, 51],
          ]
        : [
            [-250, 44],
            [100, 40],
          ],
    );
    const upper: Surface = (x, z, h) => back(x * side, z, h);
    const prow: Surface = (x, z, h) => fore(x * side, z, h);
    // The white shoulder reveals bracket the service windows above the
    // existing blue flank flash. Keep Omaha's three belt seams visible.
    if (omaha) {
      for (const z of [-188, 10]) {
        const to = Math.min(z + 175, 92);
        r.gallery(wall, 58, z, to, 2.85, 5.6, 5.4);
        if (z > 0) r.gallery(wall, 35, z, to, 1.65, 5, 6.7);
      }
      r.bay(wall, 36, -187, -104, 12, 2.5);
      r.gallery(wall, 35, -96, -12, 1.65, 5, 6.7);
      const belt = flank(side, [
        [100, 51],
        [300, 44],
      ]);
      r.gallery(belt, 51, 111, 189, 1.45, 6, 5.3);
      r.gallery(belt, 51, 211, 289, 1.45, 6, 5.3);
      r.exchanger(belt, 39, 7, 114, 158, 1.25, 12);
      r.strip(belt, blue, 39, 44, 162, 270, 0.75, 8);
      for (let i = 0; i < 3; i++) r.strip(belt, snow, 39, 44, 171 + i * 5, 173 + i * 5, 1, 8);
    } else {
      for (const [a, b] of [
        [-239, -151],
        [-139, -17],
        [-6, 88],
      ])
        r.gallery(wall, 61.3, a, b, 2.85);
      r.gallery(wall, 32, -228, -158, 1.6, 7);
      r.bay(wall, 33, -142, -43, 16, 1.8);
      r.gallery(wall, 32, -30, 80, 1.65, 6);
    }
    // Two narrow silver lines follow the angle of the existing flank stripe.
    const stripe: Surface = (y, z, h) => [side * ((omaha ? 56.6 : 44) + h), y - 0.05 * (z + 40), z];
    for (let i = 0; i < 3; i++) r.strip(stripe, snow, 47, 53, -129 + 5 * i, -127 + 5 * i, 0.23, 3);
    if (!omaha) r.gallery(cheek, 30.7, 123, 231, 2.7);
    r.gallery(cheek, 30.7, omaha ? 301 : 243, 378, 2.7);
    r.panel(cheek, frost, 40, 58, 315, 354, 1.1);
    r.exchanger(cheek, 50, 10, 320, 347, 1.42, 8);
    r.strip(cheek, blue, 55, 63, omaha ? 305 : 116, omaha ? 317 : 302, 0.75, 8);
    if (!omaha) {
      r.panel(cheek, frost, 38, 51, 145, 233, 1.02);
      for (let j = 0; j < 12; j++) r.strip(cheek, steel, 40, 44, 149 + 6.7 * j, 151 + 6.7 * j, 1.3);
    }
    // The sight line along the upper blade stays open between the original
    // houses. Narrower equipment runs on the flanks of Omaha's taller island.
    if (!omaha) {
      for (const z of [-292, -188, -84]) {
        r.panel(upper, frost, 8, 26, z, z + 89, 1.24);
        r.exchanger(upper, 17, 11, z + 6, z + 58, 1.76, 11);
        r.strip(upper, blue, 10, 23, z + 64, z + 82, 1.51, -2);
      }
      r.gallery(
        flank(side, [
          [30, 14],
          [100, 14],
        ]),
        94,
        33,
        98,
        1.05,
        5,
        4.5,
      );
      r.strip(flat(104), frost, side * 2, side * 7, 53, 94, 0.68);
    } else {
      r.gallery(
        flank(side, [
          [-260, 32],
          [-95, 30],
        ]),
        92,
        -252,
        -105,
        1.28,
        5.5,
        4.8,
      );
      r.gallery(
        flank(side, [
          [-235, 21],
          [-130, 21],
        ]),
        106,
        -231,
        -134,
        1.15,
        4.7,
        4.6,
      );
      r.exchanger(upper, 17, 13, -47, 18, 1.12, 14);
      r.strip(upper, blue, 30, 42, -51, 27, 0.9, 4);
    }
    for (let j = 0; j < 4; j++) {
      const z = -334 + j * 83;
      r.strip(upper, blue, 41, 45, z, z + 70, 0.68, 4);
    }
    r.strip(prow, steel, 21, 23, 158, 325, 0.47, -4);
    for (let j = 0; j < 5; j++) r.strip(prow, frost, 24, 27, 166 + 23 * j, 186 + 23 * j, 0.56);
    // Segmented shoulder skin and flush identification bars on the nose.
    for (let j = 0; j < 3; j++) {
      const z = 363 + j * 6;
      r.strip(
        flank(side, [
          [362, 32],
          [388, 32],
        ]),
        snow,
        47,
        57,
        z,
        z + 2.3,
        0.27,
        5,
      );
    }
    const shoulder: Surface = (u, z, h) => [
      side *
        (sample(
          [
            [100, 40],
            [395, 30],
          ],
          z,
        ) -
          u +
          h),
      sample(
        [
          [100, 66.4],
          [395, 62.45],
        ],
        z,
      ) +
        u +
        h,
      z,
    ];
    for (let j = 0; j < 5; j++) {
      const z = 127 + j * 46;
      r.panel(shoulder, j % 3 === 1 ? alloy : frost, 1, 7, z, z + 43, 0.51);
      r.strip(shoulder, steel, 1, 5, z + 4, z + 5, 0.68);
    }
    // Lower keels. Match the original 0.17 rad roll about (60,-12),
    // leaving the pointed nose, stern and existing outermost edge untouched.
    const at = cant(side, 60, -12, 0.17);
    const floor: Surface = (x, z, h) => at(x, 12 + h, z);
    const flankPlate: Surface = (y, z, h) => at(outer(z) + h, y, z);
    const service: Surface = (x, z, h) => at(x, 18 + h, z);
    const mid = 60 + beam * 33;
    r.panel(service, steel, mid - 20, mid + 18, -364, -219, 1.28);
    r.exchanger(service, mid + 6, 15, -353, -273, 1.8, 16);
    r.exchanger(service, mid + 6, 15, -263, -228, 1.8, 7);
    r.panel(service, seam, mid - 17, mid - 5, -353, -231, 1.88);
    r.strip(service, alloy, mid - 14, mid - 11, -346, -239, 2.18);
    for (let j = 0; j < 4; j++)
      r.strip(service, j === 2 ? gold : ice, mid - 9, mid - 7, -344 + 28 * j, -336 + 28 * j, 2.15, 0, true);
    // Layered runners along the inboard seam frame the blue keel inlay.
    r.panel(floor, steel, 65, 76, -186, -57, 1.44);
    r.exchanger(floor, 70, 7, -174, -78, 1.93, 16);
    r.panel(floor, frost, 65, 74, -49, 83, 1.17);
    r.strip(floor, navy, 67, 70, -45, 78, 1.56);
    r.strip(floor, snow, 71, 72, -40, 69, 1.76);
    r.strip(floor, snow, mid - 5, mid + 9, -100, -96, 2.56, -5);
    r.strip(floor, snow, mid - 5, mid + 9, -91, -89, 2.56, -5);
    r.bay(flankPlate, -13, -168, -74, 18, 1.93);
    r.gallery(flankPlate, -26, -161, -79, 1.95, 5.2);
    r.gallery(flankPlate, -7, -36, 60, 2.95, 6);
    r.gallery(flankPlate, -12, 78, 184, 2.95, 5.7);
    r.gallery(flankPlate, -3, -336, -262, 1.53, 5.2);
    // Struts and illuminated couplings seen through the gap below the deck.
    const trunk = flank(side, [
      [-430, 62],
      [-100, 64],
      [260, 50],
    ]);
    for (let j = 0; j < 17; j++) {
      const z = -279 + 28 * j;
      r.panel(trunk, soot, 0.1, 13, z, z + 22, 0.65, -4.1);
      r.panel(trunk, steel, 0.8, 12.6, z + 1, z + 7, 1.58, -3.3);
      r.strip(trunk, j % 5 === 0 ? gold : ice, 5, 6.6, z + 10, z + 18, 1.04, 0, true);
    }
  }
}

function cruiser(r: Relief) {
  const prow = deck([
    [-20, 52],
    [170, 50],
  ]);
  const stern = deck([
    [-450, 66],
    [-320, 64],
  ]);
  bowMark(r, prow, 10, -10, 148);
  ventral(r, [
    [-400, -160, -48.5, -48.5, 30],
    [-100, 200, -47.5, -39, 26],
  ]);
  r.exchanger(stern, 0, 18, -428, -354, 1.7, 14);
  r.strip(stern, blue, -10, 10, -348, -331, 0.6, -3);
  const spine = flat(40);
  r.panel(spine, soot, -18, 18, -256, -54, 1.3);
  r.panel(spine, alloy, -3, 3, -246, -65, 2.15);
  const width: Section = [
    [-420, 134],
    [-300, 134],
    [-150, 124],
    [50, 100],
    [250, 68],
    [385, 45],
  ];
  const rise: Section = [
    [-420, 18],
    [-300, 18],
    [-150, 17],
    [50, 14],
    [250, 10],
    [385, 5],
  ];
  for (const side of [-1, 1]) {
    const upper = flank(side, [
      [-20, 25],
      [170, 22],
    ]);
    r.gallery(upper, 35.8, 0, 69, 4, 5.8);
    r.gallery(upper, 35.8, 108, 155, 5.1, 5.8);
    r.strip(upper, blue, 41, 43, 6, 68, 1.15, -3);
    const tail = flank(side, [
      [-450, 28],
      [-320, 28],
    ]);
    r.gallery(tail, 44, -439, -333, 2.85, 7);
    r.strip(tail, navy, 50, 55, -433, -358, 0.82, 7);
    r.exchanger(spine, side * 10, 10, -244, -142, 1.93, 17);
    r.exchanger(spine, side * 10, 10, -116, -64, 1.93, 9);
    const body = flank(side, [
      [-470, 30],
      [-200, 32],
      [200, 26],
      [360, 16],
    ]);
    for (const [a, b] of [
      [-391, -217],
      [-194, -58],
      [-42, 84],
      [102, 196],
    ]) {
      r.gallery(body, 8, a, b, 1.5, 6.8, 8);
      r.strip(body, blue, 15, 20, a, b - 8, 0.79, 5);
    }
    const at = cant(side, 38, -6, 0.23);
    const facet: Surface = (x, z, h) => at(x, sample(rise, z) + h, z);
    const wall: Surface = (y, z, h) => at(sample(width, z) + h, y, z);
    r.panel(facet, frost, 46, 80, -342, -228, 1.28);
    r.exchanger(facet, 63, 18, -332, -249, 1.69, 14);
    r.panel(facet, alloy, 91, 116, -337, -302, 1.24);
    r.strip(facet, blue, 92, 113, -329, -311, 1.65, -3);
    r.bay(facet, 101, -278, -173, 22, 1.6);
    r.panel(facet, seam, 46, 54, -209, -53, 1.4);
    r.gallery(facet, 48, 29, 119, 1.41, 5.2, 6.4);
    r.strip(facet, blue, 45, 53, 158, 231, 0.92, 8);
    r.strip(facet, snow, 46, 52, 167, 171, 1.31, 3);
    r.strip(facet, snow, 46, 52, 176, 178, 1.31, 3);
    r.bay(wall, 1, -226, -162, 15, 1.83);
    r.gallery(wall, -8, -147, -43, 1.95, 5.5);
    r.gallery(wall, 5, -27, 48, 2.25, 5.4);
    r.gallery(wall, 4, 56, 193, 2.46, 5);
  }
}

// The source line series uses the same stations for Cerberus and the Alliance.
// Keep the Black Fleet's dark strakes and its amber identification panels.
const cerberus = new Map([
  [blue, 0xcf641d],
  [navy, 0x7a401d],
  [ice, 0xffbd76],
  [white, 0xffe0bb],
  [water, 0x482e1f],
]);
const blackFleet = new Map([
  [blue, 0xc28a42],
  [navy, 0x654723],
  [frost, 0x686e79],
  [snow, 0xbbb7b0],
  [water, 0x233041],
  [ice, 0x9ed5fb],
]);

export function allianceRefit(id: string, ship: BuiltShip, k: RefitKit): boolean {
  const relief = new Relief();
  switch (id) {
    case 'alliance_cruiser':
    case 'cerberus_cruiser':
      cruiser(relief);
      break;
    case 'alliance_dreadnought':
    case 'cerberus_dreadnought':
      capital(relief, false);
      break;
    case 'alliance_omaha':
    case 'cerberus_omaha':
      capital(relief, true);
      break;
    default:
      return false;
  }
  relief.emit(
    k,
    ship.lengthUnits / 1000,
    id === 'cerberus_omaha' ? blackFleet : id.startsWith('cerberus_') ? cerberus : undefined,
  );
  return true;
}
