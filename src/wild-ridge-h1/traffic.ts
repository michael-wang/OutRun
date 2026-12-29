import {approachRisk,laneConflict,predictX,protest,type DriverSignals,type Obstacle,type RoadProp} from '../civilian-driving';
import {approachTrafficSpeed} from '../traffic-flow';
import {playerHalf,playerProjectedHalfWidth} from '../player-footprint';
import {VEHICLE,type Kind} from './fleet-dimensions';
import {finish,fordBed,laneLines,rim,sample,width} from './route';
import type {Drive} from './drive';

type Entry=[at:number,kind:Kind|'rival',cruise:number,paint:number];
// Local traffic is authored in station order. Signed cruise encodes direction.
// Keep the ford and rainbow clear. The oncoming motorcycle crosses the
// cloud entrance, then a sedan meets the driver near the bus at the exit.
export const roster:Entry[]=[
 [68,'rival',62,0],[445,'car',22,3],[818,'car',-20,2],[1130,'motorcycle',19,0],
 [1690,'bicycle',-6.5,4],[1960,'car',21,1],[2360,'bus',-10,7],[2780,'bicycle',7,2],
 [3070,'car',-18,5],[3350,'motorcycle',18,6],
 [5410,'rival',60,1],[5600,'car',21,6],[6140,'motorcycle',-16,5],[6280,'bus',9,4],
 [6370,'motorcycle',19,1],[6460,'car',-19,4],[7390,'car',22,2],
 [8530,'car',20,5],[9250,'car',-18,7],
 [9790,'rival',64,2],[10085,'car',20,3],[10590,'bicycle',-8,2],
 [10790,'bicycle',7,5],[10980,'bus',10,0],[11520,'car',-17,6],
];
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const smooth=(x:number)=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
export type Driver=DriverSignals & {
 id:number;kind:Kind;rival:boolean;dir:number;halfX:number;halfZ:number;
 cruise:number;s:number;x:number;speed:number;vx:number;from:number;fromX:number;
 target:number;line:number;yieldX:number;braking:boolean;mergeUntil:number;hitAt:number;locked:boolean;
 passed:boolean;refuge?:number;crash?:{time:number;push:number;closing:number;speed:number};
};
// A suspended v1 run must retain its original dispatch order and cursor.
const formerStations:Partial<Record<number,number>>={12:5980,14:6660,15:7060};
export const dispatchAt=(i:number,legacy=false)=>(legacy?formerStations[i]:undefined)??roster[i][0];
export type Fleet={next:number;cars:Driver[];decision:number;legacy?:boolean};
export function newFleet(start:number,tour:boolean):Fleet{
 const fleet:Fleet={next:0,cars:[],decision:0};
 dispatch(fleet,start,tour,start);
 return fleet;
}
export function newDriver(id:number,legacy=false){
 const s=dispatchAt(id,legacy);
 const [,type,v]=roster[id],rival=type==='rival',kind=rival?'car':type,dir=Math.sign(v);
 // Same contact allowance as Homeward's Falcon GT, excluding the mirrors.
 const {width:w,length:l}=rival?{width:2.08,length:4.56}:VEHICLE[kind];
 const speed=id===0?16:Math.abs(v);
 const a:Driver={id,kind,rival,dir,halfX:w/2,halfZ:l/2,cruise:Math.abs(v),
  s,x:0,speed,vx:0,from:s,fromX:0,target:speed,yieldX:0,line:rival?0:1,braking:false,mergeUntil:0,
  hitAt:-10,locked:false,passed:false};
 a.fromX=a.x=lane(a,s);
 return a;
}
function dispatch(f:Fleet,s:number,tour:boolean,start:number){
 while(f.next<roster.length&&dispatchAt(f.next,f.legacy)<=s+540){
  const id=f.next++,a=newDriver(id,f.legacy);
  if(a.s<start+52||tour&&a.rival)continue;
  if(f.cars.some(b=>Math.abs(a.s-b.s)<54))continue;
  f.cars.push(a);
 }
}

// The yellow divider moves twice on the bridge approach. Follow its through
// lane and complete any outer-lane merge before the paint disappears.
export function lane(a:Driver,s:number,outer=a.line){
 const {edge,shift}=laneLines(s),d=a.dir,inside=shift+2*d;
 const space=edge-d*shift;
 const x=inside+d*outer*(4*smooth((space-4)/4)+(a.kind==='bicycle'?.88:0));
 // If a player parks for a long time, pull onto the last paved shoulder
 // rather than driving onto the creek or turning around in front of them.
 const remaining=toTurnout(a,s);
 return mix(x,d*(width(s)-1.74),smooth(1-remaining/95));
}
function toTurnout(a:Driver,s:number){
 const end=a.dir>0?(roster[a.id][0]<fordBed[0]?fordBed[0]-35:finish+150):
  (roster[a.id][0]>fordBed[1]?fordBed[1]+42:-18);
 return (end-s)*a.dir;
}
export function driverYaw(a:Driver){
 return Math.atan2(a.vx,Math.max(8,a.speed))*a.dir;
}
export function roadLimit(s:number,x:number,reach:number){
 return clamp(x,-rim(s,-1)+reach+.02,rim(s,1)-reach-.02);
}
export function constrain(a:Driver){
 const reach=a.halfX+a.halfZ*Math.abs(Math.sin(driverYaw(a)));
 a.x=roadLimit(a.s,a.x,reach);
}
const reflexRange=(closing:number)=>Math.min(50,.55*closing);
// The player is a threat only if both cars occupy the same strip now
// and will still do so when the bumpers meet. Never swerve for a distant
// steering input or steer straight back into a car we are passing.
function oncomingReflex(a:Driver,me:Obstacle,player:Obstacle,bodies:Obstacle[]){
 const previous=a.refuge;
 a.refuge=undefined;
 const gap=player.s-me.s,length=a.halfZ+player.halfZ,room=gap-length;
 const closing=me.speed-player.speed,span=a.halfX+player.halfX;
 if(gap < -length||room>reflexRange(closing))return;
 const t=Math.max(0,room)/Math.max(.1,closing);
 const clear=(x:number)=>!bodies.some(b=>b!==player&&laneConflict(me,b,x,t+.32));
 if(previous!==undefined&&Math.abs(player.x-lane(a,a.s))<span+.3&&clear(previous)){
  a.refuge=previous;
  return;
 }
 const x=predictX(player,t);
 if(gap<0||Math.abs(a.x-player.x)>=span||Math.abs(a.x+a.vx*t-x)>=span)return;
 // Prefer the nearer escape on our own side of the road. If both
 // exits are blocked, brake rather than making a normal lane change.
 const first=a.x>x+.1?1:-1;
 for(const side of [first,-first]){
  const aim=roadLimit(a.s-a.speed*t,x+side*(span+.42),a.halfX+.28);
  if((aim-x)*side<span+.05||Math.abs(aim-a.x)>3.45||!clear(aim))continue;
  a.refuge=aim;
  return;
 }
 return 'brake';
}
function plan(a:Driver,bodies:Obstacle[],time:number,oncomingPlayer?:Obstacle){
 const d=a.dir,me={...a,s:d*a.s};
 let desired=Math.min(a.cruise,Math.sqrt(10*Math.max(0,toTurnout(a,a.s))));
 // Look ahead in the direction of travel, including the braking distance.
 if(a.rival)for(let gap=0;gap<=160;gap+=20){
  const curvature=Math.abs(sample(a.s+gap).k);
  if(curvature>.001)desired=Math.min(desired,Math.sqrt(23/curvature+25*gap));
 }
 const target=(t:number)=>lane(a,a.s+d*a.speed*t);
 let limit=desired,blocked=false;
 a.yieldX=0;
 if(!oncomingPlayer)a.refuge=undefined;
 const brake=oncomingPlayer&&oncomingReflex(a,me,oncomingPlayer,bodies)==='brake';
 if(brake)limit=0;
 for(const b of bodies){
  if(b===oncomingPlayer)continue;
  const risk=approachRisk(me,desired,b,target);
  if(!risk)continue;
  if(b.speed<0){
   // The shared following limit assumes a lead vehicle. An oncoming car
   // would otherwise stop hundreds of metres early, notably on the deck.
   // Give the centre stripe space while keeping the right-of-way readable.
   if(risk.room>172)continue;
   // On a square impact a fixed nudge may leave both bonnets locked.
   // Keep opening a gap on the shoulder until the other car can pass.
   const space=a.halfX+b.halfX+.55;
   const base=target(.5),room=width(a.s)-a.halfX-.35;
   const refuge=clamp(d*Math.max(d*base+1.15,d*b.x+space),-room,room);
   const clear=Math.abs(refuge-b.x)>=space-.1&&
    !bodies.some(c=>c!==b&&laneConflict(me,c,refuge,1.15));
   if(clear)a.yieldX=refuge-base;
   if(!clear||risk.room<32)limit=Math.min(limit,Math.sqrt(12*Math.max(0,risk.room-4)));
   blocked||=!clear;
   continue;
  }
  limit=Math.min(limit,risk.limit);blocked||=risk.blocked;
 }
 const home=a.rival?0:1,other=a.line?0:1;
 if(!brake&&a.refuge===undefined&&time>a.mergeUntil&&a.kind!=='bicycle'&&(blocked||a.line!==home)){
  const x=lane(a,a.s+d*32,other);
  if(Math.abs(x-a.x)>3&&Math.abs(x-lane(a,a.s+d*75,other))<.8&&
   !bodies.some(b=>laneConflict(me,b,x,1.65,desired))){
   a.line=other;a.mergeUntil=time+2.3;
  }
 }
 if(d>0&&blocked&&!a.rival&&a.kind!=='bicycle'&&limit<desired-3)protest(a,time,a.speed);
 a.target=limit;
}
// Warn late enough to hear the horn just before meeting. Include the lane
// being vacated: a successful dodge can already be on the shoulder.
function warnOncoming(a:Driver,player:Obstacle,time:number){
 if(a.dir>0||a.kind==='bicycle')return;
 const gap=a.s-player.s,room=gap-a.halfZ-player.halfZ;
 if(room<0||gap>42)return;
 const t=room/Math.max(1,a.speed+player.speed);
 if(t>.55)return;
 const x=predictX(player,t),line=lane(a,a.s-a.speed*t);
 if(Math.min(Math.abs(a.x-x),Math.abs(line-x))<a.halfX+player.halfX+.85)
  protest(a,time,a.speed);
}
function decide(f:Fleet,p:Drive,hazards?:readonly RoadProp[]){
 const {m,s}=p,yaw=m.heading+m.rotation;
 let next=p.elapsed+.075;
 const player={s,x:m.lateral,speed:m.speed,vx:m.sideSpeed,halfX:playerProjectedHalfWidth(yaw),halfZ:playerHalf.z};
 for(const a of f.cars){
  if(a.crash)continue;
  warnOncoming(a,player,p.elapsed);
  const d=a.dir,near:Obstacle[]=[];
  const driver=Math.abs(s-a.s)<370?{...player,s:d*s,speed:d*m.speed}:undefined;
  if(driver)near.push(driver);
  // At racing speed the regular planning interval costs up to 8 m.
  // Wake at the reaction threshold without starting the dodge early.
  if(d<0&&driver&&Math.abs(a.x-driver.x)<a.halfX+driver.halfX){
   const closing=a.speed+m.speed;
   const remaining=a.s-s-a.halfZ-player.halfZ-reflexRange(closing);
   if(remaining>0&&closing>0)next=Math.min(next,p.elapsed+remaining/closing);
  }
  if(hazards)for(const b of hazards)if(Math.abs(a.s-b.s)<370)
   near.push({...b,s:d*b.s,speed:d*b.speed});
  for(const b of f.cars)if(b!==a&&Math.abs(a.s-b.s)<370)
   near.push({s:d*b.s,x:b.x,speed:d*b.dir*b.speed,vx:b.vx,halfX:b.halfX,halfZ:b.halfZ});
  plan(a,near,p.elapsed,d<0?driver:undefined);
 }
 f.decision=next;
}
function move(a:Driver,dt:number){
 a.from=a.s;a.fromX=a.x;
 if(a.crash)return;
 const delta=a.target-a.speed;
 a.braking=delta<-.8;
 a.speed=a.rival?a.speed+clamp(delta,-17*dt,8*dt):approachTrafficSpeed(a.speed,a.target,dt);
 a.s+=a.dir*Math.min(Math.max(0,toTurnout(a,a.s)),dt*a.speed);
 const tx=a.refuge??(lane(a,a.s+a.dir*.24*a.speed)+a.yieldX);
 const quick=a.refuge!==undefined;
 const steer=quick?clamp((tx-a.x)*9,-7,7):clamp((tx-a.x)*3,-4.6,4.6);
 const change=dt*(quick?27:10);
 a.vx+=clamp(steer-a.vx,-change,change);
 a.x+=dt*a.vx;
 constrain(a);
}
// Hard bumper limit during the last fraction of a merge. A pre-existing lead
// cannot change hands through overlapping bodies, even between AI decisions.
function separate(a:Driver,b:Driver){
 const w=a.halfX+b.halfX+.21,l=a.halfZ+b.halfZ+.55;
 if(Math.abs(a.s-b.s)>=l||Math.abs(a.x-b.x)>=w)return;
 const side=Math.sign(a.fromX-b.fromX)||a.dir;
 if(a.dir!==b.dir||Math.abs(a.fromX-b.fromX)>=w){
  const dx=side*w-(a.x-b.x);
  const share=a.crash?0:b.crash?1:.5;
  a.x+=share*dx;b.x-=(1-share)*dx;
  a.vx=b.vx=0;constrain(a);constrain(b);return;
 }
 const [lead,trail]=a.dir*(a.from-b.from)>0?[a,b]:[b,a];
 if(!trail.crash){
  trail.s=lead.s-l*trail.dir;trail.speed=Math.min(trail.speed,lead.speed);
 }
}
export function advanceFleet(f:Fleet,p:Drive,dt:number,tour:boolean,hazards?:readonly RoadProp[]){
 for(let i=f.cars.length-1;i>=0;i--)if(!f.cars[i].rival&&f.cars[i].s<p.s-510)f.cars.splice(i,1);
 dispatch(f,p.s,tour,p.start);
 if(p.elapsed>=f.decision)decide(f,p,hazards);
 for(const a of f.cars)move(a,dt);
 for(let i=0;i<f.cars.length;i++)for(let j=0;j<i;j++)separate(f.cars[i],f.cars[j]);
}
