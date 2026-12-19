import { buildCustomBattle, countsForFaction, type CustomBattleInput } from '@/scenarios';
import type { LocationId } from '@/rendering/locations';

export type FleetSetup = CustomBattleInput & { location?: LocationId };
export type FleetPresetRules = 'strict_lore' | 'canon_me3';
export const battleSizes = [128, 1024, 2048] as const;

/** Sandbox force mixes, not historical fleet counts. The line ships have
 * no hangars. An explicit zero also wins over Settings → Oculus swarms. */
export function fleetPreset(input: FleetSetup, perSide: number, rulesId: FleetPresetRules = 'strict_lore'): FleetSetup {
  const groups = perSide / 32;
  if (!Number.isSafeInteger(perSide) || !Number.isInteger(groups) || groups < 1)
    throw Error('The balanced headcount presets use groups of 32 vessels.');
  return {
    ...input, rulesId, rosterMode: 'mass_effect',
    sideA: {
      faction: 'alliance', name: 'Alliance battle line', formation: 'line_abreast', arrivalTime: 0,
      counts: { alliance_dreadnought: groups * 4, alliance_cruiser: groups * 11, alliance_frigate: groups * 17 },
    },
    sideB: {
      faction: 'reaper', name: 'Reaper vanguard', formation: 'strike_wedge', arrivalTime: 0,
      counts: { reaper_capital: groups, reaper_destroyer: groups * 31 }, oculus: 0,
    },
    extraA: [], extraB: [], reinforcementTime: 0, reinforcementFaction: 'reaper', reinforcementCounts: {},
  };
}

/** Same forces, rules and deployment as scripts/doctrine-benchmark.ts 1200 24 strict_lore 2048. */
export function armadaBenchmarkConfig() {
  return buildCustomBattle(fleetPreset({
    seed: 42, environment: 'deep_space', rulesId: 'strict_lore', theatreLayout: 'three_dimensional',
    startingDistanceKm: 24, maxDuration: 420,
    sideA: { faction: 'alliance', name: 'A', formation: 'line_abreast', counts: {} },
    sideB: { faction: 'reaper', name: 'B', formation: 'strike_wedge', counts: {} },
  }, 2048, 'strict_lore'));
}

/** Count individual vessels, including scheduled waves only when enabled.
 * Embarked craft have not deployed, so they do not belong in either number. */
export function deploymentSummary(input: FleetSetup) {
  const classes = new Set<string>();
  let starting = 0, later = 0;
  const add = (counts: Record<string, number>, delayed: boolean) => {
    for (const [id, n] of Object.entries(counts)) {
      if (!n) continue;
      classes.add(id);
      if (delayed) later += n;
      else starting += n;
    }
  };
  for (const fleet of [input.sideA, input.sideB, ...(input.extraA ?? []), ...(input.extraB ?? [])]) {
    add(countsForFaction(fleet.counts, fleet.faction), (fleet.arrivalTime ?? 0) > 0);
  }
  if ((input.reinforcementTime ?? 0) > 0) {
    add(countsForFaction(input.reinforcementCounts ?? {}, input.reinforcementFaction ?? input.sideB.faction), true);
  }
  return { starting, later, total: starting + later, classes: classes.size };
}
