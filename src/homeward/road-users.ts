import {approachRisk,clearance,predictX,protest,type RoadBody,type Obstacle} from '../civilian-driving';
import {MathUtils} from 'three';
import {laneOffset,lanes} from './network';
import {laneWidth} from './route';

const {clamp}=MathUtils;
// A branch can supply its own lane centres and usable widths, retaining
// the same following, yielding, passing and horn decisions.
type Path={centre:(s:number)=>number;edge:(s:number)=>number;canPass:(s:number,x:number)=>boolean};
type Line={type:string,d:number,at:number,path?:Path};
export function scooterLine(s:number,d:number,at:number){
 const bias=.17*Math.sin(s*.019+at)+.09*Math.sin(s*.047+at*.61);
 return laneOffset(s,d)+bias;
}
function centre(a:Line,s:number){
 if(a.path)return a.path.centre(s);
 return a.type==='scooter'?scooterLine(s,a.d,a.at):laneOffset(s,a.d);
}
export function driverState(v:number){
 return {contactAt:-Infinity,speed:v,limit:v,offset:0,goal:0,steer:0,vx:0,nextPlan:0,hold:0,
  hornAt:undefined as number|undefined,blockedAt:undefined as number|undefined,crashedAt:undefined as number|undefined,previousS:0,previousX:0};
}
export type Driver=RoadBody & Line & ReturnType<typeof driverState> & {v:number};
const changeRate=(a:Line)=>a.type==='bus'?2.15:a.type==='bike'?1.75:2.78;
const approach=(x:number,target:number,step:number)=>x+clamp(target-x,-step,step);

// Project the actual deviation from the authored centre, including road tapers.
// The GT uses the same forecast as a following car. A wreck never drifts.
export function trafficLine(a:Line & Partial<Driver>,s:number,t=0){
 if(a.crashedAt!==undefined&&a.x!==undefined)return a.x;
 const shift=a.offset??0;
 return centre(a,s)+approach(shift,a.goal??shift,t*changeRate(a));
}
function predict(b:Obstacle,t:number){
 if('offset' in b)return trafficLine(b as Driver,b.s+b.speed*t,t);
 return predictX(b,t);
}

// A pass is a continuous lateral manoeuvre, not a teleport between lane centres.
// Check the whole merge, including a fast car closing from behind, and the
// re-entry path. The longitudinal controller brakes until the nose is clear.
function open(a:Driver,goal:number,others:readonly Obstacle[]){
 const duration=.45+Math.abs(goal-a.offset)/changeRate(a);
 const horizon=Math.max(2.6,duration+.7);
 const base=centre(a,a.s);
 const xAt=(t:number)=>centre(a,a.s+a.speed*t)+approach(a.offset,goal,Math.max(0,t-.18)*changeRate(a));
 for(const t of [0,duration*.5,duration,horizon]){
  const s=a.s+a.speed*t;
  const x=centre(a,s)+goal;
  if(Math.abs(x)+a.halfX+.45>(a.path?.edge(s)??lanes(s).edge))return false;
  if(goal!==0&&a.path&&!a.path.canPass(s,x))return false;
 }
 for(const b of others){
  if(b===a)continue;
  const gap=b.s-a.s,closing=a.speed-b.speed;
  const reach=a.halfZ+b.halfZ+2.3,width=clearance(a,b);
  if(gap>reach+Math.max(0,a.v-b.speed)*3.4+3||gap< -reach+Math.min(0,closing)*horizon-3)continue;
  // Never cut off a passing car, even when it is still behind at lane entry.
  const front=gap>=0&&b.speed<a.v;
  const at=clamp(gap/(Math.abs(closing)<.01?.01:closing),0,horizon);
  const inWay=front&&Math.abs(base+a.offset-b.x)<width;
  for(const t of [0,duration*.33,duration*.66,duration,horizon,at]){
   const dz=gap-closing*t;
   const x=predict(b,t);
   if(Math.abs(dz)<reach+1.5&&Math.abs(xAt(t)-x)<width){
    // When already queued at a bumper, check the exit and let braking
    // preserve headway during the initial part of the manoeuvre.
    if(!inWay||t>=duration||Math.abs(base+goal-x)<width)return false;
   }
  }
  if(front&&Math.abs(base+goal-predict(b,Math.min(3.4,gap/(a.v-b.speed))))<width)return false;
 }
 return true;
}

function decide(a:Driver,time:number,others:readonly Obstacle[]){
 a.nextPlan=time+.09;
 let limit=a.v,blocked=false;
 for(const b of others){
  if(a===b)continue;
  const risk=approachRisk(a,a.v,b,t=>centre(a,a.s+t*a.v)+a.offset,t=>predict(b,t));
  if(!risk)continue;
  if(risk.blocked)blocked=true;
  limit=Math.min(limit,risk.limit);
 }
 a.limit=limit;
 if(blocked&&a.type!=='bike')protest(a,time,a.speed);
 if(a.goal!==0&&time>=a.hold&&open(a,0,others)){
  a.goal=0;
 }else if(blocked&&Math.abs(a.goal-a.offset)<.22){
  const step=a.type==='bike'?2.6:laneWidth;
  const side=a.x>0?-1:1;
  for(const goal of [side*step,-side*step]){
   if(goal===a.goal||!open(a,goal,others))continue;
   a.goal=goal;a.hold=time+2.4;break;
  }
 }
}

export function deflectDriver(a:Pick<Driver,'speed'|'type'|'contactAt'|'steer'|'vx'|'nextPlan'>,time:number,side:number,slow=.82){
 if(time-a.contactAt<.65)return;
 a.contactAt=time;a.speed*=slow;
 a.steer=a.vx=(Math.sign(side)||1)*(a.type==='bus'?2.3:3.5);
 a.nextPlan=time;
}

export function driveCivilian(a:Driver,others:readonly Obstacle[],time:number,dt:number){
 a.previousS=a.s;a.previousX=a.x;
 if(a.crashedAt!==undefined||dt<=0)return;
 if(time>=a.nextPlan)decide(a,time,others);
 a.speed=approach(a.speed,a.limit,(a.limit<a.speed?9.5:2.65)*dt);
 a.s+=a.speed*dt;
 const delta=a.goal-a.offset;
 const rate=Math.min(changeRate(a),Math.sqrt(8*Math.abs(delta)));
 a.steer=approach(a.steer,Math.sign(delta)*rate,4.5*dt);
 a.offset+=Math.sign(delta)===Math.sign(a.steer)?clamp(a.steer*dt,-Math.abs(delta),Math.abs(delta)):a.steer*dt;
 const edge=(a.path?.edge(a.s)??lanes(a.s).edge)-a.halfX-.14;
 a.x=clamp(centre(a,a.s)+a.offset,-edge,edge);
 a.vx=(a.x-a.previousX)/dt;
}
