import * as T from 'three';
import {Kit,train,vehicle,twoWheelRider} from './kit';
import {iron,cruise,shipPosition,cable,ropeway,railway} from './places';
import {access,cycleway,frontages,localEdges,bridgeCycle,bridgePath,pathHeight} from './network';
import {haiching} from './haiching';
import {flyingRider} from './rider-fall';
import {familySedans} from './sedan';
import {dayStops} from './day-stops';
import {scooterWardrobe} from './scooter-rider';
import {dayFleet} from './day-fleet';
import {coachFinish} from './crossing-cars';
import type {Afterglow} from './afterglow';
import {model} from './world';
import {finish,point,roadGrade,sample} from './route';
import type {Drive} from './drive';
import {meetVehicle} from './vehicle-contact';
import {playerHalf,playerProjectedHalfWidth} from '../player-footprint';
import {overlaps,type Obstacle,type RoadProp} from '../civilian-driving';
import {rivalHalf,type PursuitCar} from './rival';
import {deflectDriver,driveCivilian,driverState,trafficLine,type Driver} from './road-users';
export {trafficLine,scooterLine} from './road-users';

type Kind=Parameters<typeof vehicle>[1]|'pickup';
// Intended encounter station, lane centre, cruising speed (m/s), body and paint.
// Slower scooters travel in pairs near towns. Keep braking zones and the tea lookout open.
export const traffic:[number,number,number,Kind,number][]=[
 [176,-3.12,3.2,'bike',0x327c88],[225,8.12,13,'scooter',0xc34538],[260,2.9,14,'scooter',0xffdfbc],
 [448,-7.2,22,'car',0x437d83],[580,5.14,3.4,'bike',0xad5265],[675,7.32,16,'scooter',0x34578c],
 [882,-7.2,22,'van',0xebe4d5],[1040,7.9,12,'scooter',0xecb442],
 [1064,5.94,13,'scooter',0x5a8867],[1188,5.26,3,'bike',0x578288],[1290,-7.2,26,'car',0xd4a836],
 [1550,7.2,19,'bus',0x287978],[1830,6.51,14,'scooter',0xe95d43],
 [1900,7.15,14,'scooter',0xd6d6ce],[2120,-7.2,25,'car',0x426780],
 [2220,-2.89,7.6,'bike',0x3d988a],[2241,-3.5,7.8,'bike',0xeeb749],
 [2350,3.1,16,'scooter',0x4b6a6d],[2600,3.42,3.2,'bike',0xb84569],[2780,7.2,21,'van',0xe6d394],
 [3040,7.9,14,'scooter',0xf08059],[3075,6.03,14,'scooter',0x22736f],
 [3290,7.35,15,'scooter',0xc9c4af],[3490,5.1,3.2,'bike',0x286f88],[3610,-7.2,19,'van',0x4382ab],
 [3860,7.2,19,'van',0xefe9cd],[4100,-2.86,15,'pickup',0x386ea1],[4290,7.68,17,'scooter',0x795f6a],
 [4690,-7.2,27,'car',0xc58354],[5150,-3.44,17,'scooter',0x416896],
 [5540,7.2,22,'van',0xcbd5bd],[6110,-7.2,28,'car',0x934b39],
 [6660,7.45,16,'scooter',0x499585],[6700,5.98,16,'scooter',0xb85141],
 [6970,6.5,13,'pickup',0x3a6b97],[8150,-6.44,8,'bike',0xf2903c],[8169,-7.3,8.5,'bike',0x4f9082],
 [8530,7.2,22,'van',0x4076a5],[8940,-7.2,26,'car',0xe5d9bf],
 [9180,7.25,18,'pickup',0x305b89],
 [10030,7.88,17,'scooter',0xee9235],[10450,-7.2,24,'car',0x7e9a8e],
 [10602,6.87,17,'scooter',0x9e4038],
 [11710,7.6,16,'scooter',0x865149],[12890,7.28,17,'pickup',0x327985],[13080,-7.2,22,'van',0xe1dccf],
 [13345,7.6,16,'scooter',0xd7d3b9],[14300,7.5,14,'scooter',0x305468],
 [14337,6.04,14,'scooter',0x90423b],[14670,-7.2,21,'van',0x448b86],
 [15050,7.2,18,'bus',0xd7823a],[15320,7.64,15,'scooter',0xf5d897],
 // Pass a touring coach on the left, then the faster pair on the right before the pylon.
 [15885,7.2,24,'bus',0x368181],[15918,2.4,27,'van',0xedce88],
 [16380,-7.2,30,'car',0x535c78],[16404,-2.4,28,'car',0xc94d41],
 [17096,7.2,24,'van',0xe7e2cb],[17650,7.45,16,'scooter',0x227677],
 [17700,-2.97,16,'scooter',0xeebb57],[17960,3.28,3.1,'bike',0xad5265],[18160,-7.2,22,'car',0xefe2be],
 [18400,7.2,17,'scooter',0x4779a2],[21145,7.5,16,'scooter',0x236d76],
 [21222,6.25,16,'scooter',0xed8438]
];
function trafficHalf(type:Kind){
 const small=type==='scooter'||type==='bike';
 return {halfX:small ? .40 : type==='bus'?1.26:1,halfZ:small ? .73 : type==='bus'?5.20:2.33};
}
type TurnContact=(d:Drive,a:Driver&{touchingPlayer:boolean},type:Kind)=>ReturnType<typeof meetVehicle>;
export function actors(scene:T.Scene,look?:Afterglow,turnContact?:TurnContact){
 const schoolTurn=!!turnContact;
 const fleet=dayFleet(look);
 const corners=dayStops(scene,fleet.mesh,fleet.panes);
 const wardrobe=scooterWardrobe(fleet.mesh);
 const delivery=haiching();
 const sedan=familySedans(look?coachFinish(look):new T.MeshLambertMaterial({vertexColors:true}));
 function transport(type:Kind,at:number,c:number,v:number){
  if(type==='car')return sedan(c);
  if(type==='pickup')return delivery(at);
  const obj=type==='bus'||type==='van'?fleet.vehicle(type,at,c):
   model(k=>vehicle(k,type,c,true,type==='bike'&&v<5,look?.journey));
  return {obj,roll:undefined};
 }
 function createVehicle([at,d,v,type,c]:typeof traffic[number]){
  const bike=type==='bike',local=bike&&v<5,trim=!!look?.journey;
  const frame=type==='scooter'?fleet.vehicle('scooter',at,c):bike?model(k=>vehicle(k,type,c,false,local,trim)):null;
  const seated=type==='scooter'?wardrobe.rider(c):bike?model(k=>twoWheelRider(k,c,bike,local,trim)):null;
  const rider=seated?new T.Group():null;
  let flying:ReturnType<typeof flyingRider>|undefined;
  function airborne(active:boolean){
   if(!seated||!rider)return;
   seated.visible=!active;
   if(active&&!flying){
    flying=flyingRider(c,bike,local,trim,bike?undefined:wardrobe.rider(c,true));
    rider.add(flying.body);
   }
   if(flying)flying.body.visible=active;
   return flying;
  }
  const {obj,roll}=frame?{obj:new T.Group(),roll:undefined}:transport(type,at,c,v);
  if(frame&&rider&&seated){
   seated.position.y=-1.05;rider.add(seated);
   rider.position.y=1.05;obj.add(frame,rider);
  }
  obj.visible=false;scene.add(obj);
  const cape=type==='scooter'&&at>=12000&&at<15150?wardrobe.cape(at):null;
  if(cape&&rider){cape.position.y=-1.05;rider.add(cape);}
  const fall=null as null|{time:number,s:number,x:number,side:number,launch:number,speed:number,pose:ReturnType<typeof flyingRider>['pose']};
  return {at,d,v,type,obj,cape,roll,frame,rider,fall,airborne,s:0,x:0,...driverState(v),...trafficHalf(type),active:false,passed:false,touchingPlayer:false};
 }
 const pool=traffic.map(createVehicle);
 const bikes=[496,523,608,629,645,720,747,773,812,884,912,948,996,1060,1087,1138,1201,1224,1289,1378,1399,1452,1491,1550,1623,1650,1714,1763].map((at,i)=>{
  const local=i%3===1||i%7===0;
  const obj=model(k=>vehicle(k,'bike',[0x217471,0xd98042,0x4388ad][i%3],true,local,look?.journey));
  scene.add(obj);return {at,obj,v:local?3.1:7.6,offset:local?.69:-.64};
 });
 // Riders enter from either bank. Use their own local clock on a checkpoint retry.
 const crossingBikes=[15668,15706,15886,15902,16076,16112,16124,16315,16338,16572,
  16605,16781,16980,16991,17009,17148,17288,17407,17435,17512].map((at,i)=>{
  const v=i%5<2?-6.4:8.1;
  const obj=model(k=>vehicle(k,'bike',[0xf36337,0xf9c244,0x147187,0x6267b5][i%4],true,false,look?.journey));
  scene.add(obj);return {at,obj,v,begin:-1};
 });
 function localScooter(at:number,colour:number){
  const obj=fleet.vehicle('scooter',at,colour);
  obj.add(wardrobe.rider(colour));
  return obj;
 }
 const service=[[571,1],[1055,1],[1428,1],[2935,-1],[3080,-1],[6124,1],[6399,1]].map(([at,side])=>{
  const obj=side<0?fleet.vehicle('van',at,0x469296):localScooter(at,0xd7614a);
  scene.add(obj);return {at,obj,side,begin:-1};
 });
 // A few local errands run along the frontage roads. Riders pull over
 // beside their destination and stay parked if the player lingers.
 const locals=[0,2,3,5].map((i,j)=>{
  const b=frontages[i],obj=localScooter(b.start,[0x337c84,0x904247,0xda9841,0x536072][j]);
  scene.add(obj);
  return {b,obj,begin:-1,speed:6.3+.7*j};
 });
 const liner=model(k=>{
  cruise(k);
  if(!look?.journey)return;
  for(let j=0;j<7;j++){
   const len=174-5*j;
   k.shape(5,j%2?0xffcd77:0xffebbb,0,14.74+j*3.4,4,30.94,.25,len);
  }
  for(const t of [-1,1])k.shape(5,0xff922e,0,40.21,t*38,12.34,.81,14.66);
 });
 liner.rotation.y=-Math.atan2(-186,-400);scene.add(liner);
 const cabins=[-1,1].map(track=>{
  const obj=model(k=>{
   const paint=track===1?0xec5631:0xf1b332;
   k.box(iron,0,-1.92,0,.2,4,.22);
   k.box(iron,0,-.18,0,1.92,.42,.49);
   k.box(paint,0,-5.48,0,4.57,1.69,3.21);
   k.box(0x245266,0,-4.03,0,4.32,1.45,2.96);
   k.box(paint,0,-3.25,0,4.6,.24,3.27);
   for(const x of [-1.87,-.66,.66,1.87])k.box(0xf7e6c1,x,-4.1,0,.14,1.63,3.02);
  });
  scene.add(obj);
  return {track,obj};
 });
 const trains=[0,1].map(i=>{
  const obj=model(k=>{
   train(k);
   if(!look?.journey)return;
   for(let j=0;j<5;j++){
    const a=k.child(0,0,j*19.6);
    for(let n=-4;n<=4;n++){
     a.shape(7,0xffc577,0,2.78,n*1.8-.82,3.054,.93,1.394);
     a.box(0x66777b,0,3.38,n*1.8-.82,3.08,.064,1.56);
    }
    a.box(0x164969,0,.96,0,3.08,.19,19.1);
   }
  });scene.add(obj);
  return {obj,k:railway(new Kit(()=>{}),i)};
 });
 const place=(obj:T.Group,s:number,x:number)=>{
  const p=sample(s);point(s,x,.048,obj.position);
  obj.rotation.set(Math.atan(roadGrade(s,x,p)),-p.h,0,'YXZ');
  if(p.bank)obj.quaternion.premultiply(bank.setFromAxisAngle(axis.set(Math.sin(p.h),0,-Math.cos(p.h)),-Math.atan(p.bank)));
 };
 let approach=-1,summit=-1;
 const axis=new T.Vector3(),bank=new T.Quaternion();
 const active:typeof pool=[],road:Obstacle[]=[];
 function reset(showers=true){
  for(const a of pool){
   if(a.cape)a.cape.visible=showers;
   a.fall=null;a.airborne(false);
   if(a.frame&&a.rider){
    a.frame.rotation.set(0,0,0);a.frame.position.set(0,0,0);
    a.rider.rotation.set(0,0,0);a.rider.position.set(0,1.05,0);
   }
  }
  approach=summit=-1;
  for(const a of pool){a.active=false;a.passed=false;a.obj.visible=false;a.touchingPlayer=false;Object.assign(a,driverState(a.v))}
  for(const a of bikes)a.obj.visible=false;
  for(const a of [...service,...crossingBikes,...locals]){
   a.begin=-1;a.obj.visible=false;
  }
 }
 function update(d:Drive,dt:number,rival?:PursuitCar,props:readonly RoadProp[]=[]){
  corners(d.s);
  const retireBefore=Math.min(d.s,rival?.s??d.s)-70;
  active.length=road.length=0;
  for(const a of pool){
   if(a.fall&&a.frame&&a.rider){
    const {time,s,x,side,launch}=a.fall,t=Math.max(0,d.elapsed-time);
    const slide=launch*.57*(1-Math.exp(-t*2.3))/2.3;
    a.s=Math.min(finish,s+slide);a.x=x+side*Math.min(1.3,slide*.18);
    a.obj.visible=t<4&&a.s-d.s> -65;
    if(!a.obj.visible)continue;
    place(a.obj,a.s,a.x);
    const tip=Math.min(1,t/.19),drop=T.MathUtils.smoothstep(t,.13,.57);
    const pitch=.85*Math.sin(tip*1.57)*(1-drop);
    a.frame.rotation.set(-pitch,side*drop*.36,-side*drop*1.48,'YXZ');
    a.frame.position.y=.62*Math.sin(pitch)+drop*.21;
    a.fall.pose(a.rider,a.obj,t,s,x,side,a.fall.speed,launch-a.fall.speed);
    continue;
   }
   const gap=a.at-d.s;
   if(!a.active&&!a.passed&&gap<1020&&gap>80){
    a.active=true;a.s=a.at-gap*a.v/79;
    a.x=trafficLine(a,a.s);
   }
   if(!a.active)continue;
   if(a.s<retireBefore||a.s>finish+70){a.passed=true;a.active=false;a.obj.visible=false;continue}
   active.push(a);road.push(a);
  }
  const m=d.m;
  const onMain=!schoolTurn||m.lateral<13;
  if(onMain)road.push({s:d.s,x:m.lateral,speed:m.speed,vx:m.sideSpeed,
   halfX:playerProjectedHalfWidth(m.heading+m.rotation),halfZ:playerHalf.z});
  if(rival)road.push({s:rival.s,x:rival.x,speed:rival.speed,vx:rival.vx,halfX:rival.width,halfZ:rivalHalf.z});
  for(const b of props)if(b.avoid)road.push(b);
  for(const a of active)driveCivilian(a,road,d.elapsed,dt);
  for(let i=0;i<active.length&&dt>0;i++){
   const a=active[i];
   const speed=a.speed,launch=Math.max(speed,m.speed);
   const contact=onMain&&(turnContact?turnContact(d,a,a.type):meetVehicle(d,a,a.type,a.halfX,a.halfZ,a.previousS,a.vx));
   if(contact&&a.frame){
    a.fall={s:a.s,x:a.x,time:d.elapsed,side:Math.sign(a.steer)||1,launch,speed,pose:a.airborne(true)!.pose};
    a.active=false;a.passed=true;continue;
   }
   if(a.crashedAt===undefined)for(const b of props)if(overlaps(a,b)){
    a.s=a.previousS;a.x=a.previousX;deflectDriver(a,d.elapsed,a.x-b.x,.32);break;
   }
   for(let j=0;j<i;j++){
    const b=active[j];
    if(!b.active||!overlaps(a,b))continue;
    const side=Math.sign(a.x-b.x)||1;
    deflectDriver(a,d.elapsed,side);
    deflectDriver(b,d.elapsed,-side);
    const [tail,lead]=a.s<b.s?[a,b]:[b,a];
    tail.s=Math.max(tail.previousS,lead.s-tail.halfZ-lead.halfZ);
    tail.speed=Math.min(tail.speed,lead.speed);
   }
  }
  for(const a of active){
   if(!a.active)continue;
   a.obj.visible=a.s-d.s<835;
   if(a.roll&&Math.abs(a.s-d.s)<110)a.roll(a.s);
   place(a.obj,a.s,a.x);
   if(a.steer){
    let yaw=-Math.atan2(a.steer,Math.max(12,a.speed));
    // The long overhang can swing through a car pinned to the turn rail.
    // Blend the cosmetic steering angle back to the actual contact box.
    if(schoolTurn&&a.type==='bus'){
     const gap=Math.max(Math.abs(a.s-d.s)-a.halfZ-playerHalf.z,
      Math.abs(a.x-m.lateral)-a.halfX-playerProjectedHalfWidth(m.heading+m.rotation));
     yaw*=T.MathUtils.smoothstep(gap,.2,3);
    }
    a.obj.rotateY(yaw);
   }
  }
  for(const {obj,at,v,offset} of bikes){
   // Hold the cycle crossing clear while a car is leaving the boulevard.
   const s=schoolTurn&&at<1752?Math.min(at+d.elapsed*v,1718-(1714-at)*.15):at+d.elapsed*v;
   obj.visible=s<2008&&Math.abs(d.s-s)<720;
   if(obj.visible)place(obj,s,cycleway(s)+offset);
  }
  for(const a of crossingBikes){
   if(a.begin<0&&a.at-d.s<880)a.begin=d.elapsed;
   const s=a.at+a.v*(d.elapsed-a.begin);
   a.obj.visible=a.begin>=0&&s>bridgePath.start+52&&s<bridgePath.end&&Math.abs(s-d.s)<700;
   if(!a.obj.visible)continue;
   place(a.obj,s,bridgeCycle(s)+Math.sign(a.v)*.91);
   a.obj.position.y+=pathHeight(s);
   a.obj.rotation.y-=Math.atan(bridgeCycle(s+1)-bridgeCycle(s));
   if(a.v<0)a.obj.rotateY(Math.PI);
  }
  for(const a of service){
   const {obj,at,side}=a;
   if(schoolTurn&&at<2000){obj.visible=false;continue;}
   if(a.begin<0&&at-d.s<550)a.begin=d.elapsed;
   const s=at+(a.begin<0?0:d.elapsed-a.begin)*12;
   const x=access(s,side);
   obj.visible=a.begin>=0&&x!==undefined&&x>10.6&&Math.abs(d.s-s)<500;
   if(obj.visible){
    place(obj,s,x!*side);
    const next=access(s+1,side);
    if(next!==undefined)obj.rotation.y-=Math.atan((next-x!)*side);
   }
  }
  for(const a of locals){
   const {b,obj,speed}=a;
   if(a.begin<0&&b.start-d.s<610)a.begin=d.elapsed;
   if(a.begin<0)continue;
   const run=(d.elapsed-a.begin)*speed,home=b.end-54;
   const s=Math.min(home,b.start+61+run);
   obj.visible=s-d.s<710&&s-d.s> -52;
   if(!obj.visible)continue;
   const {inner,outer}=localEdges(s,b);
   const offset=b.side>0?outer-1.45:inner+1.45;
   place(obj,s,b.side*T.MathUtils.lerp(offset,outer-.56,T.MathUtils.smoothstep(s-home,-24,0)));
  }
  shipPosition(d.s,liner.position);
  if(d.s>7520&&summit<0)summit=d.elapsed;
  for(const {obj,track} of cabins){
   obj.visible=Math.abs(d.s-ropeway.at)<720;
   if(!obj.visible)continue;
   const t=.5+track*.459*Math.sin((d.elapsed-summit-8.18)*.119);
   cable(t,track,obj.position);obj.rotation.y=-sample(ropeway.at).h;
  }
  if(d.s>3400&&approach<0)approach=d.elapsed;
  for(const [i,{obj,k}] of trains.entries()){
   obj.visible=i===0?d.s>3100&&d.s<4380:d.s>13600&&d.s<15800;
   if(!obj.visible)continue;
   const z=i===0?look?.harbour?94-(approach<0?(d.s-3400)/78:d.elapsed-approach)*22:94-(d.elapsed-approach)*22:-149;
   obj.position.copy(k.at(-2.55,.1,z));obj.rotation.y=-k.h;
   if(z< -540)obj.visible=false;
  }
 }
 // Prime the bus, courier and scooter paint together.
 return {reset,update,pool,createVehicle,roadsideSample:service[0].obj,truckSample:pool.find(a=>a.type==='pickup')?.obj,
  coachworkSample:look?.journey?pool.find(a=>a.type==='van')?.obj:undefined};
}
