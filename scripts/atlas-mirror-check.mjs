// node scripts/atlas-mirror-check.mjs ../build35
// Exercise both real wire formats against one evolving world. Unlike the
// fixed-encoder replay this checks the display's decoded view and its history.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
await import('tsx/esm');
const reference = await import(pathToFileURL(resolve(process.argv[2] ?? '../build35', 'src/simulation/snapshot.ts')).href);
const candidate = await import('../src/simulation/snapshot.ts');
const { BattleSimulation } = await import('../src/simulation/battle.ts');
const { fourFleetBenchmarkConfig } = await import('../src/ui/screens/fleetSize.ts');

const config = fourFleetBenchmarkConfig();
const sim = new BattleSimulation(config);
assert.equal(sim.ships.length, 12351);
function channel({ SnapshotEncoder, SimMirror, snapshotBuffers }) {
  const encoder = new SnapshotEncoder(sim), mirror = new SimMirror(config);
  let recycle;
  return () => {
    const packet = encoder.encode(recycle);
    const received = structuredClone(packet, { transfer: snapshotBuffers(packet) });
    mirror.apply(received);
    recycle = snapshotBuffers(received);
    return mirror;
  };
}

const readReference = channel(reference), readCandidate = channel(candidate);
const checks = new Set([0, 4, 33, 60, 100, 125, 200, 250, 298, 300]);
let packets = 0;
for (let tick = 0; tick <= 300; tick++) {
  if (tick) sim.step();
  if (tick === 125) {
    // Model a restore. Unchanged values now live in new mount objects.
    for (let i = 0; i < sim.ships.length; i += 97) {
      const ship = sim.ships[i];
      ship.weapons = structuredClone(ship.weapons);
    }
  }
  // Sometimes two or three steps elapse while the previous frame is drawn.
  if (tick % 3 && tick % 7 !== 3 && !checks.has(tick)) continue;
  const before = readReference(), after = readCandidate();
  packets++;
  assert.equal(before.tick, tick);
  assert.equal(after.tick, tick);
  assert.equal(after.ships.length, sim.ships.length);
  assert.equal(before.ships.length, after.ships.length);
  if (!checks.has(tick)) continue;
  for (let s = 0; s < before.ships.length; s++) {
    assert.deepStrictEqual(after.ships[s], before.ships[s], 'Ship ' + s + ' diverged at ' + tick);
  }
  for (const key of ['time', 'finished', 'result', 'events', 'missiles', 'projectiles', 'streams', 'flashes', 'fleets']) {
    assert.deepStrictEqual(after[key], before[key], key + ' diverged at ' + tick);
  }
  console.log(JSON.stringify({ tick, packets, ships: after.ships.length, events: after.events.length }));
}
