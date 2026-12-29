import {MathUtils,type Vector3} from 'three';
import {stepEasyArcade} from '../arcade/flow-driving';
import {playerHalf} from '../player-footprint';
import {hit,type Drive} from './drive';
import {point,sample} from './route';
import {block,boulevard,clearance,deck,divider,ground,height,junction,lane,limit,mouth,origin,outer,parking,stop,type CarPlan} from './town-road';

const {sin,cos,abs,PI}=Math;
const {clamp,smoothstep,lerp}=MathUtils;
const east=PI/2;
// Include the painted shell allowance here: the divider posts and the
// station platform sit immediately beside the narrow local lane.
const bodyX=playerHalf.x+.11,bodyZ=playerHalf.z+.11;
const threshold=junction-16;

function curb(d:Drive,dt:number,side:number,closing:number){
 const m=d.m;
 const force=Math.min(1,m.speed*(.012+closing)/15);
 if(d.offTime<=0){
  hit(d,1-.008-.18*force,{kind:'curb',side,force,glance:1-Math.min(1,closing/.2)});
 }else{
  const pressure=Math.max(0,side*m.steering);
  m.speed*=Math.exp(-dt*(.11+.36*pressure));
  d.rub=Math.min(1,m.speed/45)*(.42+.58*pressure);
 }
 d.edgeSide=side;d.offTime=.32;
}

export function schoolDrive(){
 let car:CarPlan|undefined;
 let distance=0,parked=false,missed=false,done=false;
 let bearing=0,blocked=0;
 function reset(d:Drive){
  d.m.lateral=lane;
  car=undefined;bearing=distance=blocked=0;
  parked=missed=done=false;
 }
 function approach(d:Drive,dt:number,axis:number,gas:number,brake:number){
  const {m,s}=d,p=sample(s),previous=m.heading;
  const {advance}=stepEasyArcade(m,d.gear,axis,gas,brake,dt,p.k,sample(s+m.speed*.22).k,p.g,0);
  d.s+=advance*dt;
  const reach=bodyX*cos(m.heading)+bodyZ*abs(sin(m.heading));
  const side=m.lateral>outer-reach?1:m.lateral<divider+reach?-1:0;
  if(side){
   const into=side*m.heading;
   curb(d,dt,side,Math.max(0,sin(into)));
   if(into>0)m.heading=side*Math.max(0,side*previous-2.8*dt);
   const r=bodyX*cos(m.heading)+bodyZ*abs(sin(m.heading));
   m.lateral=clamp(m.lateral,divider+r+.002,outer-r-.002);
   m.sideSpeed=m.speed*sin(m.heading);
  }
  if(abs(d.s-stop)<=12&&m.speed<.35)parked=true;
  if(d.s>=threshold){
   const p=point(d.s,m.lateral);
   car={...block(p.x,p.z),yaw:sample(d.s).h+m.heading-origin.h};
  }
 }

 // Between the curbs there are two valid tangents. Let the driver's actual
 // heading choose the frame for Easy alignment. Distance never rotates it.
 function cross(d:Drive,q:CarPlan,dt:number,axis:number,gas:number,brake:number){
  const {m}=d,{u,v,yaw}=q;
  const base=east*smoothstep(yaw,0,east);
  const slope=height(u+.5*sin(yaw),v+.5*cos(yaw))-height(u-.5*sin(yaw),v-.5*cos(yaw));
  m.heading=yaw-base;
  stepEasyArcade(m,d.gear,axis,gas,brake,dt,0,0,slope,0);
  q.yaw=lerp(yaw,base+m.heading,smoothstep(m.speed,0,3));
  const step=dt*m.speed/Math.hypot(1,slope);
  q.u+=sin(q.yaw)*step;q.v+=cos(q.yaw)*step;
  // The same signed distance describes the swept turn and both straight
  // exits. Remove penetration, never advance along a scripted turn arc.
  const bound=clearance(q,bodyX,bodyZ);
  if(bound.gap<0){
   const {du,dv}=bound,closing=Math.max(0,-du*sin(q.yaw)-dv*cos(q.yaw));
   const side=du*cos(q.yaw)-dv*sin(q.yaw)<0?1:-1;
   curb(d,dt,side,closing);
   if(closing>0&&m.speed>0){
    const tangent=q.yaw-side*Math.asin(Math.min(1,closing));
    // A scrape can straighten the body along the current road. Only
    // steering can rotate it away from that road towards the other one.
    const aligned=yaw<east/2?0:east;
    const correction=clamp(tangent,Math.min(aligned,q.yaw),Math.max(aligned,q.yaw));
    if(axis*side>=0)q.yaw=clamp(correction,yaw-2.8*dt,yaw+2.8*dt);
    m.speed*=Math.exp(-dt*3*closing*closing);
   }
   // A rotated footprint can wedge between two boundaries. Retry just
   // the translation with the last safe yaw, or keep the last safe pose.
   const moveU=q.u,moveV=q.v;
   for(let attempt=0;attempt<2;attempt++){
    for(let i=0;i<4;i++){
     const r=clearance(q,bodyX,bodyZ);
     if(r.gap>=0)break;
     q.u+=r.du*(.001-r.gap);q.v+=r.dv*(.001-r.gap);
    }
    if(clearance(q,bodyX,bodyZ).gap>=0&&Math.hypot(q.u-u,q.v-v)<=step+.025)break;
    q.yaw=yaw;q.u=attempt?u:moveU;q.v=attempt?v:moveV;
   }
  }
  const p=boulevard(q.u,q.v);
  d.s=p.s;m.lateral=p.x;m.heading=q.yaw+origin.h-p.h;m.sideSpeed=m.speed*sin(m.heading);
  // A head-on miss against the far footpath is also a retry. Allow time
  // to steer clear; an intentional brake or a parked car can wait forever.
  blocked=gas>0&&brake===0&&Math.hypot(q.u-u,q.v-v)<.8*dt&&bound.gap<0?blocked+dt:0;
  if(q.v>11||blocked>1)missed=true;
  if(q.u>=limit||q.u>=parking-10&&m.speed===0)done=true;
 }

 function step(d:Drive,dt:number,axis:number,gas:number,brake:number){
  const {m,s}=d;
  const pos=point(s,m.lateral);
  d.previous.s=s;d.previous.dt=dt;
  d.cooldown=Math.max(0,d.cooldown-dt);
  d.offTime=Math.max(0,d.offTime-dt);d.rub=Math.max(0,d.rub-6*dt);
  if(car)cross(d,car,dt,axis,gas,brake);else approach(d,dt,axis,gas,brake);
  const next=point(d.s,m.lateral);
  const travel=pos.distanceTo(next);
  distance+=travel;
  d.elapsed+=dt;d.max=Math.max(d.max,m.speed);
  return travel;
 }

 // Feed the standard rig a road through the car. A normal 34 m lookahead
 // along a 9 m bend would face the buildings before the player had turned.
 function chase(d:Drive,dt:number){
  const {s,m}=d;
  const q=car,blend=smoothstep(s,threshold-22,threshold);
  const angle=q?.yaw??sample(s).h-origin.h;
  const target=clamp(angle,0,east);
  bearing=clamp(lerp(bearing,target,1-Math.exp(-dt*10)),target-.26,target+.26);
  const heading=q?angle-bearing:m.heading;
  const lateral=m.lateral-lane;
  const shift=q?lerp(clamp(lateral,-2,2),-q.v,smoothstep(bearing,0,east)):lateral;
  const p=point(s,m.lateral),h=q?origin.h+bearing:sample(s).h;
  const road=(at:number,x:number,out:Vector3)=>{
   if(blend<1){
    // The shelter fascia overhangs the right edge at phone eye height.
    const shelter=at<s?smoothstep(at,1460,1476)-smoothstep(at,1486,1498):0;
    point(at,lane+lerp(x,Math.min(x,.28),shelter),.016,out);
   }
   if(!blend)return out;
   const t=at-s;
   const u=p.x+t*sin(h)+(x-shift)*cos(h),z=p.z-t*cos(h)+(x-shift)*sin(h);
   const y=q?lerp(height(q.u,q.v),deck(q.u+t*sin(bearing)),smoothstep(q.u,17,28)):sample(at).y;
   if(blend===1)return out.set(u,y,z);
   return out.lerp(out.clone().set(u,y,z),blend);
  };
  return {road,heading,lateral:shift};
 }

 return {step,reset,chase,ground,
  get distance(){return distance;},
  get finished(){return done||missed;},
  get missed(){return missed;},
  get parked(){return parked;},
  get intoStreet(){return car?Math.max(0,car.u-mouth):0;},
  inspect:()=>({distance,parked,missed,done,car:car&&{...car},bearing}),
 };
}
