import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getShipTemplate } from '@/rendering/ships';

/** Compare structural mid-distance outlines after normalizing each class to
 * the same length. Lights, markings and plating do not count toward this
 * silhouette difference. AU capitals must have distinct structures. */
function silhouette(id: string): number[] {
  const ship=getShipTemplate(id), group=ship.group;
  group.updateMatrixWorld(true);
  const box=new THREE.Box3(), faces:THREE.Vector3[][]=[];
  group.traverse(o=>{
    const m=o as THREE.Mesh;
    if(!m.isMesh||!['hull','hullDark','carapace','reaper-static-arms'].includes(m.name))return;
    const p=m.geometry.getAttribute('position'), idx=m.geometry.index;
    const vertex=(i:number)=>new THREE.Vector3().fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(m.matrixWorld);
    for(let i=0;i<(idx?.count??p.count);i+=3){
      const a=vertex(i), b=vertex(i+1), c=vertex(i+2);
      for(const point of [a,b,c])box.expandByPoint(point);
      faces.push([a,b,c]);
    }
  });
  const length=box.max.z-box.min.z, centre=(box.min.z+box.max.z)/2;
  const values:number[]=[];
  for(const share of [-.4,-.28,-.12,.04,.20,.34,.44]){
    const z=centre+share*length;
    let width=0,lo=Infinity,hi=-Infinity;
    for(const [a,b,c] of faces)for(const [u,v] of [[a,b],[b,c],[c,a]]){
      if((u.z-z)*(v.z-z)>0||u.z===v.z)continue;
      const t=(z-u.z)/(v.z-u.z);
      const x=THREE.MathUtils.lerp(u.x,v.x,t)/length,y=THREE.MathUtils.lerp(u.y,v.y,t)/length;
      width=Math.max(width,Math.abs(x));lo=Math.min(lo,y);hi=Math.max(hi,y);
    }
    values.push(width,Number.isFinite(hi-lo)?hi-lo:0);
  }
  return values;
}
const difference=(a:number[],b:number[])=>Math.sqrt(a.reduce((sum,p,i)=>sum+(p-b[i])**2,0)/a.length);

describe('original faction silhouettes',()=>{
  it.each([
    ['prothean_cruiser','prothean_dreadnought'],
    ['past_cycle_cruiser','past_cycle_dreadnought'],
    ['player_civ_cruiser','player_civ_dreadnought'],
    ['skynet_hunter','skynet_harvester'],
    ['salarian_cruiser','salarian_dreadnought'],
  ])('%s and %s differ visibly at equal scale', (a,b)=>{
    expect(difference(silhouette(a),silhouette(b))).toBeGreaterThan(.035);
  });
  it.each([
    ['geth_dreadnought','geth_cruiser',.015],
    ['geth_dreadnought','geth_frigate',.027],
    ['geth_cruiser','geth_frigate',.020],
    ['cerberus_cruiser','cerberus_carrier',.032],
    ['cerberus_dreadnought','cerberus_atlas',.033],
    ['reaper_capital','harbinger',.020],
  ] as const)('%s and %s retain distinct class proportions', (a,b,minimum)=>{
    expect(difference(silhouette(a),silhouette(b))).toBeGreaterThan(minimum);
  });
  it('the original Ascendant AU model is not a scaled Harbinger',()=>{
    expect(difference(silhouette('harbinger'),silhouette('reaper_ascendant'))).toBeGreaterThan(.025);
  });
});
