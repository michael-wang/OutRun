import {easySlideContact} from '../arcade/flow-driving';
import type {RoadProp} from '../civilian-driving';
import {playerHalf} from '../player-footprint';
import {roadUse} from '../road-object-use';
import {sweptVehicleContact} from '../traffic-impact';
import type {Drive} from './drive';
import {laneEdge,point,rim,sample} from './route';

// Optional authored encounters. No locations, global clock or active race hooks.
// Side is the bank of origin, +1 on the right. All distances are road metres.
type Site={kind:'deer'|'rockfall';at:number;side:-1|1};
type Pose={s:number;x:number;lift:number;roll:number};
const clamp=(t:number)=>Math.min(1,Math.max(0,t));
const smooth=(t:number)=>{const v=clamp(t);return v*v*(3-2*v);};

export function createEncounter({kind,at,side}:Site){
 const rock=kind==='rockfall',lead=rock?216:137;
 const count=rock?3:2;
 const halfX=rock?.57:.446,halfZ=rock?.57:.048;
 const hits=new Map<number,Pose & {time:number;speed:number;away:number}>();
 let age:number|null=null;

 // One rolling stone enters a lane. The two smaller pieces stay beyond the rail.
 // The deer start in staggered order and run all the way across the formation.
 function path(i:number,t:number):Pose{
  if(rock){
   const u=smooth((t-[0,.50,.88][i])/[2.68,2.62,3.08][i]);
   const s=at+[-.7,-1.8,1.1][i]+[2.1,-4.8,6.5][i]*u;
   const bank=rim(s,side),end=i?bank+1.6*i:laneEdge(s)-1.21;
   const offset=(bank+18+i*.5)*(1-u)+end*u;
   const bounce=.56*Math.abs(Math.sin(u*12.2+i))*Math.sin(Math.PI*u)*(1-smooth((u-.68)/.30));
   const rise=10*smooth((offset-bank+3)/21)+1.2*smooth(1-Math.abs(offset-bank)/3);
   return {s,x:side*offset,lift:rise+bounce+[.64,.48,.44][i],roll:u*(16+i*2)};
  }
  const u=clamp((t-.48-i*.37)/2.85);
  const x=side*((rim(at,side)+2.8)*(1-u)-(rim(at,-side)+2.8)*u);
  return {s:at-i*5+u*2.4,x,lift:.05+.12*Math.abs(Math.sin(t*17+i*.47)),roll:0};
 }
 function pose(i:number,t:number):Pose|undefined{
  const hit=hits.get(i);
  if(hit){
   const a=t-hit.time;
   if(rock||a>=2.5)return;
   const flight=.45+.62*clamp(hit.speed/82),air=Math.min(a,flight);
   return {s:hit.s+air*(3.2+.25*hit.speed),x:hit.x+hit.away*a*6,
    lift:.05+4.905*air*(flight-air),roll:hit.away*.9*Math.sin(Math.PI*air/flight)};
  }
  if(t<0||(!rock&&t>=.48+i*.37+2.85))return;
  return path(i,t);
 }
 function occupies(i:number,p:Pose){
  return !hits.has(i)&&(rock?i===0&&Math.abs(p.x)<laneEdge(p.s)+halfX:Math.abs(p.x)<rim(p.s,Math.sign(p.x))+halfX);
 }
 function traffic():RoadProp[]{
  const out:RoadProp[]=[];
  if(age===null)return out;
  for(let i=0;i<count;i++){
   const p=pose(i,age);
   if(!p||!occupies(i,p))continue;
   const next=path(i,age+.02);
   out.push({...(rock?roadUse.rockfall:roadUse.animal),s:p.s,x:p.x,halfX,halfZ,
    speed:(next.s-p.s)*50,vx:(next.x-p.x)*50});
  }
  return out;
 }
 // Call once per physics step after advanceDrive. Interpolate the trigger so
 // that the first tick gets only the time actually spent inside the approach.
 function step(d:Drive,fromS:number,fromX:number,dt:number){
  if(dt<=0)return;
  const {s,m}=d,trigger=at-lead;
  if(age===null){
   if(s<trigger||fromS>at+7)return;
   age=s>fromS?-dt*clamp((trigger-fromS)/(s-fromS)):0;
  }
  const t0=age;
  age+=dt;
  if(s<at-10||fromS>at+10)return;
  for(let i=0;i<count;i++){
   if(hits.has(i))continue;
   const a=path(i,t0),b=path(i,age);
   if(!occupies(i,a)&&!occupies(i,b))continue;
   const before=point(fromS,fromX).sub(point(a.s,a.x)),after=point(s,m.lateral).sub(point(b.s,b.x));
   const hit=sweptVehicleContact(before.x,before.z,after.x,after.z,playerHalf.x,playerHalf.z,
    -sample(s).h-m.heading-m.rotation,halfX,halfZ,-sample(b.s).h);
   if(!hit)continue;
   const time=t0+dt*hit.time,p=path(i,time);
   if(!occupies(i,p))continue;
   const away=p.x<fromX+(m.lateral-fromX)*hit.time?-1:1;
   const force=Math.min(.94,.29+m.speed*.012);
   hits.set(i,{...p,time,speed:m.speed,away});
   m.speed*=rock?.76:.67-force*.14;
   if(!rock)m.heading-=away*.09;
   easySlideContact(m,rock?.70:.8);
   d.hits++;
   return {kind,side:away,force:rock?.70:force};
  }
 }
 return {
  kind,side,count,step,traffic,
  warning:(s:number)=>s>=at-lead-30&&s<=at+6&&(rock?!hits.has(0):(age??0)<3.7)?(rock?'注意落石':'當心鹿群'):null,
  pose:(i:number)=>age===null?undefined:pose(i,age),
  get age(){return age;},
  reset(){age=null;hits.clear();},
 };
}
export type Encounter=ReturnType<typeof createEncounter>;
