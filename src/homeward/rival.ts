import {MathUtils} from 'three';
import {meetVehicle} from './vehicle-contact';
import {easyGradeAcceleration} from '../arcade/flow-driving';
import {playerHalf,playerProjectedHalfWidth} from '../player-footprint';
import {advancePowertrain,createPowertrain} from '../powertrain';
import {worldSpeed} from '../pace';
import type {Drive} from './drive';
import {lanes} from './network';
import {finish,sample} from './route';
import type {actors} from './traffic';
import {deflectDriver,trafficLine} from './road-users';

const {clamp}=MathUtils;
export const rivalHalf={x:1.04,z:2.28};
export type RivalPaint='red'|'silver';
export type RivalChoice=RivalPaint|'auto'|'off';
// Station of first sight, approach side, initial rolling speed and ceiling (m/s).
// Fixed limits per driver. Nothing scales with the player's position or speed.
export const encounters=[
 {at:460,x:-4,entry:51,cap:66},
 {at:3050,x:4,entry:55,cap:71},
 {at:6980,x:2,entry:55,cap:75},
 {at:9240,x:-2,entry:58,cap:76},
 {at:12000,x:2,entry:57,cap:76},
 {at:15700,x:2,entry:59,cap:78},
 {at:18230,x:-2,entry:62,cap:79},
] as const;

type Body={s:number,x:number,speed:number,halfX:number,halfZ:number};
type Civilian=Pick<ReturnType<typeof actors>['pool'][number],keyof Body|'active'|'type'|'d'|'at'|'contactAt'|'steer'|'vx'|'nextPlan'>;
type Hazard=Body & {line?:(t:number)=>number};
const brake=30;
const laneChoices=[-6,-4,-2,0,2,4,6];
const bound=(s:number)=>lanes(s).edge-rivalHalf.x-.45;

export class PursuitCar {
 speed:number;
 targetX:number;
 targetSpeed=0;
 vx=0;
 braking=false;
 age=0;
 passed=false;
 trafficContacts=0;
 touchingPlayer=false;
 clean=true;
 private clearTime=0;
 nextPlan=0;
 readonly gear=createPowertrain();
 constructor(readonly index:number,public s:number,public x:number,readonly paint:RivalPaint){
  this.speed=encounters[index].entry;
  this.targetX=x;
 }

 // Project the full lane change, including the crossing of intermediate lanes.
 // Test a time interval around closest approach so even fast bikes and stopped
 // obstacles can't fall between samples. Lower the speed plan if no line is clear.
 plan(hazards:readonly Hazard[]){
  const speed=this.speed;
  let limit:number=encounters[this.index].cap,edge=Infinity,apex=0;
  for(let ahead=0;ahead<=Math.max(105,speed*3);ahead+=10){
   const k=sample(this.s+ahead).k;
   edge=Math.min(edge,bound(this.s+ahead));
   if(ahead<=speed*1.4&&Math.abs(k)>Math.abs(apex))apex=k;
   const corner=36/Math.max(.0001,Math.abs(k));
   limit=Math.min(limit,Math.sqrt(corner+2*(brake-5)*Math.max(0,ahead-10)));
  }
  const preferred=Math.abs(apex)>.003?Math.sign(apex)*2:this.targetX;
  let best=-Infinity;
  let next=this.targetX;
  for(const x of laneChoices){
   if(Math.abs(x)>edge-.5)continue;
   const delta=x-this.x;
   const duration=Math.max(.72,Math.abs(delta)/4.2);
   let safe=limit;
   let cost=.42*Math.abs(x-this.targetX)+.2*Math.abs(delta)+.75*Math.abs(x-preferred);
   for(const a of hazards){
    const gap=a.s-this.s,closing=speed-a.speed;
    const reach=rivalHalf.z+a.halfZ+4;
    const width=rivalHalf.x+a.halfX+.58;
    if(gap>reach+Math.max(0,closing)*3.1+12||gap< -reach+Math.min(0,closing)*2.2-5)continue;
    const t=Math.abs(closing)<.1?(gap>0?3:0):clamp(gap/closing,0,3);
    const crosses=(time:number)=>{
     const lateral=this.x+delta*MathUtils.smoothstep(time,0,duration);
     return Math.abs(lateral-(a.line?.(time)??a.x))<width;
    };
    const window=Math.min(1.4,reach/Math.max(1,Math.abs(closing))+.18);
    let unsafe=false;
    for(let j=0;j<=4;j++){
     const time=clamp(t+window*(j/2-1),0,3);
     if(crosses(time)){unsafe=true;break;}
    }
    if(!unsafe)continue;
    // Don't cut across a car alongside or arriving from behind.
    if(gap<0){
     if(Math.abs(delta)>.25)cost+=130;
     continue;
    }
    const room=Math.max(0,gap-reach-.22*speed);
    const follow=Math.sqrt(a.speed*a.speed+2*(brake-6)*room);
    safe=Math.min(safe,follow);
    cost+=Math.max(0,3.3-t)*12;
    // Even under emergency braking favour a line with a clear exit.
    if(Math.abs(x-(a.line?.(t)??a.x))<width)cost+=8;
   }
   const score=safe-cost;
   if(score>best){best=score;next=x;this.targetSpeed=safe;}
  }
  this.targetX=next;
 }

 advance(dt:number){
  const p=sample(this.s);
  const gas=this.speed<this.targetSpeed;
  const engine=advancePowertrain(this.gear,this.speed,gas,dt);
  this.braking=this.speed>this.targetSpeed+.8;
  const drag=gas?this.gear.roadDrag:3.8;
  const acceleration=engine-drag-this.gear.shiftDrag+easyGradeAcceleration(p.g);
  this.speed=Math.max(0,this.speed+dt*(acceleration-(this.braking?brake:0)));
  // After an impact, a stopped nose can only creep out sideways until clear.
  const lateralLimit=Math.min(6.3,Math.max(this.touchingPlayer?1.65:0,this.speed*.24));
  const desired=clamp((this.targetX-this.x)*3,-lateralLimit,lateralLimit);
  this.vx+=clamp(desired-this.vx,-12*dt,12*dt);
  this.s+=dt*worldSpeed(this.speed)*Math.cos(this.yaw)/Math.hypot(1,p.g)/(1-p.k*this.x);
  const edge=bound(this.s);
  this.x=clamp(this.x+this.vx*dt,-edge,edge);
  this.age+=dt;
 }
 get yaw(){return Math.atan2(this.vx,Math.max(8,this.speed));}
 get width(){return rivalHalf.x+Math.abs(Math.sin(this.yaw))*rivalHalf.z;}

 // A new clean run needs daylight behind the GT. Waiting alongside or
 // driving on after a shove cannot unlock this pass retroactively.
 checkRun(gap:number,dt:number){
  if(this.clean||this.passed)return;
  this.clearTime=gap>=15?this.clearTime+dt:0;
  if(this.clearTime>=.8)this.clean=true;
 }
 separate(a:Body,previousX:number,player?:Drive,previousS=this.s){
  if(player){
   const face=meetVehicle(player,this,'rival',this.width,rivalHalf.z,previousS,this.vx);
   if(!face)return;
   this.clean=false;this.clearTime=0;
   if(face==='behind')this.braking=true;
   if(face==='side'){
    const dir=Math.sign(this.x-a.x)||1;
    if(dir*this.vx<0)this.vx=0;
    // When the player is pinned to the edge the GT takes the remainder.
    const limit=bound(this.s);
    const clear=this.width+playerProjectedHalfWidth(player.m.heading+player.m.rotation)+.01;
    this.x=dir*Math.min(limit,Math.max(this.x*dir,player.m.lateral*dir+clear));
   }
   this.nextPlan=0;
   return;
  }
  const dx=this.x-a.x,dz=this.s-a.s;
  const width=this.width+a.halfX,reach=rivalHalf.z+a.halfZ;
  if(Math.abs(dx)>=width||Math.abs(dz)>=reach)return;
  this.trafficContacts++;
  const side=Math.sign(previousX-a.x)||Math.sign(dx)||1;
  const kind=width-Math.abs(dx)<reach-Math.abs(dz)?'side':'rear';
  if(kind==='side'){
   if(this.vx*side<0)this.vx=0;
   const edge=bound(this.s);
   const outer=a.x+side*(this.width+a.halfX+.02);
   this.x=clamp(outer,-edge,edge);
  }else{
   this.s=a.s+(dz>=0?1:-1)*(reach+.01);
   if(dz<0){this.speed=Math.min(this.speed,a.speed);this.braking=true;}
  }
  this.nextPlan=0;
  return true;
 }
}

// Follow the same roll-out as the player once race physics stops, preserving
// the cross-line gap in the wide celebration shot.
export function pursuitStation(r:PursuitCar,player:number,finale:number){
 return r.s+(finale<0?0:player-finish);
}

export class HomewardPursuit {
 active?:PursuitCar;
 next=0;
 passes=0;
 passedAt=-Infinity;
 deniedAt=-Infinity;
 constructor(private readonly traffic:readonly Civilian[],public choice:RivalChoice='auto'){}
 reset(start:number){
  this.active=undefined;this.passes=0;this.passedAt=this.deniedAt=-Infinity;this.next=0;
  while(this.next<encounters.length&&encounters[this.next].at<start)this.next++;
 }
 step(d:Drive,dt:number,previousStation=d.s){
  if(this.choice==='off'||dt<=0)return;
  if(!this.active){
   while(this.next<encounters.length&&d.s>encounters[this.next].at+280)this.next++;
   const leg=encounters[this.next];
   if(!leg||d.s<leg.at||d.s<d.start+240)return;
   const s=d.s+132;
   const x=[leg.x,-leg.x,...laneChoices].find(x=>Math.abs(x)<bound(s)-.6&&
    !this.traffic.some(a=>a.active&&a.s>s-20&&a.s<s+85&&Math.abs(a.x-x)<a.halfX+1.8));
   if(x===undefined)return;
   const paint=this.choice==='auto'?(this.next%2?'red':'silver'):this.choice;
   this.active=new PursuitCar(this.next++,s,x,paint);
  }
  const r=this.active,m=d.m;
  const player={s:d.s,x:m.lateral,speed:m.speed,halfX:playerProjectedHalfWidth(m.heading+m.rotation),halfZ:playerHalf.z};
  if(r.age>=r.nextPlan){
   const hazards:Hazard[]=[{...player,line:t=>m.lateral+m.sideSpeed*Math.min(t,.48)}];
   for(const a of this.traffic)if(a.active&&Math.abs(a.s-r.s)<310){
    hazards.push({s:a.s,x:a.x,speed:a.speed,halfX:a.halfX,halfZ:a.halfZ,line:t=>trafficLine(a,a.s+t*a.speed,t)});
   }
   r.plan(hazards);r.nextPlan=r.age+.10;
  }
  const previousX=r.x,previousS=r.s,previousGap=r.s-previousStation;
  r.advance(dt);
  r.separate(player,previousX,d,previousS);
  for(const a of this.traffic)if(a.active&&r.separate(a,previousX))deflectDriver(a,d.elapsed,a.x-r.x);
  const gap=r.s-d.s;
  r.checkRun(gap,dt);
  const passed=!r.passed&&gap< -7;
  if(gap< -180||gap>480||r.s>finish+76)this.active=undefined;
  if(passed){
   r.passed=true;
   if(!r.clean){this.deniedAt=d.elapsed;return;}
   this.passes++;
   const fraction=previousGap<=-7?0:(previousGap+7)/(previousGap-gap);
   this.passedAt=d.elapsed-dt*(1-fraction);
   return {id:r.index,time:this.passedAt};
  }
 }
}
