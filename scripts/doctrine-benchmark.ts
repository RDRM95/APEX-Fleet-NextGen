/**
 * Reproduce Fleet builder's three presets. Measures simulation wall time only.
 * node --import tsx/esm scripts/doctrine-benchmark.ts [ticks] [startingDistanceKm] [strict_lore|canon_me3]
 */
import assert from 'node:assert/strict';
import { cpus, availableParallelism } from 'node:os';
import { buildCustomBattle } from '../src/scenarios';
import { BattleSimulation } from '../src/simulation/battle';
import { battleSizes, fleetPreset, type FleetSetup } from '../src/ui/screens/fleetSize';

const ticks = Number(process.argv[2] ?? 200);
const startingDistanceKm = Number(process.argv[3] ?? 76);
assert(Number.isSafeInteger(ticks) && ticks > 0 && Number.isFinite(startingDistanceKm) && startingDistanceKm >= 10);
const rulesId = process.argv[4] ?? 'strict_lore';
assert(rulesId === 'strict_lore' || rulesId === 'canon_me3');
const setup: FleetSetup = {
  seed: 42, environment: 'deep_space', rulesId, theatreLayout: 'three_dimensional',
  startingDistanceKm, maxDuration: Math.max(420, ticks / 20 + 1),
  sideA: { faction: 'alliance', name: 'A', formation: 'line_abreast', counts: {} },
  sideB: { faction: 'reaper', name: 'B', formation: 'strike_wedge', counts: {} },
};
const round = (ms: number) => Number(ms.toFixed(2));
const results = [];
for (const n of battleSizes) {
  const preset = fleetPreset(setup, n, rulesId);
  const before = performance.now();
  const sim = new BattleSimulation(buildCustomBattle(preset));
  const setupMs = round(performance.now() - before);
  const counts = () => ['A', 'B'].map(side => sim.ships.filter(s => s.side === side && s.alive && !s.escaped).length);
  const deployed = counts();
  assert.deepEqual(deployed, [n, n]);
  assert.equal(new Set(sim.ships.map(s => s.id)).size, 2 * n);
  const samples: number[] = [];
  const start = performance.now();
  for (let i = 0; i < ticks && !sim.finished; i++) {
    const t = performance.now();
    sim.step();
    samples.push(performance.now() - t);
  }
  const wallMs = performance.now() - start;
  assert.equal(sim.tick, samples.length);
  assert(sim.ships.every(s => Number.isFinite(s.pos.x + s.pos.y + s.pos.z)));
  samples.sort((a, b) => a - b);
  const quantile = (q: number) => round(samples[Math.ceil(q * samples.length) - 1]);
  results.push({
    deployed, setupMs, ticks: sim.tick, simulatedSeconds: round(sim.time), wallMs: round(wallMs),
    meanMs: round(wallMs / sim.tick), p50Ms: quantile(0.5), p95Ms: quantile(0.95), worstMs: quantile(1),
    over50ms: samples.filter(ms => ms > 50).length, aliveAtEnd: counts(),
    fired: sim.events.filter(e => e.type === 'weapon_fired').length, events: sim.events.length,
  });
}
console.log(JSON.stringify({
  host: { node: process.version, platform: process.platform, cpu: cpus()[0].model, availableParallelism: availableParallelism() },
  rules: setup.rulesId, seed: setup.seed, layout: setup.theatreLayout, startingDistanceKm, results,
}, null, 2));
