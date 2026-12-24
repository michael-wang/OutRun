import {createArrival,stepArrival} from '../arcade/arrival';
import {advancePowertrain} from '../powertrain';
import {playerHalf} from '../player-footprint';
import {touring} from '../touring';
import {finish,ridgeEnd} from './route';
import {sweptVehicleContact} from '../traffic-impact';
import {driverYaw} from './traffic';
import type {Race} from './race-session';

// The finish locks time and order. Keep the final shot on the straight,
// leaving clearance for a slower leader as well as a car on our bumper.
export function ridgeArrival({drive,fleet}:Race){
 let entry=drive.m.speed;
 const {m}=drive;
 for(const a of fleet.cars){
  if(a.crash||Math.abs(a.s-finish)>58)continue;
  // The timing line and the entire roll-out share one tangent. Advance
  // our front in that frame to find the first possible bumper contact.
  const dx=m.lateral-a.x,dz=finish-a.s;
  const face=sweptVehicleContact(dx,dz,dx,dz+50,playerHalf.x,playerHalf.z,
   m.heading+m.rotation,a.halfX,a.halfZ,driverYaw(a));
  if(!face)continue;
  if(!face.time){
   // Crossing is interpolated to the centimetre; the other car may
   // already have moved to the end of this simulation step.
   const inset=face.remainingInset+50*face.normalZ;
   if(inset>0){a.s-=face.normalZ*(inset+.03);a.x-=face.normalX*(inset+.03);}
  }
  if(a.s<finish)continue;
  // Limit initial closing speed instead of cutting the shot to zero
  // when two racers finish bumper to bumper. With uniform braking
  // the most we can close is L * (1-leadSpeed/entrySpeed)^2.
  const room=Math.max(0,face.time*50-.12);
  entry=Math.min(entry,a.speed/(1-Math.sqrt(room/50)));
 }
 return createArrival(entry,ridgeEnd-finish);
}

export function rollToStop({drive,fleet}:Race,arrival:ReturnType<typeof createArrival>,dt:number){
 const before=drive.s,age=arrival.age;
 const end=stepArrival(arrival,dt);
 drive.s=finish+end.offset;drive.m.speed=end.speed;
 advancePowertrain(drive.gear,end.speed,false,dt,touring);
 // Hold the passing lines through the salute. The trailing pack brakes
 // with the player and never gets another chance to change the result.
 for(const a of fleet.cars){
  if(a.crash)continue;
  const travel=a.speed*(arrival.age-age);
  const behind=a.s<before;
  const delta=behind?Math.min(travel,drive.s-before):travel;
  a.s+=a.dir*delta;
  if(behind&&delta<travel){a.speed=end.speed;a.braking=true;}
 }
 return end.stopped;
}
