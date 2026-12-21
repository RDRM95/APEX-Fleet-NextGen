import { describe, expect, it } from 'vitest';
import { addScaled, length, sub, v3 } from '@/core/vec3';
import { SHIP_CLASSES } from '@/data/ships';
import { buildCustomBattle } from '@/scenarios';
import { BattleSimulation } from '@/simulation/battle';
import { NormandyWatch } from '@/simulation/normandy';
import { resolveQuickBattle } from '@/simulation/quickBattle';
import { SnapshotEncoder, SimMirror } from '@/simulation/snapshot';
import { getPreset } from '@/timelines/presets';
import { isShipAllowedInRules } from '@/timelines/lore';

const setup = (counts: Record<string, number>, opponents = 1) => buildCustomBattle({
  rulesId: 'prime_apex', seed: 61, environment: 'deep_space', startingDistanceKm: 80, maxDuration: 400,
  sideA: { name:'Squadron', faction:'alliance', formation:'line_abreast', counts },
  sideB: { name:'Opposition', faction:'cerberus', formation:'line_abreast', counts:{ cerberus_dreadnought:opponents } },
});

describe('Normandy flight', () => {
  it('limits each named hull once and leaves the sister class repeatable', () => {
    const sim = new BattleSimulation(setup({normandy_sr2:2, normandy_sr3:6, utah_sr4:5, alliance_frigate_thanix:3}));
    const friendly = sim.ships.filter(s=>s.side==='A');
    expect(friendly).toHaveLength(6);
    expect(friendly.filter(s=>s.name==='SSV Normandy SR-2')).toHaveLength(1);
    expect(friendly.find(s=>s.name==='SSV Normandy SR-2')?.classId).toBe('normandy_sr2');
    const lore = getPreset('strict_lore');
    for (const id of ['normandy_sr2','utah_sr4','normandy_sr3'])
      expect(isShipAllowedInRules(SHIP_CLASSES[id],lore)).toBe(id==='normandy_sr2');
    const hero=friendly.find(s=>s.classId==='normandy_sr2')!;
    const utah=friendly.find(s=>s.classId==='utah_sr4')!;
    for(const k of ['maxSpeed','acceleration','turnRate','ecm','signature'] as const) expect(utah[k]).toBe(hero[k]);
    expect(utah.role).toBe('dreadnought');
    expect(utah.weapons.some(w=>w.def.id==='apex_hyper_ma')).toBe(true);
  });

  it.each(['alliance_fighter','alliance_cruiser'])('evades fatal volleys until the last %s is gone, even in one worker snapshot', escort => {
    const sim=new BattleSimulation(setup({normandy_sr2:1,[escort]:1}));
    const hero=sim.ships.find(s=>s.classId==='normandy_sr2')!;
    const wing=sim.ships.find(s=>s.classId===escort)!;
    const foe=sim.ships.find(s=>s.side==='B')!;
    const encoder=new SnapshotEncoder(sim),mirror=new SimMirror(sim.config);
    const weapon={...foe.weapons.find(w=>w.def.kind==='mass_accelerator')!.def,damage:1e6,internalWarheadFraction:.35};
    // Keep the scripted test isolated from all the other batteries and fighter launches.
    for (const ship of sim.ships) { ship.weapons=[]; ship.hangar=undefined; }
    const strike=()=>{
      sim.projectiles.push({id:300+sim.tick,shooterId:foe.id,side:'B',weapon,prevPos:addScaled(hero.pos,v3(1,0,0),-1),pos:addScaled(hero.pos,v3(1,0,0),-1),
        vel:v3(40,0,0),ttl:1,intendedTargetId:hero.id});
      sim.step();
    };
    mirror.apply(structuredClone(encoder.encode()));
    const before={...hero.pos};
    strike();
    expect(hero.hull).toBeGreaterThan(0);
    expect(hero.hull).toBeLessThan(hero.maxHull);
    for(let j=0;j<50;j++) strike();
    expect(hero.alive).toBe(true);
    expect(length(sub(hero.pos,before))).toBeGreaterThan(.02);
    expect(sim.events.some(e=>e.type==='hades_detonation'&&e.targetId===hero.id)).toBe(false);
    expect(sim.events.some(e=>e.type==='projectile_impact'&&e.targetId===hero.id&&e.glancing)).toBe(true);
    if (escort==='alliance_fighter') wing.alive=false;
    else wing.escaped=true;
    strike();
    expect(hero.alive).toBe(false);
    mirror.apply(structuredClone(encoder.encode()));
    expect(mirror.getShip(hero.id)?.alive).toBe(false);
    expect(mirror.events.filter(e=>e.type==='ship_destroyed'&&e.shipId===hero.id)).toHaveLength(1);
    expect(mirror.events.some(e=>e.type==='comms'&&e.text.includes('last ship'))).toBe(true);
  });

  it('calibrates a tracked target over six seconds and loses the bonus on retarget', () => {
    const sim=new BattleSimulation(setup({utah_sr4:1},2));
    const ship=sim.ships.find(s=>s.classId==='utah_sr4')!;
    const [a,b]=sim.ships.filter(s=>s.side==='B');
    const lines:string[]=[];
    const watch=new NormandyWatch(sim.ships,(_,s)=>lines.push(s));
    ship.targetId=a.id;
    watch.trackTarget(ship,1);
    expect(watch.accuracy(a.id,4)).toBeCloseTo(1.06);
    expect(watch.accuracy(b.id,7)).toBe(1);
    watch.trackTarget(ship,7);
    expect(watch.accuracy(a.id,8)).toBeCloseTo(1.12);
    expect(lines).toHaveLength(1);
    ship.targetId=b.id;
    watch.trackTarget(ship,8);
    expect(watch.accuracy(a.id,8)).toBe(1);
    expect(watch.accuracy(b.id,8)).toBe(1);
  });

  it('keeps the named ship among survivors in aggregate resolution', () => {
    const runs = [1,2,3,4,6,10,20,60].map(n=>resolveQuickBattle(setup({normandy_sr2:1,alliance_frigate:9,alliance_cruiser:8},n)).battle.sides.A);
    expect(runs.some(s=>s.destroyed>0&&s.survivors>0)).toBe(true);
    for(const side of runs) expect(side.lossesByClass.normandy_sr2.lost).toBe(side.survivors?0:1);
  });
});
