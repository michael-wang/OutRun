import {MathUtils} from 'three';
import {shuttle} from '../player-footprint';
import {fileGap,interval,lineX,lineZ,schoolRow,schoolX,team,type schedule} from './practice-trip';

const {sin,cos,atan2,hypot,PI}=Math;
const {lerp,smoothstep:s,clamp}=MathUtils;
type Times=ReturnType<typeof schedule>;
export type StopFrame={x:number;z:number;angle:number};
// Local coordinates follow the curb, with +z pointing back down the road.
function door(car:StopFrame,d:number){
 return {x:car.x+cos(car.angle)*d+sin(car.angle)*shuttle.doorZ,
         z:car.z+sin(car.angle)*d-cos(car.angle)*shuttle.doorZ};
}
function turn(a:number,b:number,w:number){return a+w*atan2(sin(b-a),cos(b-a));}
function move(x:number,z:number,u:number,v:number,f:number){
 const t=clamp(f,0,1);
 return {x:lerp(x,u,t),z:lerp(z,v,t),yaw:atan2(u-x,v-z),dist:t*hypot(u-x,v-z)};
}
// A common point on the step, a brief weight transfer and a duck under
// the header. The cabin model takes over only once the cap is inside.
function step(car:StopFrame,time:number,out:boolean){
 const f=clamp(time/.64,0,1);
 const {x,z}=door(car,lerp(.7,1.92,f));
 const crouch=1-s(f,.18,.69)+.3*(s(f,.5,.68)-s(f,.68,.91));
 const ground=out?.027+.133*s(x,5.68,6.33):.052+.054*s(x,10,10.9);
 return {x,z,y:lerp(.391,ground,s(f,.27,.81))+.076*sin(f*PI),yaw:(out?1:-1)*PI/2-car.angle,
  stride:.61,gait:f*PI*2,crouch,turn:0,salute:0,wave:0};
}
export function boardPlayer(i:number,time:number,c:Times,car:StopFrame){
 const remain=c.first+i*interval-time;
 if(remain<=0)return;
 if(remain<.64)return step(car,remain,false);
 const at=door(car,1.92),wait=schoolRow(i);
 const queue=move(schoolX,wait,schoolX,schoolRow(0),i?(time-.25-i*.22)/(.39*i):1);
 const travel=time-i*interval;
 const corner=move(schoolX,schoolRow(0),schoolX-1.08,schoolRow(0)-.31,(travel-.25)/.44);
 const last=move(corner.x,corner.z,at.x,at.z,(travel-.69)/(c.first-1.33));
 const {x,z}=travel<.25?queue:last;
 const waitTime=time-.25-i*.22;
 const toward=turn(PI,corner.yaw,s(travel,.09,.4));
 const follow=turn(toward,last.yaw,s(travel,.51,.85));
 const yaw=turn(turn(-PI/2,i?follow:turn(corner.yaw,last.yaw,s(travel,.51,.85)),s(waitTime,-.25,.12)),
                -PI/2-car.angle,s(remain*-1,-1.1,-.64));
 return {x,z,y:.052+.054*s(x,10,10.9),yaw,stride:s(waitTime,-.07,.08)*.86,gait:(queue.dist+corner.dist+last.dist)*4.8,
  crouch:0,turn:.38*(1-s(waitTime,-.25,0)),salute:0,wave:i===team-1?1-s(time,.89,1.65):0};
}
export function fieldSpot(i:number){
 return {x:47.5-(i%4)*4,z:i<4?21.5:11.4};
}
// The players leave the front row first. They approach their place from
// the road side, leaving the far side clear for the single-file departure.
export function parkPlayer(i:number,time:number,c:Times,car:StopFrame){
 const age=time-c.stepOff-i*interval;
 if(age<0)return;
 if(age<.64)return step(car,age,true);
 const offset=car.z>0?-lineZ(i):lineZ(i);
 const z=car.z+offset,at=door(car,1.92),baseYaw=atan2(car.x-lineX,-1.54-offset);
 const dist=hypot(lineX-at.x,z-at.z),run=Math.max(.94,dist/3.05);
 const start=c.leave+i*fileGap;
 if(time<start){
  const f=clamp((age-.64)/run,0,1);
  const m=move(at.x,at.z,lineX,z,f);
  const align=s(f,.79,1),about=s(time,start-.35,start);
  const face=turn(turn(PI/2-car.angle,m.yaw,s(f,0,.21)),-PI/2,align);
  const salute=s(time,c.salute+.024*(i%3),c.salute+.33)-s(time,c.leave-.87,c.leave-.49);
  return {x:m.x,z:m.z,y:.027+.133*s(m.x,5.68,6.33),yaw:turn(face,PI/2,about),
   turn:align*(baseYaw+PI/2)*.82*(1-about),stride:.96-.96*align,gait:m.dist*4.24,crouch:0,salute,wave:0};
 }
 const t=time-i*fileGap;
 const file=move(lineX,z,12.56,z,(t-c.leave)/.61);
 const gate=move(12.56,z,16,0,(t-c.leave-.61)/(c.gate-c.leave-.61));
 const pass=move(16,0,25,2.6,(t-c.gate)/(c.field-c.gate));
 const target=fieldSpot(i),arrive=c.practice-1.74+i*.209;
 const play=move(25,2.6,target.x,target.z,(time-(c.field+i*fileGap))/(arrive-(c.field+i*fileGap)));
 const m=t<c.leave+.61?file:t<c.gate?gate:t<c.field?pass:play;
 const round=turn(turn(file.yaw,gate.yaw,s(t,c.leave+.38,c.leave+.88)),pass.yaw,s(t,c.gate-.18,c.gate+.22));
 const end=s(time,arrive-.51,arrive);
 const yaw=turn(turn(round,play.yaw,s(t,c.field-.22,c.field+.27)),i<4?PI:0,end);
 const y=lerp(.16,.04,s(m.x,24.1,24.58))+.093*s(m.x,31.65,32.1)+.044*s(m.x,37.75,38.2)*s(m.z,14.75,15.1);
 return {x:m.x,z:m.z,y,yaw,stride:1-end,gait:(file.dist+gate.dist+pass.dist+play.dist)*3.77,
  turn:0,crouch:end*.35,salute:0,wave:0};
}

// Four pairs play catch. The two gloves and the ball use the same release
// clock, with staggered wind-ups and a parabolic arc across the infield.
export function toss(lane:number,age:number){
 const phase=Math.max(0,age-lane*.21)%3.4;
 const forward=phase<1.7,t=phase%1.7;
 const flight=clamp((t-.46)/.92,0,1);
 const pitch=-s(t,0,.26)+2*s(t,.26,.49)-s(t,.49,.82);
 const catchBall=s(t,.76,1.25)-s(t,1.42,1.69);
 const a=fieldSpot(lane),b=fieldSpot(lane+4);
 return {forward,pitch,catchBall,air:t>.46&&t<1.38,x:a.x+(forward?1:-1)*.17,
  z:forward?lerp(a.z-.54,b.z+.5,flight):lerp(b.z+.54,a.z-.5,flight),
  y:1.19+5.48*flight*(1-flight)-.22*flight};
}
