import {MathUtils,type Vector3} from 'three';
import {laneConflict,overlaps,type Obstacle} from '../civilian-driving';
import {playerHalf,playerProjectedHalfWidth} from '../player-footprint';
import {driveCivilian,driverState} from './road-users';
import {meetVehicle} from './vehicle-contact';
import type {Drive} from './drive';
import type {actors} from './traffic';
import {curvature,dropX,halfRoad,plan,practicePoint,streetLanes} from './practice-road';
import {origin} from './town-road';
import {UncleChase,scooterAt,uncle,type Spill} from './uncle-chase';

const {clamp,smoothstep,lerp}=MathUtils;
type Kind='car'|'bike'|'scooter';
// Trigger on the local road, starting station, home lane, cruise (m/s),
// type and paint. Start successive groups behind bends, independently of
// time spent on the main road. Leave gaps for the player after every pair.
type Entry=[number,number,number,number,Kind,number];
const street:Entry[]=[
 [0,111,1,4.2,'bike',0x367b76],
 [0,134,-1,13.2,'car',0xe4bb79],
 [0,195,1,9.5,'scooter',0xd35434],
 [0,249,0,12.5,'car',0x317277],
 [0,347,1,10.6,'scooter',0x427ea9],
 [0,406,1,4.7,'bike',0xffbe43],
 [215,587,-1,14.8,'car',0xbb5340],
 [215,639,1,6.3,'bike',0xeb943a],
 [215,716,1,11.7,'scooter',0x327778],
 // When the coach dawdles, a following rider and sedan can catch up
 // from the previous block. A fast run leaves them beyond the bend.
 [365,262,0,14.4,'scooter',0xe5a73d],
 [812,704,-1,18.5,'car',0x8da38b],
 [416,856,0,13.7,'car',0xe4dbbc],
 [416,932,1,10.3,'scooter',0xe48c36],
 [416,985,1,5.6,'bike',0x38908c],
 [612,1064,-1,15.5,'car',0x3f719d],
 [612,1190,1,12.6,'scooter',0xc53e32],
 [612,1254,0,15.7,'car',0xf0ae37],
 [835,1424,1,6.4,'bike',0xd16330],
 [835,1461,1,10.5,'scooter',0x315474],
 [988,1595,-1,14.6,'car',0x9e4650],
 [988,1552,1,5.2,'bike',0x406e73],
 [1110,1790,0,12.6,'scooter',0xc07547],
 [1210,1845,-1,15,'car',0xb6d9dc],
];
// Practice from the final approach gets its own small, moving group.
const approach:Entry[]=[
 [1690,1758,1,6.3,'bike',0x438590],
 [1690,1780,-1,14.2,'car',0xcb6743],
 [1690,1865,1,10,'scooter',0xefab4d],
 [1690,1968,-1,13.8,'car',0x397c78],
];

function resident([gate,at,d,v,type,paint]:Entry,short:boolean){
 const bike=type==='bike',car=type==='car';
 const path={
  centre(s:number){
   const {shift,width}=streetLanes(s);
   const wander=car?0:Math.sin(at+s*.036)*(bike?.085:.16);
   const bias=bike?.91:type==='scooter'&&d===1?-.39:0;
   const home=shift+d*width+bias;
   // Through traffic leaves the kerb lane clear before the team alights.
   const onward=d<0?-3.5:bike?.04:-.65;
   return lerp(home,onward,smoothstep(s,1820,1980))+wander;
  },
  edge:halfRoad,
  canPass:(s:number,x:number)=>s<1740||x<-.55,
 };
 return {gate,short,at,d,v,type,paint,path,halfX:car?1:.41,halfZ:car?2.33:bike?1.02:.95,
  ...driverState(v),s:at,x:path.centre(at),touchingPlayer:false,active:false,started:false,
  fall:null as null|Spill};
}
type Resident=ReturnType<typeof resident>;

export function practiceTraffic(story=false){
 // One rider in clear view from the shop street. Keep the other
 // neighbourhoods' waves, including normal overtaking and collision.
 const script:Entry[]=story?[[0,uncle.at,0,10.4,'scooter',uncle.paint],[0,218,1,12.8,'car',0x407576],
  ...street.filter(a=>a[1]>=347)]:street;
 // The shortcut changes the approach and initial traffic, never eligibility.
 const chase=new UncleChase();
 const pool=[...script.map(a=>resident(a,false)),...(story?[]:approach.map(a=>resident(a,true)))];
 const active:Resident[]=[],road:Obstacle[]=[];
 let short=false;
 function reset(park:boolean){
  chase.reset();
  short=park&&!story;
  for(const a of pool){
   Object.assign(a,driverState(a.v));
   a.s=a.at;a.x=a.path.centre(a.at);a.fall=null;
   a.started=a.active=short?a.short:story&&park&&a.gate===0;a.touchingPlayer=false;
  }
 }

 // d.s and d.m are temporarily in the player's local road frame here.
 function step(d:Drive,dt:number){
  if(dt<=0)return;
  const {m}=d;
  active.length=road.length=0;
  for(const a of pool){
   if(a.short!==short)continue;
   if(!a.started&&d.s>=a.gate){
    // A leisurely coach may arrive while a previous group is still
    // crossing this entry. Wait for a gap, never insert next to the bus.
    if(a.gate>0&&a.s-d.s<180&&a.s-d.s> -90){a.started=true;continue;}
    if(pool.some(b=>b.active&&laneConflict(a,b,a.x,1.25,a.speed)))continue;
    a.started=a.active=true;
   }
   if(!a.active)continue;
   if(a.s<d.s-540||a.s>2280){a.active=false;continue;}
   active.push(a);road.push(a);
  }
  road.push({s:d.s,x:m.lateral,speed:m.speed,vx:m.sideSpeed,
   halfX:playerProjectedHalfWidth(m.heading+m.rotation),halfZ:playerHalf.z});
  for(const a of active){
   // Let a driver return when the gap actually opens. A fixed 4 m pass
   // offset still has to fit in the two through lanes alongside the bay.
   if(a.s>1740&&a.goal>0)a.hold=0;
   driveCivilian(a,road,d.elapsed,dt);
   if(a.s>1820){
    const right=lerp(halfRoad(a.s)-.14,dropX-2.36-.21,smoothstep(a.s,1820,2010))-a.halfX;
    if(a.x>right){
     a.offset-=a.x-right;a.x=right;
     a.vx=(a.x-a.previousX)/dt;a.steer=Math.min(0,a.steer);
    }
   }
  }
  for(const [i,a] of active.entries()){
   const speed=a.speed,launch=Math.max(speed,m.speed);
   // At an inside bend the same length of body spans more centreline
   // metres. Match the extents to the rendered heading on the taper.
   const k=curvature(a.s),yaw=Math.atan2(a.vx,Math.max(12,a.speed));
   const halfX=a.halfX+Math.abs(Math.sin(yaw))*a.halfZ;
   const halfZ=(a.halfZ+playerHalf.z)/(1-k*a.x)-playerHalf.z;
   const face=meetVehicle(d,a,a.type,halfX,halfZ,a.previousS,a.vx,halfRoad(d.s));
   if(face&&a.type!=='car'){
    a.fall={s:a.s,x:a.x,time:d.elapsed,side:Math.sign(a.steer)||1,speed,launch};
    if(a.type==='scooter')chase.begin(a.fall,a);
    a.active=false;continue;
   }
   // Preserve contact during a merge even if a corner or sudden braking
   // caused the previous forecast to underestimate the occupied space.
   for(let j=0;j<i;j++){
    const b=active[j];
    if(!b.active||!overlaps(a,b))continue;
    const [tail,lead]=a.s<b.s?[a,b]:[b,a];
    tail.s=Math.max(tail.previousS,lead.s-tail.halfZ-lead.halfZ-.02);
    tail.speed=Math.min(tail.speed,lead.speed);
   }
  }
 }
 return {step,reset,pool,chase,inspect:()=>pool.filter(a=>a.active).map(a=>({
  at:a.at,s:a.s,x:a.x,type:a.type,speed:a.speed,touch:a.touchingPlayer,
 }))};
}

type StreetFleet=ReturnType<typeof practiceTraffic>;
function ride(s:number,x=0,y=0,out?:Vector3){
 const edge=halfRoad(s)-.35,p=practicePoint(s,clamp(x,-edge,edge),out);
 p.y+=y;return p;
}

// Use the existing D12 paint, drivers and crash rig, including the grocery
// baskets on slow bicycles. Only their route and traffic clock differ.
export function streetVehicles(fleet:StreetFleet,traffic:ReturnType<typeof actors>){
 const views=fleet.pool.map(a=>traffic.createVehicle([a.at,a.d,a.v,a.type,a.paint]));
 // The camera, airborne body and runner all follow the same landing.
 const landing=(_s:number,_x=0,y=0,out?:Vector3)=>ride(fleet.chase.s,fleet.chase.x,y,out);
 return (time:number)=>{
  for(const [i,a] of fleet.pool.entries()){
   const {obj,rider,frame,airborne}=views[i],fall=a.fall;
   const star=fall&&fall===fleet.chase.fall?fleet.chase:undefined;
   obj.visible=a.active||!!fall&&(star?star.phase!=='done':time-fall.time<4);
   if(!obj.visible)continue;
   if(rider)rider.visible=!star?.walk;
   let s=a.s,x=a.x;
   const flight=airborne(!!fall);
   if(frame&&rider){
    if(fall){
     const t=time-fall.time;
     ({s,x}=scooterAt(fall,t));
     const pitch=.85*Math.sin(Math.min(1,t/.19)*1.57)*(1-smoothstep(t,.13,.57));
     const tip=smoothstep(t,.13,.57);
     frame.rotation.set(-pitch,fall.side*tip*.36,-fall.side*tip*1.48,'YXZ');
     frame.position.y=.62*Math.sin(pitch)+tip*.21;
    }else{
     frame.rotation.set(0,0,0);frame.position.y=0;
     rider.position.set(0,1.05,0);rider.rotation.set(0,0,0);
    }
   }
   ride(s,x,.048,obj.position);
   const grade=(ride(s+1,x).y-ride(s-1,x).y)/2/(1-curvature(s)*x);
   const yaw=fall?0:Math.atan2(a.vx,Math.max(12,a.speed));
   obj.rotation.set(Math.atan(grade),-origin.h-plan(s).angle-yaw,0,'YXZ');
   if(fall&&rider&&flight)flight.pose(rider,obj,time-fall.time,fall.s,fall.x,fall.side,fall.speed,fall.launch-fall.speed,star?landing:ride);
  }
 };
}
