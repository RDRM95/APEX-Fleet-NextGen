/**
 * Run node --import tsx/esm scripts/line-benchmark.ts [--earth].
 * Sample every 0.5s from 10–100s, while a live warship's selected
 * target is in range. The sustained drill gives both fleets oversized
 * hull reserves, retaining normal shooting, collision and damage systems.
 *
 * Speed, meanSide and meanStern are percentages of nominal top speed.
 * Remaining metrics are percentages of sampled hulls at each instant:
 * slow <10% speed, fastBeam >70% sideways, fastReverse >45% astern,
 * crowded within three combined hull radii of another friendly warship.
 * Reverse and lateral use the angle to the nose (over 120° or 60°–120°).
 * Flips and turns measure changes of course over 90° and 30° respectively.
 */
import { distance, dot, length, normalize, type Vec3 } from '../src/core/vec3';
import { buildCustomBattle, buildScenario } from '../src/scenarios';
import { shipEngagementRange } from '../src/simulation/ai';
import { BattleSimulation, SIM_DT } from '../src/simulation/battle';

const sampleInterval = Math.round(.5 / SIM_DT);
function newRow() {
  return { samples: 0, slow: 0, reverse: 0, lateral: 0, crowded: 0, flips: 0,
    speed: 0, turns: 0, fastBeam: 0, fastReverse: 0, sideSpeed: 0, sternSpeed: 0 };
}
type Row = ReturnType<typeof newRow>;
const drills = process.argv.includes('--earth') ? ['earth'] : ['live', 'sustained'];
for (const drill of drills) {
  const totals = new Map<string, Row>();
  for (const seed of [3, 17, 42]) {
    const sim = new BattleSimulation(drill === 'earth'
      ? buildScenario('battle_of_earth', 'prime_apex', seed)
      : buildCustomBattle({
      seed, rulesId: 'prime_apex', environment: 'deep_space', startingDistanceKm: 38, maxDuration: 120,
      sideA: { faction: 'alliance', name: 'A', formation: 'line_abreast', counts: {
        alliance_dreadnought: 3, alliance_cruiser: 10, alliance_frigate: 24 } },
      sideB: { faction: 'reaper', name: 'B', formation: 'strike_wedge', oculus: 0, counts: {
        reaper_capital: 3, reaper_destroyer: 14 } },
    }));
    if (drill === 'sustained') for (const s of sim.ships) s.hull = s.maxHull = 1e12;
    const prior = new Map<string, Vec3>();
    while (!sim.finished && sim.time < 100) {
      sim.step();
      if (sim.tick % sampleInterval || sim.time < 10) continue;
      for (const ship of sim.ships) {
        if (ship.role === 'fighter' || !ship.maxSpeed) continue;
        const target = ship.targetId && sim.getShip(ship.targetId);
        if (!ship.alive || ship.escaped || ship.travel || ship.braking || ship.withdrawing ||
            !target || !target.alive || distance(target.pos, ship.pos) > shipEngagementRange(ship)) {
          prior.delete(ship.id);
          continue;
        }
        const row = totals.get(ship.role) ?? newRow();
        totals.set(ship.role, row);
        const speed = length(ship.vel) / ship.maxSpeed;
        const direction = normalize(ship.vel);
        const alignment = dot(direction, ship.heading);
        const previous = prior.get(ship.id);
        row.samples++;
        row.speed += speed;
        const sideSpeed = speed * Math.sqrt(Math.max(0, 1 - alignment * alignment));
        const sternSpeed = speed * Math.max(0, -alignment);
        row.sideSpeed += sideSpeed;
        row.sternSpeed += sternSpeed;
        if (sideSpeed > .7) row.fastBeam++;
        if (sternSpeed > .45) row.fastReverse++;
        if (speed < .1) row.slow++;
        else {
          if (alignment < -.5) row.reverse++;
          if (Math.abs(alignment) < .5) row.lateral++;
        }
        if (previous && dot(previous, direction) < 0) row.flips++;
        if (previous && dot(previous, direction) < .866) row.turns++;
        if (sim.ships.some(s => s.side === ship.side && s !== ship && s.role !== 'fighter' && s.alive && !s.escaped &&
            distance(s.pos, ship.pos) < 3 * (s.radiusKm + ship.radiusKm))) row.crowded++;
        prior.set(ship.id, direction);
      }
    }
  }
  const all = newRow();
  for (const row of totals.values()) {
    for (const key of Object.keys(row) as (keyof Row)[]) all[key] += row[key];
  }
  totals.set('all', all);
  for (const [role, row] of totals) {
    const pct = (n: number) => Number((100 * n / row.samples).toFixed(2));
    console.log(JSON.stringify({ drill, role, n: row.samples, speed: pct(row.speed), slow: pct(row.slow),
      reverse: pct(row.reverse), lateral: pct(row.lateral), crowded: pct(row.crowded), flips: pct(row.flips), turns: pct(row.turns),
      meanSide: pct(row.sideSpeed), meanStern: pct(row.sternSpeed), fastBeam: pct(row.fastBeam), fastReverse: pct(row.fastReverse) }));
  }
}
