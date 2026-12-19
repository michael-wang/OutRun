import type {DrivingState} from './handling';
import {civilianContact,trafficVehicleContactResponse} from './arcade-contact';
export interface TrafficCollision {actorId:number;type:number;civilian?:boolean;kind:'side'|'rear';side:number;distance:number;lateral:number;severity:number;relativeSpeed?:number;playerIsTrailing?:boolean}
/** Short road-space impulse layered after the unchanged steering integrator. */
export class TrafficImpact {
 velocity=0;yaw=0;roll=0;slide=0;flash=0;event?:TrafficCollision;
 reset(){this.velocity=this.yaw=this.roll=this.slide=this.flash=0;this.event=undefined;}
 kick(s:DrivingState,event:TrafficCollision){
  this.event=event;const v=event.severity;
  const response=event.civilian?civilianContact(event.kind,event.playerIsTrailing!==false,v,[1,1.32,1.18,1.1][event.type]):
   trafficVehicleContactResponse(event.kind,event.playerIsTrailing!==false,v);
  s.speed*=response.playerSpeedMultiplier;
  this.velocity=event.side*response.playerSideSpeed;
  this.flash=.12+.12*v;
 }
 update(s:DrivingState,dt:number,half:number){
  if(dt<=0)return;const old=s.lateral,decay=Math.exp(-dt/.4);
  if(Math.abs(this.velocity)>.001)s.lateral=Math.max(-half-1.1,Math.min(half+1.1,s.lateral+this.velocity*.4*(1-decay)));
  this.slide=Math.abs(s.lateral-old)/dt;this.velocity*=decay;const follow=1-Math.exp(-dt/.07);this.yaw+=(-Math.max(-.30,Math.min(.30,this.velocity*.065))-this.yaw)*follow;this.roll+=(Math.max(-.12,Math.min(.12,this.velocity*.025))-this.roll)*follow;this.flash=Math.max(0,this.flash-dt);
 }
}

/** Swept point against an expanded vehicle rectangle; catches fast crossings. */
export function sweptContact(x0:number,z0:number,x1:number,z1:number,width:number,length:number){
 let enter=0,exit=1,axis:'side'|'rear'=Math.abs(x0)/width>Math.abs(z0)/length?'side':'rear';
 for(const [a,b,r,label] of [[x0,x1,width,'side'],[z0,z1,length,'rear']] as const){
  const d=b-a;if(Math.abs(d)<1e-9){if(Math.abs(a)>r)return;continue;}
  const lo=Math.min((-r-a)/d,(r-a)/d),hi=Math.max((-r-a)/d,(r-a)/d);
  if(lo>enter){enter=lo;axis=label;}exit=Math.min(exit,hi);if(enter>exit)return;
 }
 if(exit<0||enter>1)return;return {time:enter,kind:axis};
}

/** Continuous separating-axis test in plan view. Both chassis translate during
 * this physics tick; their facing is taken from the current simulation pose.
 * Enclosing a turned car in a road-aligned box alone hits its empty corners. */
export function sweptVehicleContact(x0:number,z0:number,x1:number,z1:number,
 aWidth:number,aLength:number,aYaw:number,bWidth:number,bLength:number,bYaw:number):{time:number;kind:'side'|'rear';normalX:number;normalZ:number;remainingInset:number}|undefined{
 const ax=Math.cos(aYaw),az=-Math.sin(aYaw),bx=Math.cos(bYaw),bz=-Math.sin(bYaw);
 let enter=0,exit=1,kind:'side'|'rear'='rear',inside=-Infinity,normalX=0,normalZ=0,rebound=0;
 for(let i=0;i<4;i++){
  const nx=i===0?ax:i===1?-az:i===2?bx:-bz,nz=i===0?az:i===1?ax:i===2?bz:bx;
  const radius=aWidth*Math.abs(nx*ax+nz*az)+aLength*Math.abs(-nx*az+nz*ax)
    +bWidth*Math.abs(nx*bx+nz*bz)+bLength*Math.abs(-nx*bz+nz*bx);
  const from=x0*nx+z0*nz,to=x1*nx+z1*nz,delta=to-from;
  const face=i%2===0?'side':'rear';
  const remember=(at:number)=>{const sign=Math.sign(from+delta*at)||-Math.sign(delta)||1;kind=face;normalX=nx*sign;normalZ=nz*sign;rebound=radius;};
  if(enter===0&&Math.abs(from)-radius>inside){inside=Math.abs(from)-radius;remember(0);}
  if(Math.abs(delta)<1e-9){if(Math.abs(from)>radius)return;continue;}
  const lo=Math.min((-radius-from)/delta,(radius-from)/delta),hi=Math.max((-radius-from)/delta,(radius-from)/delta);
  if(lo>enter){enter=lo;remember(lo);}
  exit=Math.min(exit,hi);if(enter>exit)return;
 }
 return {time:enter,kind,normalX,normalZ,remainingInset:rebound-x1*normalX-z1*normalZ};
}
