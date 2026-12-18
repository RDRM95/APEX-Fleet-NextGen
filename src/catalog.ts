import type { Kind, Side, Spec, Timeline } from './types'

// Distances in local theatre km. Durability, cooling and coupling are game
// units. These are authored profiles, not canon performance specifications.
function hull(
  name: string, faction: string, length: number,
  hull: number, barrier: number, armor: number,
  speed: number, range: number, cooldown: number, damage: number, description: string,
): Spec {
  return { name, faction, length, hull, barrier, armor, speed, range, cooldown, damage, description }
}
export const specs: Record<Kind, Spec> = {
  dreadnought: hull('Kilimanjaro', 'Systems Alliance', .9, 2100, 1450, 180, .54, 24, 2, 890,
    'Line dreadnought. Synchronise fire to outpace a capital Reaper’s barrier recovery. The APEX refit carries a finite HADES magazine.'),
  cruiser: hull('Heavy cruiser', 'Systems Alliance', .65, 1050, 670, 100, .81, 17, 2.5, 300,
    'Broadside escort. A fast firing cycle punishes exposed destroyers before their cutting beams reach the line.'),
  frigate: hull('Patrol frigate', 'Systems Alliance', .18, 390, 240, 32, 1.38, 12, 1.75, 98,
    'Fast screen. Sweeps for drones and flanks the larger ships.'),
  carrier: hull('Fleet carrier', 'Systems Alliance', .92, 1450, 1020, 135, .49, 12, 1.6, 112,
    'Stands behind the line, covering fighters as they return to rearm. Include strike craft in a custom deployment.'),
  fighter: hull('Trident', 'Systems Alliance', .022, 72, 46, 6, 2.64, 5.6, 1.2, 42,
    'Wing fighter. Intercepts Oculus drones and carries two disruptor charges. Rearms at a surviving carrier.'),
  agincourt: hull('Agincourt', 'Systems Alliance', 1.45, 1570, 1230, 112, .5, 40, 14, 2050,
    'APEX rail ship. ARTEMIS can pass through up to five enemies, retaining 70% of its force at each crossing. Keep the rails aligned.'),
  valkyrie: hull('Valkyrie', 'Systems Alliance', 2, 4550, 4050, 300, .52, 29, 6, 2410,
    'APEX command dreadnought. The Nova Array and three staggered Thanix channels share a thermal limit.'),
  turian: hull('Hierarchy cruiser', 'Turian Hierarchy', .56, 1080, 580, 138, .85, 18, 2.5, 318,
    'Disciplined firing groups. Cruisers time their opening salvo together and absorb return fire on heavy plating.'),
  asari: hull('Republics frigate', 'Asari Republics', .21, 350, 380, 25, 1.52, 13, 1.8, 112,
    'Agile flanker. Tracking a target improves accuracy. Fast barrier recovery protects the light hull between passes.'),
  phantom: hull('Phantom', 'Cerberus', .31, 480, 350, 46, 1.42, 10, 3.5, 315,
    'APEX Black Fleet raider. Low emissions frustrate hostile tracking until sustained fire heats the ship.'),
  geth: hull('Consensus', 'Geth', 1.3, 2250, 2030, 140, .58, 23, 2.4, 1010,
    'Networked dreadnought. Redundant control cores expedite retargeting and thermal recovery.'),
  reaper: hull('Capital Reaper', 'Reapers', 2, 4860, 6090, 235, .63, 31, 4.6, 1210,
    'Ancient capital. Rapid barrier recovery resists isolated dreadnoughts. Sustained, coordinated fire can break through.'),
  harbinger: hull('Command Reaper', 'Reapers', 2.45, 7290, 9135, 300, .56, 33, 3.2, 1370,
    'Invasion command vessel. Heavy protection and rapid pulses hold the centre. Losing one disrupts the APEX opposition temporarily.'),
  destroyer: hull('Destroyer', 'Reapers', .16, 510, 305, 66, 1.19, 14, 2, 294,
    'Assault unit. Closes quickly to deliver repeated cutting beams against cruisers and screens.'),
  oculus: hull('Oculus', 'Reapers', .018, 70, 48, 5, 2.4, 6.1, 1, 39,
    'Autonomous hunter. Pursues isolated strike craft and wears down larger hulls with a barrier-piercing pulse.'),
  collector: hull('Collector cruiser', 'Collectors', 1.1, 2100, 1640, 85, .65, 19, 3.4, 231,
    'Particle bursts bypass kinetic barriers. Advances with its drones and flanks the opposing line.'),
}

export const wingOf: Record<Kind, number> = {
  dreadnought: 0, valkyrie: 0, agincourt: 0, geth: 0, reaper: 0, harbinger: 0,
  cruiser: 1, turian: 1, destroyer: 1,
  frigate: 2, asari: 2, phantom: 2,
  carrier: 3, collector: 3,
  fighter: 4, oculus: 4,
}

export function sideOf(kind: Kind): Side {
  return kind === 'reaper' || kind === 'harbinger' || kind === 'destroyer' ||
    kind === 'oculus' || kind === 'collector' ? 1 : 0
}

export function availableKind(kind: Kind, timeline: Timeline): Kind {
  if (timeline === 'apex') return kind
  if (kind === 'agincourt' || kind === 'valkyrie') return 'dreadnought'
  if (kind === 'phantom') return 'frigate'
  return kind
}

/** Apply the mobilisation refit once, without mutating the baseline catalogue. */
export function profile(kind: Kind, timeline: Timeline): Spec {
  const base = specs[kind]
  if (timeline === 'standard' || sideOf(kind) || availableKind(kind, 'standard') !== kind) return { ...base }
  return {
    ...base, barrier: Math.round(base.barrier * 1.35), armor: Math.round(base.armor * 1.3),
    hull: Math.round(base.hull * 1.15), cooldown: base.cooldown / 1.1,
    damage: Math.round(base.damage * (kind === 'dreadnought' ? 1.23 : 1.15)),
  }
}
