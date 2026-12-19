import * as THREE from 'three';
import { at, zCylinder } from '../geometry';
import { assemble, newParts, type Parts } from './alliance';
import { loft, type LoftStation } from './loft';
import type { BuiltShip } from './types';

/**
 * APEX original alternate-timeline capital designs.
 *
 * Each has its own station plan, silhouette, negative space and engine layout.
 * Shared construction vocabulary (painted faceted plate, exposed structural
 * seams, flared engine nacelles, small navigation windows) establishes lineage
 * without making the fleet a set of scaled-up copies. Geometry remains merged
 * into the five existing material batches; no new draw calls per ship.
 *
 * Coordinates below are dimensionless shares of length; +Z is forward.
 */
type Variant = 'omaha' | 'aegis' | 'valkyrie' | 'titan' | 'black';
type Layer = keyof Parts;
type Station = readonly [z: number, w: number, top: number, bottom: number, y?: number, x?: number];
type Drive = readonly [x: number, y: number, r: number, start: number];
interface CapitalPlan {
  length: number;
  name: string;
  spine: Station[];
  shoulder: Station[];
  nose: Station[];
  bridge: Station[];
  drivePairs: Drive[];
  muzzleY: number;
  portZ: readonly [number, number];
  portCount: number;
}

const PLANS: Record<Variant, CapitalPlan> = {
  // Thick armoured prow, forward mass and lower armoured cheeks.
  omaha: {
    length: 18, name: 'SSV Omaha - Systems Alliance / APEX',
    spine: [[-.46,.065,.043,.040],[-.37,.086,.057,.058],[-.13,.096,.063,.066],[.14,.108,.061,.058],[.35,.086,.047,.047],[.44,.038,.021,.023]],
    shoulder: [[-.45,.035,.036,.034,-.010,.116],[-.27,.064,.041,.052,-.015,.125],[.02,.062,.05,.058,-.01,.128],[.19,.058,.045,.05,-.016,.116],[.37,.029,.025,.025,-.02,.094],[.47,.012,.012,.012,-.027,.083]],
    nose: [[.14,.042,.031,.035,-.019],[.28,.045,.035,.039,-.019],[.43,.034,.025,.029,-.019],[.50,.022,.022,.022,-.019]],
    bridge: [[-.23,.036,.026,.009,.074],[-.10,.049,.035,.012,.077],[.04,.037,.026,.011,.078],[.09,.022,.018,.008,.074]],
    drivePairs: [[.040,.029,.026,-.31],[.115,.008,.027,-.32],[.133,-.055,.021,-.33]],
    muzzleY: -.019, portZ: [-.25,.15], portCount: 19,
  },
  // Expeditionary fleet command: wide aft wings and high forward command bridge.
  aegis: {
    length: 16.5, name: 'Aegis-pattern command dreadnought (Apex AU)',
    spine: [[-.465,.052,.039,.035],[-.33,.077,.048,.035],[-.12,.064,.048,.037],[.12,.067,.053,.035],[.30,.04,.039,.021],[.46,.013,.014,.01]],
    shoulder: [[-.46,.050,.03,.028,-.025,.155],[-.31,.055,.036,.034,-.026,.18],[-.14,.052,.024,.03,-.027,.15],[.03,.032,.015,.023,-.016,.11],[.16,.012,.009,.012,-.009,.071]],
    nose: [[.31,.025,.018,.023,-.025],[.44,.018,.018,.017,-.025],[.50,.012,.011,.012,-.025]],
    bridge: [[-.08,.034,.031,.013,.061],[.01,.044,.052,.011,.066],[.14,.041,.049,.012,.066],[.21,.018,.019,.009,.066]],
    drivePairs: [[.044,.018,.022,-.30],[.139,-.027,.025,-.34],[.193,-.031,.023,-.34]],
    muzzleY: -.025, portZ: [-.28,.13], portCount: 20,
  },
  // Split forward lances around a clear recessed core; compact aft drive wing.
  valkyrie: {
    length: 20.2, name: 'SSV Normandy Valkyrie - Systems Alliance / APEX',
    spine: [[-.46,.066,.045,.05],[-.30,.084,.047,.045],[-.10,.056,.041,.036],[.11,.028,.026,.025],[.22,.018,.015,.015]],
    shoulder: [[-.46,.027,.029,.039,-.012,.102],[-.26,.057,.03,.04,-.017,.113],[-.06,.044,.023,.03,-.023,.115],[.20,.032,.018,.02,-.020,.108],[.39,.028,.015,.019,-.010,.084],[.50,.012,.010,.012,-.005,.076]],
    nose: [[.05,.030,.031,.026,-.024],[.26,.027,.029,.025,-.025],[.43,.038,.034,.031,-.025],[.485,.032,.023,.021,-.025]],
    bridge: [[-.30,.034,.021,.01,.060],[-.24,.043,.034,.01,.064],[-.105,.035,.024,.01,.057],[-.06,.018,.009,.007,.051]],
    drivePairs: [[.025,.022,.022,-.32],[.085,-.016,.024,-.31],[.134,-.025,.022,-.33]],
    muzzleY: -.025, portZ: [-.25,-.04], portCount: 17,
  },
  // Capital parity in the AU: a compact protected command citadel integrated
  // into a multi-keel heavy hull; shoulders read as city-sized armour belts.
  titan: {
    length: 52, name: 'Titan-class hyper-dreadnought - Systems Alliance / APEX',
    spine: [[-.465,.086,.060,.060],[-.30,.115,.073,.079],[-.07,.127,.089,.093],[.12,.101,.077,.084],[.30,.072,.052,.063],[.44,.038,.031,.041]],
    shoulder: [[-.456,.043,.045,.048,-.015,.163],[-.35,.063,.056,.066,-.025,.187],[-.14,.073,.058,.075,-.019,.199],[.06,.065,.055,.068,-.022,.197],[.20,.046,.04,.044,-.025,.172],[.29,.015,.021,.026,-.029,.149],[.33,.007,.014,.014,-.028,.143]],
    nose: [[.12,.052,.049,.048,-.012],[.31,.054,.048,.050,-.012],[.46,.045,.042,.047,-.013],[.50,.030,.030,.03,-.014]],
    bridge: [[-.265,.043,.015,.015,.094],[-.21,.062,.035,.016,.102],[-.06,.056,.041,.015,.102],[.04,.027,.017,.012,.091]],
    drivePairs: [[.034,.035,.025,-.32],[.101,.033,.026,-.31],[.174,.004,.025,-.35],[.133,-.053,.028,-.34],[.216,-.045,.021,-.36]],
    muzzleY: -.014, portZ: [-.18,.12], portCount: 38,
  },
  // Black Fleet refit is a lower, faceted strike hull,
  // with separate swept cheek fairings rather than Alliance paint swapped.
  black: {
    length: 18, name: 'SSV Omaha - Cerberus Black Fleet / APEX',
    spine: [[-.46,.062,.035,.040],[-.29,.081,.045,.045],[-.06,.097,.050,.048],[.19,.083,.044,.042],[.41,.035,.022,.023],[.48,.012,.009,.01]],
    shoulder: [[-.46,.041,.029,.036,-.018,.155],[-.31,.055,.037,.04,-.014,.148],[-.06,.066,.042,.042,-.02,.14],[.14,.043,.027,.030,-.022,.112],[.37,.020,.016,.019,-.023,.077],[.47,.007,.008,.008,-.023,.067]],
    nose: [[.17,.040,.028,.035,-.024],[.35,.045,.026,.031,-.024],[.46,.034,.019,.022,-.024],[.50,.019,.015,.017,-.024]],
    bridge: [[-.31,.025,.017,.007,.060],[-.23,.044,.029,.008,.060],[-.03,.030,.019,.008,.058],[.04,.015,.008,.005,.051]],
    drivePairs: [[.043,.010,.024,-.31],[.111,-.024,.026,-.33],[.174,-.026,.022,-.33]],
    muzzleY: -.024, portZ: [-.24,.12], portCount: 18,
  },
};

const stations = (rows: Station[], side = 1): LoftStation[] =>
  rows.map(([z,w,top,bottom,y,x]) => ({ z, w, top, bottom, y, x: x === undefined ? undefined : side * x }));
const body = (rows: Station[], side = 1, chamfer = .38) => loft(stations(rows, side), { section: 'chamfer', chamfer });
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => at(new THREE.BoxGeometry(w,h,d),x,y,z);
function sample(rows: Station[], z: number): Station {
  let i = 0;
  while (i < rows.length - 2 && z > rows[i+1][0]) i++;
  const a = rows[i], b = rows[i+1], t = THREE.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1);
  const lerp = (j: number) => THREE.MathUtils.lerp(a[j] ?? 0,b[j] ?? 0,t);
  return [z,lerp(1),lerp(2),lerp(3),lerp(4),lerp(5)];
}
function segment(rows: Station[], from: number, to: number, margin: number, rise: number, side = 1): THREE.BufferGeometry {
  const p = [from,...rows.filter(r=>r[0]>from&&r[0]<to).map(r=>r[0]),to].map(z=>{
    const [,w,top,,y=0,x=0]=sample(rows,z);
    return [z, Math.max(.001,w-margin), rise, rise, y+top+rise*.25,x] as Station;
  });
  return body(p,side,.25);
}

export function buildApexCapital(variant: Variant): BuiltShip {
  const plan = PLANS[variant], L = plan.length;
  const parts = newParts(), nodes: THREE.Vector3[] = [];
  const add = (layer: Layer, geom: THREE.BufferGeometry): void => { parts[layer].push(geom.scale(L,L,L)); };
  const dark = variant === 'black';
  const palette = dark ? 'cerberus_black_fleet' : 'alliance';
  const paint = dark ? 'hullDark' : 'hull';
  add('hullDark', body(plan.spine.map(([z,w,t,b,y,x])=>[z,w*.87,t*.91,b*1.03,y,x])));
  add('hull', body(plan.spine,1,.44));
  add('hullDark', body(plan.nose,1,.25));
  // The bow has a dark, recessed mouth and restrained markings, not a glowing billboard.
  const muzzleZ = variant==='valkyrie' ? .48 : .497;
  const radius = variant==='titan' ? .025 : variant==='omaha' ? .017 : variant==='valkyrie' ? .025 : .012;
  add('hullDark', at(zCylinder(radius*1.33,radius*.88,.056,12,true),0,plan.muzzleY,muzzleZ-.026));
  add('accent',at(new THREE.TorusGeometry(radius*1.10,.0018,5,14),0,plan.muzzleY,muzzleZ-.007));
  add('hullDark', at(zCylinder(radius*.77,radius*.77,.003,12),0,plan.muzzleY,muzzleZ-.011));
  add('hull', body(plan.bridge,1,.32));
  const bridge = sample(plan.bridge,plan.bridge.at(-1)![0]-.013);
  add('windows',box(bridge[1]*1.40,.0025,.007,0,(bridge[4]??0)+bridge[2]*.73,bridge[0]+.003));
  // Keep a restrained plate hierarchy: big physical panels, colour identifiers,
  // dark service trenches, and navigation lights that remain small at scale.
  const cladCount = variant==='titan' ? 7 : variant==='valkyrie' ? 4 : 5;
  for (let i=0;i<cladCount;i++) {
    const from=-.34+i*.48/cladCount, to=from+.48/cladCount-.008;
    add(i%3===1?'hullDark':paint, segment(plan.spine,from,to,.010,.0035));
  }
  for (const side of [-1,1]) {
    add('hull',body(plan.shoulder,side,.46));
    const ext = plan.shoulder.at(-1)![0], head = Math.min(.25,ext-.02);
    for(let i=0;i<4;i++){
      const start=-.32+i*(head+.32)/4, end=start+(head+.32)/4-.012;
      add(i===1?'accent':paint,segment(plan.shoulder,start,end,.006,.004,side));
    }
    // Structural transverse joins keep the separate modules from floating.
    for(const z of variant==='valkyrie'?[-.30,-.16]:[-.30,-.095,.09]) {
      const [,w,,,y=0,x=0]=sample(plan.shoulder,z);
      const sw=sample(plan.spine,z)[1];
      const outer=x-w*.46, inner=sw*.60;
      if(outer>inner) add('hullDark',box(outer-inner+.028,.025,.038,side*(inner+outer)/2,y-.01,z));
    }
    // Dark inset heat exchangers follow the mass of the shoulder and give
    // ships a readable secondary scale without subdividing the whole mesh.
    for(const z of [-.26,-.18,-.10]){
      const [,w,t,,y=0,x=0]=sample(plan.shoulder,z);
      const xx=side*(x+w*.2), yy=y+t+.0015;
      add('hullDark',box(w*.78,.003,.035,xx,yy,z));
      for(let k=0;k<3;k++) add('hull',box(w*.68,.0015,.003,xx,yy+.0018,z-.010+k*.010));
    }
    // Hull-side ports follow the authored surface instead of a rectangular grid.
    for(let i=0;i<plan.portCount;i++){
      const z=THREE.MathUtils.lerp(...plan.portZ,(i+.5)/plan.portCount);
      const [,w,t,,y=0]=sample(plan.spine,z);
      add('windows',box(variant==='titan'?.0009:.0018,variant==='titan'?.0011:.0023,variant==='titan'?.0021:.0055,side*(w*.994),y+t*.14,z));
      const q=sample(plan.shoulder,z);
      if(i%2===0) add('windows',box(.0015,variant==='titan'?.0010:.0019,variant==='titan'?.0020:.004,side*((q[5]??0)+q[1]*.985),(q[4]??0)+q[2]*.1,z));
      if(variant==='titan'&&i%3!==1) add('windows',box(.0008,.0011,.002,side*(w*.996),y-t*.18,z));
    }
    for(const [x,y,r,start] of plan.drivePairs){
      // Each engine has an armoured mounting body, deep dark bell and a small actual disc.
      const zz=-.496;
      const px=side*x;
      add('hullDark',body([[start,.01,.012,.012,y,px],[-.411,r*1.08,r*1.06,r*1.06,y,px],[-.478,r*1.13,r*1.12,r*1.12,y,px]],1,.3));
      add('hullDark',at(zCylinder(r*1.14,r,.029,12,true),px,y,-.4815));
      add('engine',at(zCylinder(r*.77,r*.71,.003,12),px,y,-.492));
      nodes.push(new THREE.Vector3(px*L,y*L,zz*L));
    }
    // Purpose-specific AU silhouette geometry (all fictional).
    if(variant==='titan'){
      // Twin forward pylons and laterally spaced armoured modules give
      // the Titan negative space at the bow and a wide stepped capital profile.
      add('hull',body([[-.06,.028,.028,.025,-.012,.145],[.12,.041,.031,.029,-.018,.142],[.32,.031,.027,.027,-.021,.119],[.47,.014,.013,.017,-.018,.088]],side,.4));
      add('hullDark',body([[.11,.008,.009,.011,.018,.145],[.27,.015,.009,.011,.013,.131],[.43,.009,.006,.008,-.002,.103]],side,.22));
      add('accent',body([[.14,.012,.003,.002,.016,.158],[.24,.015,.003,.002,.011,.144],[.34,.007,.002,.002,.008,.127]],side,.21));
      add('hull',body([[-.36,.028,.020,.023,.048,.172],[-.22,.063,.028,.022,.049,.191],[.05,.058,.024,.02,.040,.187],[.18,.025,.014,.012,.027,.172]],side,.45));
      // Stepped dorsal service bays and inset armour ribs imply supercapital
      // engineering scale while respecting the original five material batches.
      for(const z of [-.26,-.155,-.05]){
        add('hullDark',box(.032,.004,.055,side*.083,.087,z));
        add('hull',box(.027,.006,.012,side*.083,.091,z-.018));
        add('hull',box(.027,.006,.012,side*.083,.091,z+.018));
        add('windows',box(.007,.002,.024,side*.083,.091,z));
      }
      // Dorsal command data link and inset gantry; geometry stays merged.
      add('hullDark',box(.013,.008,.13,side*.075,.094,-.16));
      add('hull',body([[-.22,.015,.012,.003,.106,.063],[-.10,.018,.019,.008,.106,.063],[.005,.009,.007,.005,.098,.05]],side,.27));
      add('hullDark',body([[-.40,.024,.023,.027,-.070,.103],[-.23,.045,.024,.039,-.083,.126],[.04,.041,.019,.038,-.081,.12],[.28,.016,.012,.017,-.051,.090]],side,.4));
      for(const z of [-.23,-.125,-.02,.09]){
        const [,w,t,,y=0,x=0]=sample(plan.shoulder,z);
        add('hullDark',box(.016,.009,.027,side*(x+w*.65),y+t+.004,z));
        add('accent',box(.007,.002,.013,side*(x+w*.65),y+t+.010,z));
      }
    }else if(variant==='omaha'){
      // Distinctive heavy forward cheeks and a central dorsal shoulder step.
      add('hull',body([[-.11,.032,.013,.010,.053,.089],[.05,.057,.023,.020,.054,.082],[.25,.043,.020,.017,.045,.078],[.37,.012,.012,.010,.035,.06]],side,.25));
    }else if(variant==='aegis'){
      // High aft swept sensor wing: deliberately not a gun-boom or dreadnought cheek.
      add('hull',body([[-.45,.027,.027,.011,.011,.167],[-.34,.041,.046,.016,.011,.19],[-.22,.023,.023,.014,.015,.142],[-.14,.010,.009,.008,.012,.117]],side,.38));
      add('hullDark',box(.006,.024,.019,side*.182,.072,-.33));
      add('windows',box(.013,.002,.007,side*.182,.085,-.33));
    }else if(variant==='valkyrie'){
      // Forward structural rails make a wide, readable window around the recessed nose.
      add('hullDark',body([[.08,.013,.010,.013,-.019,.086],[.26,.016,.014,.016,-.021,.083],[.495,.008,.009,.008,-.016,.057]],side,.34));
      add('accent',body([[.25,.008,.002,.002,-.005,.075],[.45,.005,.002,.002,-.004,.066]],side,.20));
    }else{
      // Directional faceted black side fairings and amber identification panels.
      add('hullDark',body([[-.45,.015,.028,.027,.016,.193],[-.27,.039,.028,.033,.015,.181],[-.08,.035,.021,.033,.009,.174],[.18,.016,.014,.016,-.006,.129]],side,.22));
      add('accent',body([[-.29,.012,.004,.002,.045,.180],[-.15,.023,.004,.002,.037,.166],[-.06,.009,.002,.002,.028,.153]],side,.15));
    }
  }
  const result=assemble(parts,palette,nodes,L,new THREE.Vector3(0,plan.muzzleY*L,muzzleZ*L),dark?0x65b9ff:0x4fb8ff);
  result.group.name=plan.name;
  return result;
}
