import {BoxGeometry,Group,Mesh,MeshStandardMaterial,CylinderGeometry,TorusGeometry,SphereGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fleetModels,fleetSlot} from '../arcade/civilian-fleet';
import {civilianCueHeight,showsMobileTrafficCue,type MobileTrafficCue} from '../mobile-traffic-cue';
import {civilianCar} from '../city/civilian-cars.mjs';
import {createCyclistRig} from './wild-ridge-cyclist';
import {VEHICLE,type Kind} from './fleet-dimensions';
export {VEHICLE,type Kind};
const smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
const rubber=new MeshStandardMaterial({color:0x191c1e,roughness:.91});
const glassMat=new MeshStandardMaterial({color:0x263d4a,roughness:.34});
const silver=new MeshStandardMaterial({color:0x8c9498,roughness:.46,metalness:.42});
const head=new MeshStandardMaterial({color:0xffe4ac,emissive:0x835a14,emissiveIntensity:.42});
const rear=new MeshStandardMaterial({color:0xd72d1f,emissive:0x952011,emissiveIntensity:.46});
const saddle=new MeshStandardMaterial({color:0x202024,roughness:.91});
const helm=new MeshStandardMaterial({color:0xf0e8cb,roughness:.46});
const dress=[0xca632f,0xdcc344,0x53768d,0x86ad98,0xa34a43,0xd8ddd6,0x7f8e5c,0x6173a0].map(color=>new MeshStandardMaterial({color}));
const cube=new BoxGeometry(), sphere=new SphereGeometry(.5,10,7);
function part(parent:Group,material:MeshStandardMaterial,x:number,y:number,z:number,w:number,h:number,l:number,ball=false){
 const m=new Mesh(ball?sphere:cube,material);m.position.set(x,y,z);m.scale.set(w,h,l);parent.add(m);return m;
}
const up=new Vector3(0,1,0);
const rodGeometry=new CylinderGeometry(1,1,1,7);
function rod(parent:Group,m:MeshStandardMaterial,r:number,a:[number,number,number],b:[number,number,number]){
 const from=new Vector3(...a),to=new Vector3(...b),dir=to.clone().sub(from),piece=new Mesh(rodGeometry,m);
 piece.position.copy(from).lerp(to,.5);piece.scale.set(r,dir.length(),r);piece.quaternion.setFromUnitVectors(up,dir.normalize());parent.add(piece);
}
function wheel(g:Group,x:number,y:number,z:number,r:number,thick:number,cycle=false){
 const tyre=new Mesh(cycle?new TorusGeometry(r-thick*.5,thick*.5,5,16):new CylinderGeometry(r,r,thick,12),rubber);
 tyre.rotation.z=cycle?0:Math.PI/2;tyre.rotation.y=cycle?Math.PI/2:0;tyre.position.set(x,y,z);g.add(tyre);
 const hub=new Mesh(new CylinderGeometry(r*(cycle?.14:.53),r*(cycle?.14:.53),thick+.02,10),silver);
 hub.rotation.z=Math.PI/2;hub.position.copy(tyre.position);g.add(hub);
 if(cycle)for(let i=0;i<6;i++){const a=i*Math.PI/3;rod(g,silver,.011,[x,y,z],[x,y+Math.cos(a)*(r-thick*.75),z+Math.sin(a)*(r-thick*.75)]);}
}
type CrashRig={rider:Group;bike:Group;front:Group;legs:Group[];arms:Group[]};
export const bikeRigs=new WeakMap<Group,CrashRig>();
export const cyclingRigs=new WeakMap<Group,ReturnType<typeof createCyclistRig>>();
/** Lightweight, non-graphic detached crash models. The normal bicycle stays
 * material-batched; these groups only draw for the hit bicycle. */
function buildBikeCrash(root:Group,paint:MeshStandardMaterial,jacket:MeshStandardMaterial,motorcycle=false){
 const rider=new Group(),bike=new Group(),front=new Group(),legs:Group[]=[],arms:Group[]=[];
 const vehicle=motorcycle?'Motorcycle':'Bicycle';
 rider.name=(motorcycle?'Motorcyclist':'Cyclist')+' | detached fall';bike.name=vehicle+' | kinked frame';front.name=vehicle+' | bent fork';
 root.add(rider,bike);bike.add(front);rider.visible=bike.visible=false;
 part(rider,jacket,0,.11,0,.36,.50,.28,true);
 part(rider,helm,0,.44,.035,.29,.29,.28,true);
 part(rider,glassMat,0,.45,.151,.23,.09,.05);
 part(rider,saddle,0,-.13,0,.31,.20,.24,true);
 for(const sign of [-1,1]){
  const arm=new Group();arm.position.set(sign*.14,.28,0);arms.push(arm);rider.add(arm);
  rod(arm,jacket,.065,[0,0,0],[sign*.115,-.24,.043]);
  rod(arm,jacket,.051,[sign*.115,-.24,.043],[sign*.17,-.43,.14]);
  part(arm,helm,sign*.18,-.445,.148,.074,.065,.075,true);
  const leg=new Group();leg.position.set(sign*.09,-.145,0);legs.push(leg);rider.add(leg);
  rod(leg,saddle,.086,[0,0,0],[sign*.07,-.26,.20]);
  rod(leg,saddle,.064,[sign*.07,-.26,.20],[sign*.105,-.50,.048]);
  part(leg,rubber,sign*.107,-.53,.096,.12,.085,.20,true);
 }
 wheel(bike,0,motorcycle?.32:.355,motorcycle?-.78:-.66,motorcycle?.32:.355,motorcycle?.16:.056,true);
 rod(bike,paint,.039,[0,.355,-.66],[0,.49,-.02]);
 rod(bike,paint,.043,[0,.355,-.66],[0,1.06,-.30]);
 rod(bike,paint,.049,[0,.49,-.02],[0,1.06,-.30]);
 rod(bike,paint,.055,[0,.49,-.02],[.12,.67,.063]);
 rod(bike,paint,.047,[0,1.06,-.30],[.04,.93,-.09]);
 part(bike,saddle,0,1.16,-.275,.16,.10,.22);
 part(bike,rear,0,1.10,-.44,.11,.11,.057);
 front.position.set(.10,.67,.049);
 wheel(front,0,-.315,motorcycle?.68:.58,motorcycle?.32:.355,motorcycle?.16:.056,true);
 rod(front,paint,.048,[0,0,0],[.025,.26,.23]);
 rod(front,silver,.044,[.025,.26,.23],[0,-.315,.58]);
 rod(front,paint,.045,[-.063,.25,-.15],[.025,.26,.23]);
 rod(front,silver,.027,[.025,.26,.23],[.021,.49,.365]);
 rod(front,silver,.026,[-.28,.49,.365],[.31,.49,.365]);
 part(front,head,0,.445,.47,.105,.105,.076,true);
 if(motorcycle){
  part(bike,silver,0,.54,-.06,.43,.30,.47);
  part(bike,paint,0,.95,.31,.43,.34,.70,true);
  part(bike,silver,-.26,.45,-.59,.11,.11,.53);
  part(bike,rear,0,.78,-.79,.24,.13,.07);
  part(front,head,.02,.29,.53,.36,.21,.18,true);
 }
 bikeRigs.set(root,{rider,bike,front,legs,arms});
}
export function restoreBike(root:Group){
 const rig=bikeRigs.get(root);if(!rig)return;
 root.children[0].visible=true;rig.rider.visible=rig.bike.visible=false;
}
export function poseBikeCrash(root:Group,age:number,push:number,heading:number,grade:number,riderPoint:readonly [number,number,number],bikePoint:readonly [number,number,number],height:number){
 const rig=bikeRigs.get(root)!;
 root.children[0].visible=false;rig.rider.visible=rig.bike.visible=true;
 root.rotation.set(-Math.atan(grade),heading,0,'YXZ');
 const inverse=root.quaternion.clone().invert();
 const down=smooth(age/.58),fold=smooth(age/.15),land=smooth((age-.34)/.57);
 rig.bike.position.set(...bikePoint).sub(root.position).applyQuaternion(inverse);
 rig.bike.rotation.set(-.73*Math.sin(Math.PI*smooth(age/.52))*(1-down*.68),push*.49*down,push*(-1.27*down+.22*Math.sin(age*16)*(1-land)),'YXZ');
 rig.front.rotation.set(-.52*fold,push*1.02*fold,-push*.72*fold,'YXZ');
 rig.rider.position.set(riderPoint[0],riderPoint[1]+height,riderPoint[2]).sub(root.position).applyQuaternion(inverse);
 rig.rider.rotation.set(-1.85*smooth(age/.68),push*1.07*smooth(age/.78),push*(-.30-1.15*smooth(age/.66)),'YXZ');
 for(let i=0;i<2;i++){
  const side=i===0?-1:1,flail=Math.sin(age*24+i*1.7)*(1-land);
  rig.arms[i].rotation.set(-.92+flail*.69,.22*side,side*(.64+.54*flail));
  rig.legs[i].rotation.set(.26+flail*.57,0,side*(.33+.28*flail));
 }
}
export function cueTraffic(cue:MobileTrafficCue|undefined,model:Group,kind:Kind,gap:number,opacity:number){
 const appearance=model.userData.fleetAppearance;
 if(!cue||!appearance||opacity<.65||!showsMobileTrafficCue(gap))return;
 const size=VEHICLE[kind];
 model.updateMatrix();cue.add(gap,model.matrix,size.width,civilianCueHeight(appearance),size.length);
}
export function setTrafficOpacity(model:Group,opacity:number){
 model.children[0].traverse(object=>{
  if(object instanceof Mesh)object.material.opacity=opacity;
 });
}
const amber=new MeshStandardMaterial({color:0xffad21,emissive:0xff9100,emissiveIntensity:1.6});
const flashers=new WeakMap<Group,Group>();
export function blink(model:Group,kind:Kind,stopped:boolean,time:number,opacity:number){
 let lamps=flashers.get(model);
 if(stopped&&!lamps){
  const spec=VEHICLE[kind];
  lamps=new Group();model.add(lamps);flashers.set(model,lamps);
  for(const side of [-1,1])part(lamps,amber,side*spec.width*.38,.85,-spec.length*.5-.02,.25,.14,.08);
 }
 if(lamps)lamps.visible=stopped&&opacity>.48&&time%.82<.41;
}
export function trafficModel(kind:Kind,index:number){
 const group=new Group(),root=new Group();root.name='Mountain mixed traffic | '+kind;root.add(group);
 const paint=dress[index%dress.length],jacket=dress[(index+3)%dress.length];
 if(kind==='bicycle'){
  root.userData.jacket=jacket.color.getHex();
  cyclingRigs.set(root,createCyclistRig(group,paint,jacket,index));
  buildBikeCrash(root,paint,jacket);
  root.visible=false;return root;
 }
 if(kind==='bus'||kind==='car'){
  const slot=fleetSlot(index,kind==='bus'?'bus':undefined);
  const appearance=fleetModels[slot],spec=VEHICLE[kind];
  const fleetBody=civilianCar(appearance.name,appearance.colour);
  fleetBody.scale.set(spec.width/appearance.width,1,spec.length/appearance.length);
  ((fleetBody.children[0] as Mesh).material as MeshStandardMaterial).alphaHash=true;
  root.userData.fleetAppearance=appearance.name;
  group.add(fleetBody);root.visible=false;
  return root;
 }
 {
  const moto=kind==='motorcycle',r=moto?.32:.355,tt=moto?.16:.056,ax=moto?.78:.66,y=moto?1.04:1.16;
  wheel(group,0,r,-ax,r,tt,true);wheel(group,0,r,ax,r,tt,true);
  rod(group,paint,moto?.083:.031,[0,r,-ax],[0,y-.21,-.28]);
  rod(group,paint,moto?.083:.031,[0,y-.21,-.28],[0,y-.2,.37]);
  rod(group,paint,moto?.083:.031,[0,y-.2,.37],[0,r,-.03]);
  rod(group,silver,moto?.074:.031,[0,r,ax],[0,y,.48]);
  rod(group,paint,moto?.083:.031,[0,r,-ax],[0,r,-.03]);
  rod(group,silver,.029,[-.31,y+.05,.50],[.31,y+.05,.50]);
  part(group,saddle,0,y,-.27,moto?.29:.16,.10,moto?.52:.22);
  if(moto){
   part(group,silver,0,.55,-.06,.43,.30,.47);
   part(group,paint,0,.95,.31,.43,.34,.70,true);
   part(group,head,0,1.00,.63,.38,.24,.19,true);
   part(group,rear,0,.78,-.79,.24,.13,.07);
   part(group,silver,-.26,.45,-.59,.11,.11,.53);
  }else{
   part(group,head,0,y-.05,.58,.14,.14,.10,true);
   part(group,rear,0,y-.06,-.44,.11,.11,.057);
  }
  const seated=y+.12;
  const chest=part(group,jacket,0,seated+.27,-.12,.37,.54,.30,true);chest.rotation.x=.28;
  part(group,helm,0,seated+.59,.015,.29,.29,.28,true);
  part(group,glassMat,0,seated+.59,.135,.23,.09,.042);
  for(const side of [-1,1]){
   rod(group,jacket,.066,[side*.135,seated+.39,-.087],[side*.25,y+.035,.47]);
   rod(group,saddle,.085,[side*.085,seated,-.22],[side*.175,seated-.18,.08]);
   rod(group,saddle,.069,[side*.175,seated-.18,.08],[side*.17,moto?.54:.44,-.12]);
   part(group,rubber,side*.17,moto?.54:.44,-.04,.10,.082,.20,true);
  }
 }
 root.userData.jacket=jacket.color.getHex();
 buildBikeCrash(root,paint,jacket,true);
 // Static details sharing a material are baked into one draw call per material.
 const batches=new Map<MeshStandardMaterial,Mesh[]>();
 for(const child of group.children){
  const mesh=child as Mesh;const material=mesh.material as MeshStandardMaterial;
  const batch=batches.get(material);if(batch)batch.push(mesh);else batches.set(material,[mesh]);
 }
 group.clear();
 for(const [material,parts] of batches){
  const partsWorld=parts.map(piece=>{piece.updateMatrix();return piece.geometry.clone().applyMatrix4(piece.matrix);});
  const fading=material.clone();fading.alphaHash=true;group.add(new Mesh(mergeGeometries(partsWorld)!,fading));
  partsWorld.forEach(g=>g.dispose());
  for(const piece of parts)if(piece.geometry!==cube&&piece.geometry!==sphere&&piece.geometry!==rodGeometry)piece.geometry.dispose();
 }
 root.visible=false;return root;
}
