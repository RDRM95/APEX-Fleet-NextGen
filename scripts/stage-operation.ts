import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { instantiateShip } from '@/rendering/ships';
import { buildHeroEnvironment,disposeEnvironment } from '@/rendering/environment';

const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
const camera=new T.PerspectiveCamera(40,16/9,.001,5000);
camera.position.set(-.74,.45,1.27);camera.lookAt(0,0,0);camera.updateMatrixWorld();
const pmrem=new T.PMREMGenerator(renderer);
const lightmap=pmrem.fromScene(new RoomEnvironment(),.04).texture;
const sprite=document.createElement('canvas');
sprite.width=sprite.height=128;
const ctx=sprite.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64);
for(const [stop,col] of [[0,'#ffffff'],[.09,'#ffffffee'],[.21,'#ffffff72'],[.46,'#ffffff26'],[1,'#ffffff00']] as const)g.addColorStop(stop,col);
ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
const tex=new T.CanvasTexture(sprite);
type Region='earth'|'palaven'|'thessia';
const draw=(region:Region)=>{
 const scene=new T.Scene();
 scene.environment=lightmap;
 scene.environmentIntensity=.41;
 const group=new T.Group();group.quaternion.copy(camera.quaternion);group.position.copy(camera.position);scene.add(group);
 const sky=buildHeroEnvironment(camera,false,region);
 scene.add(sky.group);
 const key=new T.DirectionalLight(0xffedd8,3.65);key.position.set(1,.72,-.9);
 const fill=new T.DirectionalLight(0xb4ccff,1.06);fill.position.set(-.95,.82,.45);
 group.add(key,key.target,fill,fill.target,new T.HemisphereLight(0x99c2ff,0x2a2235,.7));
 const team=region==='earth'?'alliance':region==='palaven'?'turian':'asari';
 function ship(kind:string,x:number,y:number,z:number,length:number,angle:number,elevation:number,bank:number){
  const built=instantiateShip(kind);
  const mount=new T.Group();
  mount.rotation.set(elevation,angle,bank,'YXZ');
  mount.position.set(x,y,-z);
  mount.scale.setScalar(length/built.lengthUnits);
  group.add(mount);mount.add(built.group);
  for (const [index,pt] of built.engineNodes.entries()){
   const scale=(built.glowScales?.[index]??1)*built.lengthUnits;
   for(const [size,tint,opacity] of [[.24,built.glowColor,.68],[.082,0x86e8ff,.92],[.038,0xffffff,.99]] as const){
    const halo=new T.Sprite(new T.SpriteMaterial({map:tex,color:tint,opacity,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,transparent:true}));
    halo.position.copy(pt); halo.position.z-=.007*built.lengthUnits;
    halo.scale.setScalar(size*scale);mount.add(halo);
   }
  }
 }
 const hero=region==='earth'?'alliance_dreadnought':region==='palaven'?'turian_cruiser':'asari_cruiser';
 ship(hero,.335,.05,1.51,region==='earth'?1.03:.90,-2.19,-.265,-.38);
 ship(team+'_frigate',.675,.403,2.52,.36,-2.31,-.22,-.25);
 ship(team+'_cruiser',.21,.684,3.19,.58,-2.36,-.235,-.25);
 ship(team+'_frigate',-.205,.52,3.34,.29,-2.32,-.19,-.34);
 ship(team+'_frigate',.174,-.334,2.77,.36,-2.42,-.17,-.25);
 ship(team+'_fighter',.097,-.106,1.21,.067,-2.44,-.195,-.25);
 ship(team+'_fighter',.201,-.138,1.36,.068,-2.35,-.16,-.27);
 renderer.render(scene,camera);
 const img=renderer.domElement.toDataURL('image/webp',.94);
 disposeEnvironment(sky);
 return img;
};
Object.assign(window,{renderShot:draw});
