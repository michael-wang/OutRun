import {sweptVehicleContact} from '../traffic-impact';
import {bumperSlide} from '../civilian-driving';
import {civilianContact,trafficVehicleContactResponse} from '../arcade-contact';
import {mountVehicleImpact} from '../mountain/vehicle-impact';
import {playerHalf,playerEdgeReach} from '../player-footprint';
import {point,sample} from './route';
import {constrain,driverYaw,roadLimit,type Driver,type Fleet} from './traffic';
import type {Drive} from './drive';

export type Strike={id:number;force:number;side:number;light:boolean;heavy:boolean;rear:boolean;rival:boolean};
const relative=(s:number,x:number,at:number,lane:number)=>point(s,x).sub(point(at,lane));

// Use world-space oriented boxes even on the tight tea turns. Station is only
// the broad phase: it keeps different decks of a switchback independent.
function contact(d:Drive,s:number,x:number,a:Driver){
 const before=relative(s,x,a.from,a.fromX),after=relative(d.s,d.m.lateral,a.s,a.x);
 return sweptVehicleContact(before.x,before.z,after.x,after.z,
  playerHalf.x,playerHalf.z,-sample(d.s).h-d.m.heading-d.m.rotation,
  a.halfX,a.halfZ,-sample(a.s).h-driverYaw(a));
}
export function resolveTraffic(d:Drive,oldS:number,oldX:number,f:Fleet,dt:number,gas:number){
 let hit:Strike|undefined;
 const {m}=d;
 for(const a of f.cars){
  if(a.crash)continue;
  if(Math.min(Math.abs(a.s-d.s),Math.abs(a.from-oldS))>12){a.locked=false;continue;}
  let face=contact(d,oldS,oldX,a);
  if(!face||face.time===0&&face.remainingInset<=0){
   // A solver-sized gap on the next physics tick is still the same rub.
   if(Math.abs(a.s-d.s)>a.halfZ+playerHalf.z+2||Math.abs(a.x-m.lateral)>a.halfX+playerHalf.x+1.6)a.locked=false;
   continue;
  }
  const rear=face.kind==='rear',trailing=a.from>=oldS,light=a.kind==='bicycle'||a.kind==='motorcycle';
  const side=Math.sign(a.fromX-oldX)||-Math.sign(oldX)||a.dir;
  if(!a.locked&&d.elapsed-a.hitAt>.85){
   const speed=a.speed,closing=Math.abs(m.speed-a.dir*speed);
   const force=mountVehicleImpact(m,{kind:a.kind,side,speed,oncoming:a.dir<0,contactKind:face.kind,playerIsTrailing:trailing},a.rival);
   const kick=a.rival?trafficVehicleContactResponse(face.kind,trailing,force):civilianContact(face.kind,trailing,force,a.kind==='bus'?1.4:1);
   a.hitAt=d.elapsed;a.locked=true;
   d.hits++;hit={id:a.id,force,side,light,heavy:a.kind==='bus',rear,rival:a.rival};
   if(light){
    // A fallen bike is no longer an invisible moving blocker.
    a.crash={time:d.elapsed,push:side,closing,speed};a.speed=a.vx=0;continue;
   }
   a.speed*=a.dir<0?.78:kick.targetSpeedMultiplier;
   a.vx=side*kick.targetSideSpeed;
   m.sideSpeed=m.speed*Math.sin(m.heading);
   // Both headings change on impact. Separate the turned chassis now,
   // preserving the original contact for the one-shot response above.
   face=contact(d,oldS,oldX,a)??face;
  }
  // Keep resolving in contact, even while the impulse is latched. Project
  // the actual SAT face onto the new road basis (+X right, -Z forward).
  // Give any leftover correction to the other car if we meet a rail.
  const {normalX:nx,normalZ:nz}=face;
  const p=sample(d.s),q=sample(a.s);
  const push=Math.max(.025,face.remainingInset+.045);
  const across=nx*Math.cos(p.h)+nz*Math.sin(p.h);
  const along=nx*Math.sin(p.h)-nz*Math.cos(p.h);
  const offset=Math.max(oldS-d.s,Math.min(0,push*along/Math.max(.8,1-p.k*m.lateral)));
  d.s+=offset;
  // A locked bumper is a constraint, not another collision. Bleed off
  // non-travelling wheel speed, keeping a crawl for steering out of the lock.
  if(rear&&offset<0&&d.elapsed-a.hitAt>.12){
   const travelled=(d.s-oldS)/dt;
   m.speed=Math.min(m.speed,Math.max(1.1,travelled+.4));
   m.sideSpeed=m.speed*Math.sin(m.heading);
  }
  const before=m.lateral;
  const slide=rear?bumperSlide(m.steering,gas,m.speed,dt):0;
  m.lateral=roadLimit(d.s,before+push*across*.6+slide,playerEdgeReach(m.heading+m.rotation));
  const left=Math.max(0,push-offset*along*(1-p.k*before)-(m.lateral-before)*across);
  a.x-=left*(nx*Math.cos(q.h)+nz*Math.sin(q.h));
  a.s-=left*(nx*Math.sin(q.h)-nz*Math.cos(q.h))/Math.max(.8,1-q.k*a.x);
  constrain(a);
 }
 return hit;
}
