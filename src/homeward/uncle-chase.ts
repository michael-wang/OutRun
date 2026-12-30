import {MathUtils} from 'three';
import {cyclistCrashFlight} from '../arcade/cyclist';
import {halfRoad} from './practice-road';
import {shuttle} from '../player-footprint';

export type Spill={s:number;x:number;side:number;speed:number;launch:number;time:number};
const {clamp,smoothstep}=MathUtils;
export const getUp=1.72,shout=2.66,runAt=3.08,winded=21.15,lookBack=22.75,curtain=26.2;
export const streetX=(s:number,x:number)=>clamp(x,.35-halfRoad(s),halfRoad(s)-.35);
export const uncle={at:117,paint:0xdd6920};
export function scooterAt(f:Spill,t:number){
 const slide=f.launch*.57*(1-Math.exp(-t*2.3))/2.3;
 return {s:f.s+slide,x:streetX(f.s+slide,f.x+f.side*Math.min(1.3,slide*.18))};
}

// One performing rider per street. Other collisions still own their falls,
// but cannot replace the rider being followed or enqueue a later chase.
export class UncleChase{
 fall?:Spill;
 rider?:typeof uncle;
 age=0;s=0;x=0;y=0;speed=0;stride=0;turn=0;gap=0;dx=0;
 phase:'idle'|'fall'|'down'|'up'|'run'|'window'|'rest'|'look'|'return'|'home'|'done'='idle';
 reset(){Object.assign(this,new UncleChase());this.fall=undefined;this.rider=undefined;}
 begin(fall:Spill,{at,paint}=uncle){
  // Collision runs before step() on this tick. Use the contact clock so
  // two hits on one tick and a hit exactly at mirror close are unambiguous.
  if(this.fall&&fall.time<this.fall.time+curtain)return;
  this.reset();
  this.rider={at,paint};this.fall=fall;this.phase='fall';
 }
 get mirror(){return !!this.fall&&this.age<curtain;}
 get walk(){return this.age>=getUp&&this.phase!=='done';}
 step(time:number,dt:number,bus:number,x:number,heading:number,speed:number){
  const f=this.fall;if(!f||this.phase==='done')return;
  const t=this.age=time-f.time;
  if(t<runAt){
   const flight=cyclistCrashFlight(Math.min(t,getUp),f.speed,f.launch-f.speed);
   this.s=f.s+flight.forward;
   this.x=streetX(this.s,f.x+.74*f.side*flight.side);
   this.y=flight.height;
   this.phase=t>=getUp?'up':this.y>.33?'fall':'down';
  }else{
   const returning=t>=curtain;
   const stop=smoothstep(t,winded-.85,winded);
   // First get outside the rear bumper. Then match the driver's window
   // on the left, including the bus yaw at the time it actually stops.
   const windowX=shuttle.halfX+.77;
   const side=streetX(bus,x+shuttle.driverZ*Math.sin(heading)-windowX*Math.cos(heading));
   const blocked=Math.abs(x-this.x)<shuttle.halfX+.39&&bus-this.s>shuttle.halfZ+.07;
   const bike=scooterAt(f,t);
   const outside=Math.abs(bus-this.s)<shuttle.halfZ+.61;
   // Walk past the back corner before crossing to the fallen scooter.
   // If it stopped next to the van, stay on the pavement side of it.
   const goal=returning?bike.s+.64:bus+(blocked?-shuttle.halfZ-.51:shuttle.driverZ*Math.cos(heading)+windowX*Math.sin(heading));
   const diff=goal-this.s;
   const across=(returning&&!outside?bike.x:side)-this.x;
   const target=returning?clamp(diff*2,-2.4,2.4):
    (1-stop)*clamp(diff*2.6+Math.min(speed,13.7),-4,14.1+.68*Math.sin(t*4));
   this.speed+=clamp(target-this.speed,-30*dt,24*dt);
   this.s+=this.speed*dt;
   const lateral=returning?2.1:5.2*(1-stop);
   this.x=streetX(this.s,this.x+clamp(across,-lateral*dt,lateral*dt));
   this.stride+=dt*Math.min(3.15,Math.abs(this.speed)*.19+Math.min(1,Math.abs(across))+.42)*(returning?1:1-stop);
   const close=Math.abs(diff)<1.3&&Math.abs(across)<.6&&!blocked;
   const angle=returning?Math.PI:Math.atan2(x-this.x,Math.max(.24,bus+shuttle.driverZ-this.s));
   this.turn+=(angle-this.turn)*(1-Math.exp(-dt*8));
   this.phase=returning?'return':t>=lookBack?'look':t>=winded?'rest':close?'window':'run';
   if(returning&&Math.hypot(diff,across)<.09&&!outside)this.phase='home';
   if(returning&&bus-this.s>64&&bus-bike.s>64)this.phase='done';
  }
  this.gap=bus-this.s;this.dx=this.x-x;
 }
 read(){
  const {phase,s,x,age,gap,dx,speed,mirror}=this;
  return {phase,s,x,age,gap,dx,speed,mirror,rider:this.rider};
 }
}
