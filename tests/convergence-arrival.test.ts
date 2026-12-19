import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ARRIVAL_SECONDS, coalitionWing, ConvergenceArrival } from '@/rendering/convergenceArrival';
import { buildCustomBattle } from '@/scenarios';
import { BattleSimulation, SIM_DT } from '@/simulation/battle';
import { RemoteBattle } from '@/simulation/remoteBattle';
import { SimWorkerCore, transferables } from '@/simulation/simWorkerCore';
import type { BattleEvent } from '@/simulation/types';

const fixture = () => buildCustomBattle({
  seed: 42, rulesId: 'prime_apex', environment: 'deep_space', startingDistanceKm: 80, maxDuration: 180,
  sideA: { faction: 'alliance', name: 'Home', formation: 'line_abreast', counts: { alliance_dreadnought: 1 } },
  sideB: { faction: 'reaper', name: 'Incursion', formation: 'strike_wedge', counts: { reaper_capital: 1 } },
  extraA: [{ faction: 'turian', name: 'Guard', formation: 'line_abreast', arrivalTime: 1,
    counts: { turian_dreadnought: 1, turian_frigate: 6 } }],
});
type Arrival = Extract<BattleEvent, { type: 'reinforcement_arrival' }>;
function batches(fx: ConvergenceArrival) {
  return fx.group.children as THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>[];
}

describe('Convergence passages', () => {
  it('frames Earth’s reply with surviving allies and reassigns the shot if the flagship is lost', () => {
    const config = fixture();
    config.fleets[0].ships = [{ classId: 'alliance_titan', count: 1 }];
    const sim = new BattleSimulation(config);
    for (let t = 0; t < 30; t++) sim.step();
    const leader = sim.ships.find(s => s.fleetId === 'custom-a')!;
    const others = sim.ships.filter(s => s.side === 'A' && s.fleetId !== leader.fleetId);
    expect(others.length).toBe(7);
    const wing = coalitionWing(sim.ships)!;
    expect(wing.fromId).toBe(leader.id);
    expect(wing.members.length).toBe(2);
    expect(others.map(s => s.id)).toContain(wing.members[1]);
    leader.alive = false;
    expect(coalitionWing(sim.ships)!.members).not.toContain(leader.id);
    for (const ship of others) ship.escaped = true;
    expect(coalitionWing(sim.ships)).toBeUndefined();
  });

  it('draws the real wing in a coalesced worker snapshot and ages it from the event', () => {
    const core = new SimWorkerCore();
    const remote = new RemoteBattle(fixture(), m => { core.handle(structuredClone(m)); }, SIM_DT);
    const fx = new ConvergenceArrival('high', true);
    const answer = core.handle({ type: 'advance', ticks: 33 })!;
    remote.present(structuredClone(answer, { transfer: transferables(answer) }));
    const event = remote.events.find((e): e is Arrival => e.type === 'reinforcement_arrival')!;
    expect(remote.time).toBeGreaterThan(event.t);
    const cue = fx.arrive(event, remote.ships, remote.time)!;
    const leader = remote.getShip(cue.fromId)!;
    expect(leader.classId).toBe('turian_dreadnought');
    expect(cue.members).toHaveLength(7);
    for (const id of cue.members) expect(remote.getShip(id)?.fleetId).toBe(event.fleetId);
    expect(fx.arrive(event, remote.ships, remote.time)).toBeUndefined();
    fx.update(remote.time, 1);
    const [front, trails] = batches(fx);
    expect(fx.group.visible).toBe(true);
    expect(front.geometry.instanceCount).toBe(1);
    expect(trails.geometry.instanceCount).toBe(7);
    const origin = trails.geometry.getAttribute('aOrigin');
    expect(origin.getW(0)).toBeCloseTo(event.t);
    const previous = origin.getZ(0);
    expect(previous).toBeCloseTo(10 * (leader.prevPos.z - .54 * leader.prevHeading.z * leader.lengthKm));
    // Pausing or changing flash settings cannot restart a pulse or move the departed wake.
    leader.prevPos.z += 120;
    fx.update(remote.time, .3);
    expect(origin.getZ(0)).toBe(previous);
    expect(trails.material.uniforms.uClock.value).toBe(remote.time);
    expect(trails.material.uniforms.uFlash.value).toBe(.3);
    fx.update(event.t + ARRIVAL_SECONDS + .01, 1);
    expect(fx.group.visible).toBe(false);
    expect(fx.arrive(event, remote.ships, event.t + 15)).toBeUndefined();
    fx.dispose();
  });

  it('bounds simultaneous fleets and releases both buffers and their shared material', () => {
    const fx = new ConvergenceArrival('low', false);
    const parent = new THREE.Scene();
    parent.add(fx.group);
    const sim = new BattleSimulation(fixture());
    for (let i = 0; i < 15; i++) {
      const fleetId = 'wing-' + i;
      const ships = Array.from({ length: 66 }, (_, n) => ({ ...sim.ships[i % 2], fleetId, id: fleetId + '-' + n }));
      ships[0].alive = false; ships[1].escaped = true; ships[2].carrierId = 'launched';
      const event: Arrival = { type: 'reinforcement_arrival', t: 4, side: ships[0].side, fleetId };
      expect(fx.arrive(event, ships.slice(0, 3), 4)).toBeUndefined();
      expect(fx.arrive(event, ships, 4)?.fromId).toBe(ships[3].id);
    }
    fx.update(4.6, 1);
    const [front, trails] = batches(fx);
    expect(front.geometry.instanceCount).toBe(12);
    expect(trails.geometry.instanceCount).toBeLessThanOrEqual(40);
    const colour = front.geometry.getAttribute('aCore');
    expect(colour.getX(0)).not.toBe(colour.getX(1));
    let disposed = 0;
    for (const resource of [front.geometry, trails.geometry, trails.material])
      resource.addEventListener('dispose', () => disposed++);
    fx.dispose();
    expect(disposed).toBe(3);
    expect(parent.children).toHaveLength(0);
  });
});
