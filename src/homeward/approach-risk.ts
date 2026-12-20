import {MathUtils} from 'three';
import {playerHalf,playerProjectedHalfWidth} from '../player-footprint';
import type {Drive} from './drive';
import {finish,sample} from './route';
import {trafficLine,type Driver} from './road-users';
import {rivalHalf,type PursuitCar} from './rival';
import {worldSpeed} from '../pace';

const {clamp,smoothstep}=MathUtils;
type Target=Driver|PursuitCar;

// Forecast in road coordinates. An adjacent vehicle on the far side of a
// bend may be directly ahead in screen space without crossing our path.
export function approachStrength(d:Drive,a:Target){
 const gap=a.s-d.s,m=d.m;
 if(gap<=0||gap>360||m.speed<1)return 0;
 const civilian='offset' in a;
 const reach=playerHalf.z+(civilian?a.halfZ:rivalHalf.z);
 const halfWidth=playerProjectedHalfWidth(m.heading+m.rotation)+(civilian?a.halfX:a.width);
 // Same conversion from road speed to station speed as the driving model.
 const mid=sample(d.s+gap*.5),curve=mid.k;
 const rate=(x:number)=>1/Math.sqrt(1+mid.g*mid.g)/Math.max(.85,1-curve*x);
 const ourSpeed=m.speed*Math.cos(m.heading)*rate(m.lateral);
 const theirSpeed=civilian?a.speed:worldSpeed(a.speed)*Math.cos(a.yaw)*rate(a.x);
 const closing=ourSpeed-theirSpeed;
 if(closing<=.5)return 0;
 const enter=Math.max(0,(gap-reach)/closing);
 if(enter>=3.2||d.s+ourSpeed*enter>=finish)return 0;
 const leave=Math.min(3.2,(gap+reach)/closing);
 // Allow for sustained lateral motion but don't project a brief countersteer
 // across six lanes. Use the planned taper and merge rather than image X.
 let separation=Infinity;
 // Advance GT's lateral controller through the same samples. A car just
 // starting its lane change cannot instantly clear our front bumper.
 let x=a.x,vx=a.vx,time=0;
 for(let i=0;i<=4;i++){
  const t=enter+(leave-enter)*i/4;
  const us=m.lateral+m.sideSpeed*(1-Math.exp(-1.25*t))/1.25;
  let them:number;
  if(civilian){
   const planned=trafficLine(a,a.s+theirSpeed*t,t);
   const immediate=a.x+a.vx*t;
   them=MathUtils.lerp(immediate,planned,smoothstep(t,0,.65));
  }else{
   const limit=Math.min(6.3,Math.max(a.touchingPlayer?1.65:0,a.speed*.24));
   while(time<t){
    const dt=Math.min(.05,t-time);
    vx+=clamp(clamp((a.targetX-x)*3,-limit,limit)-vx,-12*dt,12*dt);
    x+=vx*dt;time+=dt;
   }
   them=x;
  }
  separation=Math.min(separation,Math.abs(them-us));
 }
 const overlap=1-smoothstep(separation,halfWidth-.32,halfWidth+.46);
 const urgency=1-smoothstep(enter,1.25,3.2);
 return overlap*urgency*smoothstep(closing,.5,5);
}

export function followRisk(current:number,target:number,dt:number){
 const tau=target>current?.11:.24;
 const value=MathUtils.lerp(current,target,1-Math.exp(-clamp(dt,0,.12)/tau));
 return value<.0001?0:value;
}
