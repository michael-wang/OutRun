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
  const sin=Math.sin(heading),cos=Math.cos(heading);
  const clearX=shuttle.halfX+.41,clearZ=shuttle.halfZ+.43;
  if(t<runAt){
   const flight=cyclistCrashFlight(Math.min(t,getUp),f.speed,f.launch-f.speed);
   this.s=f.s+flight.forward;
   this.x=streetX(this.s,f.x+.74*f.side*flight.side);
   this.y=flight.height;
   this.phase=t>=getUp?'up':this.y>.33?'fall':'down';
  }else{
   const returning=t>=curtain;
   const stop=smoothstep(t,winded-.85,winded);
   // A hard stop can leave the rider on the passenger side. Walk along
   // that side to the nearer bumper before crossing to the driver's window.
   const forward=(this.s-bus)*cos+(this.x-x)*sin;
   const right=(this.x-x)*cos-(this.s-bus)*sin;
   const blocked=!returning&&right> -clearX&&Math.abs(forward)<clearZ+1.2;
   const round=forward>=0?1:-1;
   const along=blocked?round*(clearZ+.37):shuttle.driverZ;
   const wait=blocked&&right>0&&Math.abs(forward)<clearZ+.11;
   const lane=wait?clearX+.19:-shuttle.halfX-.77;
   // Aim alongside the car at the runner's own station. A diagonal
   // shortcut to the window would cut back through the rear corner.
   const level=clamp(forward,-clearZ-.37,clearZ+.37);
   let side=streetX(this.s,x+level*sin+lane*cos);
   let goal=bus+along*cos-lane*sin;
   const bike=scooterAt(f,t);
   let crossing=false;
   if(returning){
    // The scooter can stop alongside the van. Stay on the driver's side
    // until clear of the nearer end, then cross just beyond the bumper.
    const end=bike.s<bus?-1:1;
    const corner=bus+(end*(clearZ+.32)-(this.x-x)*sin)/Math.max(.65,cos);
    goal=end<0?Math.min(bike.s+.64,corner):Math.max(bike.s-.64,corner);
    crossing=forward*end>clearZ+.06;
    if(crossing)side=bike.x;
   }
   const diff=goal-this.s;
   const across=side-this.x;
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
   if(crossing&&Math.hypot(diff,across)<.09)this.phase='home';
   if(returning&&bus-this.s>64&&bus-bike.s>64)this.phase='done';
  }
  // Keep the landing and the first steps outside the same footprint.
  // Resolve only the actor, never the player or the car's momentum.
  if(t>.65&&Math.abs(this.s-bus)<5){
   const z=(this.s-bus)*cos+(this.x-x)*sin;
   const lateral=(this.x-x)*cos-(this.s-bus)*sin;
   if(Math.abs(z)<clearZ&&Math.abs(lateral)<clearX){
    const shift=(lateral<0?-clearX:clearX)-lateral;
    // Allow a slightly narrower gap beside the kerb before moving the
    // runner all the way out to the end of the van.
    const newS=this.s-shift*sin,newX=streetX(newS,this.x+shift*cos);
    const room=Math.abs((newX-x)*cos-(newS-bus)*sin);
    if(Math.abs(shift)<clearZ-Math.abs(z)&&room>=shuttle.halfX+.27){
     this.x=newX;this.s=newS;
    }else{
     const push=(z<0?-clearZ:clearZ)-z;
     this.s+=push*cos;this.x=streetX(this.s,this.x+push*sin);
    }
   }
  }
  this.gap=bus-this.s;this.dx=this.x-x;
 }
 read(){
  const {phase,s,x,age,gap,dx,speed,mirror}=this;
  return {phase,s,x,age,gap,dx,speed,mirror,rider:this.rider};
 }
}
