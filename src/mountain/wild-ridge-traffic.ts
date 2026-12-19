import {civilianContact} from '../arcade-contact';
import {playerHalf} from '../player-footprint';
import {BoxGeometry,Group,Mesh,MeshStandardMaterial,CylinderGeometry,TorusGeometry,SphereGeometry,Vector3,type Object3D} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fleetModels,fleetSlot} from '../arcade/civilian-fleet';
import {civilianCueHeight,showsMobileTrafficCue,type MobileTrafficCue} from '../mobile-traffic-cue';
import {civilianCar} from '../city/civilian-cars.mjs';
import {sweptVehicleContact} from '../traffic-impact';
import {wrContactLeavesFace,wrRoadContactCorrection} from './wr-road-contact';
import {overlaps,protest,stopAfterCrash,type DriverSignals,type RoadProp} from '../civilian-driving';
import {createCyclistRig,cyclistCrashFlight} from './wild-ridge-cyclist';
import {h3Beats,integration,bypassAt,curvatureAt,END,map,obstacles,point,RUN_IN,sample,smooth,stationAtZ,worldYaw} from './canyon-road';

import {approachTrafficSpeed} from '../traffic-flow';
import type {WildRidgeIncident} from './wild-ridge-incidents';
import {body,propOccupancy,incidentOccupancy,chooseMountainLine,newPassingState,trafficSurface,type PassingState,type RoadOccupant} from './road-occupancy';

type Warning=(time:number,at:number|undefined,dz:number,dx:number,heavy:boolean)=>void;
export type TrafficWreck={highway:boolean,id:number,at:number,x:number,time:number,born:number,lastPlayerContact?:number};
type Delay=DriverSignals & {kick?:{at:number,side:number};wreck?:{at:number,x:number};time:number;dt:number;lag:number;before:number;speed:number;line:PassingState};
const delay=(speed:number):Delay=>({time:-Infinity,dt:0,lag:0,before:0,speed,line:newPassingState()});
function wreck(d:Delay,time:number,at:number,x:number){
 if(d.wreck)return;
 stopAfterCrash(d,time);d.wreck={at,x};
}
// Player impacts use the oriented sweep in hitPlayer, including the actual
// world height at bridges. All other bodies share this road-space snapshot.
function struck(me:RoadOccupant,world:readonly RoadOccupant[]){
 return world.find(o=>o!==me&&o.id!==me.id&&o.id!=='player'&&o.surface===me.surface&&
  Math.abs(o.station-me.station)<(o.length+me.length)*.5&&overlaps(body(me),body(o)));
}
function jolt(d:Delay,time:number,side:number,force:number,sideHit=false){
 if(d.wreck||d.kick&&time-d.kick.at<.75)return;
 const response=civilianContact(sideHit?'side':'rear',true,force);
 d.speed*=response.targetSpeedMultiplier;
 d.kick={at:time,side:side*response.targetSideSpeed};
}
// Transient displacement in the same road frame used by rendering and sweeps.
function recoil(d:Delay|undefined,time:number){
 if(!d?.kick)return 0;
 const t=Math.max(0,time-d.kick.at);
 return d.kick.side*t*Math.exp(-t/.51);
}
function follow(d:Delay,dt:number,time:number,cruise:number,scale:number,next:ReturnType<typeof chooseMountainLine>){
 if(next.warning)protest(d,time,d.speed);
 d.speed=approachTrafficSpeed(d.speed,next.speed/scale,dt);
 if(dt>0)d.speed=Math.min(d.speed,next.limit/scale/dt);
 d.before=d.lag;d.lag+=Math.max(0,(cruise-d.speed)*dt);d.time=time;d.dt=dt;
}
const lagAt=(d:Delay|undefined,time:number)=>!d?0:d.dt>0&&time<d.time?d.before+(d.lag-d.before)*Math.max(0,1+(time-d.time)/d.dt):d.lag;
type Kind='bus'|'car'|'bicycle'|'motorcycle';
type TrafficWindow={lo:number;trigger:number};
type BikeCrash={time:number;at:number;lane:number;push:-1|1;closingSpeed:number};
type Driver={id:number;kind:Kind;window:TrafficWindow;s0:number;x:number;v:number;born:number;hitAt:number;pack?:number;retired?:boolean;drift?:number;crash?:BikeCrash};
const DEFAULT_SEED=244;
const COLLISION_MIN_OPACITY=.55, CYCLIST_CUE_RANGE=180;
const VEHICLE:Record<Kind,{width:number;length:number;slow:number;fast:number}>={
 bus:{width:2.46,length:9.1,slow:14,fast:19},
 car:{width:1.84,length:4.05,slow:19,fast:28},
 bicycle:{width:.65,length:1.85,slow:5.4,fast:8.8},
 motorcycle:{width:.82,length:2.24,slow:15,fast:24},
};
const ARRIVALS_Z=integration?[410,1050,integration.regions[1].entryZ+350,integration.regions[2].entryZ+560,integration.regions[3].entryZ+420,integration.regions[3].entryZ+1050]:[92,910,1600,2785,3150,4350,7560,7994,8486];
const windows:TrafficWindow[]=ARRIVALS_Z.map(a=>{
 const lo=stationAtZ(a);return {lo,trigger:lo-215};
});
// The special stage finish is a race-only road from the forest exit.
const ROAD_START=sample(RUN_IN).z,ROAD_END=integration?integration.duel.start-100:sample(END).z;
const FORK=map.bypass[0][0],RETURN=map.bypass.at(-1)![0];
// Traffic should choose an open lane, not dissolve before the next blockage.
const sharedObstacles=obstacles.filter(o=>o.avoid&&(o.z<FORK||o.z>RETURN));
function openLane(s:number,x:number,width:number,length:number,live?:readonly RoadOccupant[]){
 let turn=0;
 for(const obstacle of sharedObstacles){
  if(live&&obstacle.kind==='breakdown')continue;
  if(Math.abs(x-obstacle.u)>width*.5+obstacle.width*.5+.30)continue;
  const buffer=(obstacle.span+length)*.5+2;
  turn=Math.max(turn,smooth((buffer+28-Math.abs(s-obstacle.at))/28));
 }
 return x*(1-turn);
}
const KINDS:Kind[]=['bus','car','bicycle','motorcycle'];
function rng(seed:number){
 let state=seed>>>0;return ()=>{state=(state+0x6d2b79f5)>>>0;let n=Math.imul(state^state>>>15,1|state);n^=n+Math.imul(n^n>>>7,61|n);return ((n^n>>>14)>>>0)/4294967296;};
}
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
const bikeRigs=new WeakMap<Group,CrashRig>();
const cyclingRigs=new WeakMap<Group,ReturnType<typeof createCyclistRig>>();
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
function restoreBike(root:Group){
 const rig=bikeRigs.get(root);if(!rig)return;
 root.children[0].visible=true;rig.rider.visible=rig.bike.visible=false;
}
function poseBikeCrash(root:Group,age:number,push:number,heading:number,grade:number,riderPoint:readonly [number,number,number],bikePoint:readonly [number,number,number],height:number){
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
function cueTraffic(cue:MobileTrafficCue|undefined,model:Group,kind:Kind,gap:number,opacity:number){
 const appearance=model.userData.fleetAppearance;
 if(!cue||!appearance||opacity<.65||!showsMobileTrafficCue(gap))return;
 const size=VEHICLE[kind];
 model.updateMatrix();cue.add(gap,model.matrix,size.width,civilianCueHeight(appearance),size.length);
}
function setTrafficOpacity(model:Group,opacity:number){
 model.children[0].traverse(object=>{
  if(object instanceof Mesh)object.material.opacity=opacity;
 });
}
const amber=new MeshStandardMaterial({color:0xffad21,emissive:0xff9100,emissiveIntensity:1.6});
const flashers=new WeakMap<Group,Group>();
function blink(model:Group,kind:Kind,stopped:boolean,time:number,opacity:number){
 let lamps=flashers.get(model);
 if(stopped&&!lamps){
  const spec=VEHICLE[kind];
  lamps=new Group();model.add(lamps);flashers.set(model,lamps);
  for(const side of [-1,1])part(lamps,amber,side*spec.width*.38,.85,-spec.length*.5-.02,.25,.14,.08);
 }
 if(lamps)lamps.visible=stopped&&opacity>.48&&time%.82<.41;
}
function trafficModel(kind:Kind,index:number){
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

// Civilian traffic has a destination on the far side, not a race spawn
// window at the fork. Each vehicle crosses the junction without changing
// identity or being culled when the racer leaves the asphalt.
export function createWildRidgeTraffic(scene:Object3D){
 const start=FORK,finish=RETURN;
 const entries=[
  {kind:'bus',z:start-155,v:16,lane:-2.2},
  {kind:'car',z:start-257,v:18,lane:-2.22},
  {kind:'car',z:start+625,v:16,lane:2.19},
  {kind:'bus',z:finish+255,v:14,lane:2.21},
  {kind:'car',z:start-368,v:17,lane:-2.23},
 ] as const;
 const cars=entries.map(({kind},i)=>{
  const model=trafficModel(kind,4+i);model.name='Civilian | open hillside road '+i;scene.add(model);return model;
 });
 const hitAt=new Map<number,number>();
 let born=Infinity,previous=-Infinity;
 let state: {id:number;kind:'bus'|'car';z:number;x:number;y:number;speed:number;visible:boolean;opacity:number}[]=[];
 const waits=entries.map(e=>delay(e.v));let live:readonly RoadOccupant[]|undefined;
 const at=(i:number,time:number)=>waits[i].wreck?.at??entries[i].z+(entries[i].lane<0?1:-1)*(entries[i].v*Math.max(0,time-born)-lagAt(waits[i],time));
 const laneX=(i:number,z:number,time=waits[i].time)=>{
  const entry=entries[i],spec=VEHICLE[entry.kind];
  const home=z<FORK||z>RETURN?openLane(stationAtZ(z),-entry.lane,spec.width,spec.length,live):-entry.lane;
  return waits[i].wreck?.x??home+Math.max(-.62,Math.min(.62,recoil(waits[i],time)));
 };
 const poseAt=(i:number,z:number)=>bypassAt(z,-laneX(i,z));
 const valid=(z:number)=>z>ROAD_START&&z<ROAD_END;
 const reset=()=>{born=Infinity;previous=-Infinity;hitAt.clear();entries.forEach((e,i)=>{waits[i]=delay(e.v);});live=undefined;state=[];for(const car of cars)car.visible=false;};
 const update=(s:number,time:number,cue?:MobileTrafficCue)=>{
  const player=sample(s);
  if(s+30<previous)reset();previous=s;
  if(!Number.isFinite(born)&&player.z>=start-490&&player.z<finish+490)born=time;
  state=entries.map((entry,i)=>{
   const z=at(i,time),model=cars[i],pose=valid(z)?poseAt(i,z):null;
   const range=pose?Math.hypot(pose.x-player.x,pose.y-player.y,pose.z-player.z):Infinity;
   model.visible=Number.isFinite(born)&&range<785;
   const opacity=model.visible?(1-smooth((range-570)/215))*smooth((time-born)/.8):0;
   if(model.visible&&pose){
    setTrafficOpacity(model,opacity);
    blink(model,entry.kind,!!waits[i].wreck,time,opacity);
    model.position.set(pose.x,pose.y+.035,pose.z);
    model.rotation.set(-Math.atan(pose.grade)*(entry.lane<0?1:-1),pose.heading+(entry.lane<0?0:Math.PI)+recoil(waits[i],time)*.14,0,'YXZ');
    if(entry.lane<0&&!(player.z>FORK&&player.z<RETURN))cueTraffic(cue,model,entry.kind,stationAtZ(z)-s,opacity);
   }
   return {id:i,kind:entry.kind,z,x:pose?.x??0,y:pose?.y??0,speed:waits[i].speed,crashed:!!waits[i].wreck,visible:model.visible,opacity};
  });
 };
 const occupants=(time:number):RoadOccupant[]=>!Number.isFinite(born)?[]:entries.flatMap((e,i)=>{
  const z=at(i,time);if(!valid(z))return [];
  const station=stationAtZ(z),spec=VEHICLE[e.kind],forward=e.lane<0?1:-1;
  const scale=Math.max(.5,stationAtZ(z+.5)-stationAtZ(z-.5));
  const x=laneX(i,z);
  return [{id:'highway:'+i,station,x,speed:forward*waits[i].speed*scale,width:spec.width,length:spec.length,surface:trafficSurface(station,true),publicRoad:true}];
 });
 const stepDecision=(dt:number,time:number,world:readonly RoadOccupant[],warn?:Warning)=>{
  live=world;
  for(const actor of occupants(time-dt)){
   const i=Number(actor.id.slice(8)),e=entries[i],d=waits[i],dir=e.lane<0?1:-1,z=at(i,time-dt);
   const scale=Math.max(.5,stationAtZ(z+.5)-stationAtZ(z-.5));
   if(d.wreck)continue;
   const other=struck(actor,world);
   if(other)jolt(d,time,Math.sign(actor.x-other.x)||1,.76);
   // The public road has one legal lane each way. Reverse the longitudinal
   // axis for oncoming traffic when applying the same following rule.
   const along=(o:RoadOccupant)=>({...o,station:o.station*dir,speed:o.speed*dir});
   const me=along(actor),rows=dir>0?world:world.map(along);
   const next=chooseMountainLine(me,me.x,e.v*scale,dt,d.line,rows,false,false);
   follow(d,dt,time,e.v,scale,next);
   if(d.hornAt===time)warn?.(time,d.hornAt,actor.station,actor.x,e.kind==='bus');
  }
 };
 const inspect=()=>state;
 // Only yield contacts on shared asphalt or near the merging lanes. Compare
 // in world space so a civilian up on the shelf cannot hit a car in the ford.
 const hitPlayer=(s0:number,u0:number,s1:number,u1:number,t0:number,t1:number,playerYawOffset=0)=>{
  if(!Number.isFinite(born)||t1-born<.4)return null;
  const p0=point(s0,u0),p1=point(s1,u1);
  const heading=sample((s0+s1)*.5).heading,playerYaw=worldYaw(heading+playerYawOffset);
  let face:ReturnType<typeof sweptVehicleContact>;
  let first=Infinity,pick=-1,side:-1|1=1,contactKind:'rear'|'side'='side',playerIsTrailing=false;
  for(let i=0;i<entries.length;i++){
   const entry=entries[i],z0=at(i,t0),z1=at(i,t1),z=(z0+z1)*.5;
   if(!valid(z)||Math.abs(z-sample(s1).z)>13)continue;
   const a=poseAt(i,z0),b=poseAt(i,z1),spec=VEHICLE[entry.kind];
   const touch=sweptVehicleContact(p0[0]-a.x,p0[2]-a.z,p1[0]-b.x,p1[2]-b.z,
    playerHalf.x,playerHalf.z,playerYaw,spec.width*.5,spec.length*.5,poseAt(i,z).heading);
   if(!touch||wrContactLeavesFace(touch)||touch.time>=first)continue;
   const t=touch.time;
   if(Math.abs((p0[1]-a.y)*(1-t)+(p1[1]-b.y)*t)>1.2)continue;
   const dx=(a.x-p0[0])*(1-t)+(b.x-p1[0])*t,dz=(a.z-p0[2])*(1-t)+(b.z-p1[2])*t;
   side=(Math.sign(-dx*Math.cos(heading)-dz*Math.sin(heading))||1) as -1|1;
   first=t;pick=i;face=touch;contactKind=touch.kind;playerIsTrailing=sample(s0).z<=z0;
  }
  if(pick<0||!face)return null;
  const fresh=t1-(hitAt.get(pick)??-Infinity)>=1;
  hitAt.set(pick,t1);
  const target=pick,entry=entries[target];
  const contact={kind:entry.kind,side,speed:waits[target].speed,id:target,contactKind,playerIsTrailing,oncoming:entry.lane>0};
  return {...contact,...wrRoadContactCorrection(s1,u1,p1,face),fresh,applyTarget(force:number){
   if(fresh)jolt(waits[target],t1,contact.side,force,contact.contactKind==='side');
  }};
 };
 const wrecks=():TrafficWreck[]=>waits.flatMap((d,id)=>d.wreck?
  [{highway:true,id,...d.wreck,time:d.crashedAt!,born,lastPlayerContact:hitAt.get(id)}]:[]);
 function restoreWrecks(rows:TrafficWreck[]){
  for(const r of rows)if(r.highway&&waits[r.id]&&valid(r.at)){
   born=r.born;
   if(r.lastPlayerContact!==undefined)hitAt.set(r.id,r.lastPlayerContact);
   wreck(waits[r.id],r.time,r.at,r.x);
  }
 }
 return {update,inspect,reset,hitPlayer,occupants,stepDecision,wrecks,restoreWrecks};
}

function seedDrivers(seed:number):Driver[]{
 const random=rng(seed), order=[...KINDS];
 const shuffle=()=>{for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}};
 const result:Driver[]=[];
 windows.forEach((window,i)=>{
  if(i%4===0)shuffle();
  const kind=order[i%4], spec=VEHICLE[kind];
  const side=random()<.5?-1:1;
  const x=side*((kind==='bicycle'||kind==='motorcycle'?3.64:3.38)+random()*.34);
  // Seeded identities and arrival windows; they travel beyond the arrival area.
  const s0=window.lo+6+random()*18,v=spec.slow+random()*(spec.fast-spec.slow);
  result.push({id:i,kind,window,s0,x,v,pack:kind==='bicycle'?i:undefined,
   drift:kind==='bicycle'?s0+42+(seed+i*11)%16:undefined,born:Infinity,hitAt:-Infinity});
  if(kind==='bicycle'&&(i+seed)%5!==0){
   // Stagger two teammates without perturbing the original seeded vehicle mix.
   for(let j=1;j<=2;j++)result.push({id:100+i*3+j,kind,window,s0:s0+j*(6.2+j*.65),
    x:x-side*(j===1?.47:.18),v,pack:i,born:Infinity,hitAt:-Infinity});
  }
 });
 if(h3Beats){
  const lo=stationAtZ(2892),window={lo,trigger:lo-145};
  // Tea descent after the closed bend. A staggered pair holds the right edge.
  for(let i=0;i<2;i++)result.push({id:210+i,kind:'bicycle',window,s0:lo+13*i,
   x:3.6+.42*i,v:7.4,pack:210,born:Infinity,hitAt:-Infinity});
 }
 return result;
}

export function createMountainRaceTraffic(scene:Object3D){
 const root=new Group();root.name='Wild Ridge | mixed route vehicles';scene.add(root);
 // Fixed model pool: three encounters per type, bicycles may ride in threes.
 const models=Object.fromEntries(KINDS.map((kind,i)=>[kind,Array.from({length:kind==='bicycle'?9:3},(_,j)=>trafficModel(kind,i*2+j))])) as Record<Kind,Group[]>;
 for(const kind of KINDS)for(const group of models[kind])root.add(group);
 const waits=new Map<number,Delay>();let live:readonly RoadOccupant[]|undefined;
 let drivers:Driver[], assignments:Group[], oldS=-Infinity, replaySeed=DEFAULT_SEED;
 const reset=(seed=DEFAULT_SEED)=>{
  waits.clear();live=undefined;replaySeed=seed;drivers=seedDrivers(seed);const used={bus:0,car:0,bicycle:0,motorcycle:0};
  assignments=drivers.map(({kind})=>models[kind][used[kind]++]);oldS=-Infinity;
  for(const child of root.children){child.visible=false;restoreBike(child as Group);}
 };
 const actorS=(driver:Driver,t:number)=>waits.get(driver.id)?.wreck?.at??driver.s0+Math.max(0,t-driver.born)*driver.v-lagAt(waits.get(driver.id),t);
 const active=(driver:Driver,at:number)=>!driver.retired&&at>=driver.window.lo&&at<END;
 const fade=(driver:Driver,at:number,playerS:number,t:number)=>
  smooth((t-driver.born)/.64)*(1-smooth((Math.abs(at-playerS)-250)/65));
 const laneAt=(driver:Driver,at:number)=>{
  const spec=VEHICLE[driver.kind],z=sample(at).z;
  if(z>FORK&&z<RETURN)return driver.x;
  // One rider sometimes checks the center line, then tucks back in.
  const move=driver.drift===undefined?0:smooth((at-driver.drift)/13)*(1-smooth((at-driver.drift-10)/17));
  const preferred=driver.x*(1-.94*move);
  let x=openLane(at,preferred,spec.width,spec.length,live);
  if(live&&(driver.kind==='motorcycle'||driver.kind==='bicycle'))for(const w of live){
   if(!w.id.startsWith('wreck:')||Math.abs(w.x-x)>(w.width+spec.width)*.5+.30)continue;
   x*=1-smooth(((w.length+spec.length)*.5+30-Math.abs(w.station-at))/28);
  }
  return x;
 };
 const contactLane=(driver:Driver,at:number,time:number)=>{
  const road=sample(at),lane=laneAt(driver,at),margin=VEHICLE[driver.kind].width*.5+1.0;
  const d=waits.get(driver.id);
  if(d?.wreck)return d.wreck.x;
  const shift=(d?.line.x??0)+recoil(d,time);
  return !shift?lane:Math.max(-road.leftHalf+margin,Math.min(road.rightHalf-margin,lane+shift));
 };
 const occupants=(time:number):RoadOccupant[]=>drivers.flatMap(driver=>{
  if(!Number.isFinite(driver.born)||driver.crash)return [];
  const station=actorS(driver,time);if(!active(driver,station))return [];
  const spec=VEHICLE[driver.kind];
  return [{id:'mixed:'+driver.id,station,x:contactLane(driver,station,time),speed:waits.get(driver.id)?.speed??driver.v,width:spec.width,length:spec.length,surface:trafficSurface(station,true),publicRoad:true}];
 });
 const stepDecision=(dt:number,time:number,world:readonly RoadOccupant[],warn?:Warning)=>{
  live=world;
  for(const me of occupants(time-dt)){
   const id=Number(me.id.slice(6)),driver=drivers.find(d=>d.id===id)!;
   let d=waits.get(id);if(!d){d=delay(driver.v);waits.set(id,d);}
   if(d.wreck)continue;
   const other=struck(me,world);
   if(other)jolt(d,time,Math.sign(me.x-other.x)||1,.76);
   const home=laneAt(driver,me.station);
   const next=chooseMountainLine(me,home,driver.v,dt,d.line,world);
   // The planner starts at the displaced pose. Keep only its steering
   // contribution so the impact isn't integrated twice.
   if(d.kick&&time-d.kick.at<.48)d.line.x=me.x-home-recoil(d,time-dt);
   else d.line.x-=recoil(d,time-dt);
   follow(d,dt,time,driver.v,1,next);
   if(d.hornAt===time&&driver.kind!=='bicycle')warn?.(time,d.hornAt,me.station,me.x,driver.kind==='bus');
  }
 };
 const forkInterior=(z:number)=>z>FORK&&z<RETURN;
 const travelPose=(driver:Driver,at:number,lane=laneAt(driver,at))=>{
  const road=sample(at);
  if(forkInterior(road.z)){
   const branch=bypassAt(road.z,-lane);
   return {p:[branch.x,branch.y+.035,branch.z] as const,heading:branch.heading,grade:branch.grade,bank:0};
  }
  return {p:point(at,lane,.035),heading:worldYaw(road.heading),grade:road.grade,bank:road.bank};
 };
 const update=(s:number,time:number,cue?:MobileTrafficCue)=>{
  if(s+30<oldS)reset(replaySeed);oldS=s;
  drivers.forEach((driver,i)=>{
   if(!Number.isFinite(driver.born)&&s>=driver.window.trigger&&s<driver.window.lo-55)driver.born=time;
   const at=actorS(driver,time), model=assignments[i];
   if(driver.pack===210 && Number.isFinite(driver.born) && s-at>=315)driver.retired=true;
   if(driver.crash){
    const {time:hit,at:origin,lane,push,closingSpeed}=driver.crash,age=Math.max(0,time-hit);
    model.visible=Math.abs(origin-s)<280;
    if(model.visible){
     const crashPose=travelPose(driver,origin,lane),flight=cyclistCrashFlight(age,driver.v,closingSpeed);
     const launchAt=Math.min(END,origin+flight.forward),road=sample(launchAt);
     // Avoid burying the rider in the outside cut when their impact pushes
     // toward the rock side of a narrow lane. Keep the airborne arc readable.
     const across=Math.max(-road.leftHalf-.25,Math.min(road.rightHalf+.25,lane-push*flight.side));
     const rider=travelPose(driver,launchAt,across).p;
     const bike=travelPose(driver,origin+.95*smooth(age/.85),lane-push*.87*smooth(age/.75)).p;
     model.position.set(...crashPose.p);
     poseBikeCrash(model,age,push,crashPose.heading,crashPose.grade,rider,[bike[0],bike[1]+.05+.26*Math.sin(Math.PI*smooth(age/.69)),bike[2]],flight.height);
    }
    return;
   }
   model.visible=Number.isFinite(driver.born)&&active(driver,at)&&Math.abs(at-s)<315;
   if(!model.visible)return;
   const opacity=fade(driver,at,s,time);
   blink(model,driver.kind,!!waits.get(driver.id)?.wreck,time,opacity);
   const pose=travelPose(driver,at,contactLane(driver,at,time));
   const rig=cyclingRigs.get(model);
   if(rig){
    const laneChange=(laneAt(driver,at+1.6)-laneAt(driver,at-1.6))/3.2;
    const turn=forkInterior(sample(at).z)?0:-curvatureAt(at);
    rig.apply(at-driver.s0,waits.get(driver.id)?.speed??driver.v,turn-laneChange*.085,pose.grade,opacity);
   }else setTrafficOpacity(model,opacity);
   model.position.set(...pose.p);
   model.rotation.set(-Math.atan(pose.grade),pose.heading+recoil(waits.get(driver.id),time)*.14,pose.bank,'YXZ');
   if(!forkInterior(sample(s).z)&&!forkInterior(sample(at).z))cueTraffic(cue,model,driver.kind,at-s,opacity);
  });
 };
 const visitCollisionCyclists=(s:number,time:number,add:(x:number,y:number,z:number,width:number,height:number,maxDistance:number)=>void)=>{
  for(let i=0;i<drivers.length;i++){
   const driver=drivers[i],model=assignments[i];
   if(driver.kind!=='bicycle'||driver.crash||!model.visible||time-driver.hitAt<1)continue;
   const at=actorS(driver,time),gap=at-s;
   if(gap< -2||gap>CYCLIST_CUE_RANGE||!active(driver,at)||fade(driver,at,s,time)<COLLISION_MIN_OPACITY)continue;
   // The mixed-traffic root is at world identity; use the rider's current posed lane,
   // not its spawn point or a separate road sample (notably at the hillside bypass).
   const {x,y,z}=model.position;
   add(x,y+.96,z,1.05,1.92,CYCLIST_CUE_RANGE);
  }
 };
 const hitPlayer=(fromS:number,fromX:number,toS:number,toX:number,fromTime:number,toTime:number,playerYawOffset=0)=>{
  let face:ReturnType<typeof sweptVehicleContact>;
  let best=Infinity,pick:Driver|undefined,contactKind:'rear'|'side'='side',playerIsTrailing=false;
  const p0=point(fromS,fromX),p1=point(toS,toX);
  const playerYaw=worldYaw(sample((fromS+toS)*.5).heading+playerYawOffset);
  for(const driver of drivers){
   if(!Number.isFinite(driver.born)||driver.crash)continue;
   const a=actorS(driver,fromTime),b=actorS(driver,toTime),spec=VEHICLE[driver.kind];
   if(!active(driver,a)||Math.max(fromS,toS)<a-9||Math.min(fromS,toS)>b+9)continue;
   if(fade(driver,b,toS,toTime)<COLLISION_MIN_OPACITY)continue;
   const vehicle0=travelPose(driver,a,contactLane(driver,a,fromTime)),vehicle1=travelPose(driver,b,contactLane(driver,b,toTime));
   // Use the actual chassis while steering or sliding. The public highway
   // can share the race station without sharing the race surface.
   const touch=sweptVehicleContact(
    p0[0]-vehicle0.p[0],p0[2]-vehicle0.p[2],p1[0]-vehicle1.p[0],p1[2]-vehicle1.p[2],
    playerHalf.x,playerHalf.z,playerYaw,spec.width*.5,spec.length*.5,travelPose(driver,(a+b)*.5).heading);
   if(!touch||wrContactLeavesFace(touch)||touch.time>=best)continue;
   const t=touch.time;
   if(Math.abs((p0[1]-vehicle0.p[1])*(1-t)+(p1[1]-vehicle1.p[1])*t)>1.2)continue;
   best=t;pick=driver;face=touch;contactKind=touch.kind;playerIsTrailing=fromS<=a;
  }
  if(!pick||!face)return null;
  const fresh=toTime-pick.hitAt>=1;
  pick.hitAt=toTime;
  const time=fromTime+(toTime-fromTime)*best;
  const side=(-Math.sign((fromX+(toX-fromX)*best)-contactLane(pick,actorS(pick,time),time))||Math.sign(pick.x)||1) as -1|1;
  if(fresh&&(pick.kind==='bicycle'||pick.kind==='motorcycle')){
   const at=actorS(pick,time);
   const approach=Math.max(0,(toS-fromS)/Math.max(.001,toTime-fromTime)-pick.v);
   pick.crash={time,at,lane:contactLane(pick,at,time),push:-side as -1|1,closingSpeed:approach};
  }
  const target=pick,contact={side,distance:fromS+(toS-fromS)*best,speed:waits.get(target.id)?.speed??target.v,kind:target.kind,id:target.id,contactKind,playerIsTrailing,oncoming:false};
  return {...contact,...wrRoadContactCorrection(toS,toX,p1,face),fresh,applyTarget(force:number){
   if(fresh&&!target.crash){
    const d=waits.get(target.id)??delay(target.v);
    jolt(d,toTime,side,force,contact.contactKind==='side');waits.set(target.id,d);
   }
  }};
 };
 reset();
 const visitPassActors=(s:number,time:number,visit:(id:number,type:number,width:number,at:number,wx:number,wy:number,wz:number)=>void)=>{
  for(let i=0;i<drivers.length;i++){
   const row=drivers[i],m=assignments[i];
   if(!m.visible||row.crash)continue;
   const at=actorS(row,time);
   if(Math.abs(at-s)>90||fade(row,at,s,time)<.25)continue;
   visit(row.id,row.kind==='bus'?1:0,VEHICLE[row.kind].width,at,m.position.x,m.position.y,m.position.z);
  }
 };
 const inspect=(s:number,time:number)=>drivers.flatMap((driver,i)=>assignments[i].visible?[{id:driver.id,kind:driver.kind,s:driver.crash?.at??actorS(driver,time),
  x:driver.crash?.lane??contactLane(driver,actorS(driver,time),time),speed:driver.crash?0:waits.get(driver.id)?.speed??driver.v,
  gap:(driver.crash?.at??actorS(driver,time))-s,opacity:driver.crash?1:fade(driver,actorS(driver,time),s,time),
  pack:driver.pack,jacket:assignments[i].userData.jacket as number|undefined,crashed:!!driver.crash||!!waits.get(driver.id)?.wreck,launchPosition:driver.crash?bikeRigs.get(assignments[i])?.rider.getWorldPosition(new Vector3()).toArray():undefined}]:[]);
 const wrecks=():TrafficWreck[]=>drivers.flatMap(driver=>{
  const d=waits.get(driver.id);
  if(!d?.wreck)return [];
  return [{highway:false,id:driver.id,...d.wreck,time:d.crashedAt!,born:driver.born,
   lastPlayerContact:Number.isFinite(driver.hitAt)?driver.hitAt:undefined}];
 });
 function restoreWrecks(rows:TrafficWreck[]){
  for(const r of rows)if(!r.highway){
   const driver=drivers.find(a=>a.id===r.id);
   if(!driver||!active(driver,r.at))continue;
   const d=delay(0);
   driver.born=r.born;driver.hitAt=r.lastPlayerContact??-Infinity;
   wreck(d,r.time,r.at,r.x);waits.set(r.id,d);
  }
 }
 return {root,reset,update,hitPlayer,inspect,occupants,stepDecision,visitCollisionCyclists,visitPassActors,wrecks,restoreWrecks};
}

// Snapshot once before advancing any AI. All three owners see the same poses,
// including the displaced wrecks consumed by collision, not their spawn anchors.
export function stepWildRidgeTrafficFrame(
 dt:number,time:number,playerStation:number,playerSpeed:number,incidents:readonly WildRidgeIncident[],
 mixed:ReturnType<typeof createMountainRaceTraffic>,highway:ReturnType<typeof createWildRidgeTraffic>,
 rival:ReturnType<typeof import('./wild-ridge-rival').createWildRidgeRivalMotion>,
 playerX?:number,props:readonly RoadProp[]=[],warn?:Warning,
){
 const world=[...incidentOccupancy(incidents),...mixed.occupants(time-dt),...highway.occupants(time-dt),...rival.occupants()];
 const traffic=world.slice();
 if(playerX!==undefined)traffic.push({id:'player',station:playerStation,x:playerX,speed:playerSpeed,
  width:2*playerHalf.x,length:2*playerHalf.z,surface:'race'});
 for(let i=0;i<props.length;i++)if(props[i].avoid)traffic.push(propOccupancy(props[i],'prop:'+i));
 const horn:Warning=(t,at,s,x,heavy)=>warn?.(t,at,s-playerStation,x-(playerX??0),heavy);
 mixed.stepDecision(dt,time,traffic,horn);highway.stepDecision(dt,time,traffic,horn);
 return rival.step(dt,playerStation,playerSpeed,world);
}
