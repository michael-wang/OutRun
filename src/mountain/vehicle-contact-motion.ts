import {trafficVehicleContactResponse} from '../arcade-contact';

export type MovingContact={side:number;contactKind:'rear'|'side';playerIsTrailing:boolean;oncoming:boolean};

/** Apply the same paired strengths to both moving racers/civilians.
 * World-to-route conversion belongs to each stage adapter. */
export function targetContact(hit:MovingContact,force:number){
 const response=trafficVehicleContactResponse(hit.contactKind,hit.playerIsTrailing,force);
 return {speedMultiplier:hit.oncoming?1-(.13+.23*force):response.targetSpeedMultiplier,
  sideVelocity:hit.side*response.targetSideSpeed};
}

type Kick={at:number;lostSpeed:number;sideVelocity:number;lag:number;across:number};
const foreDecay=.65,sideRecover=.6;
/** An analytic offset from authored cruise progress. Lost metres stay lost
 * (no teleport on recovery); lateral deviation springs back to its lane. */
export class RouteTrafficContact {
 private hits=new Map<number,Kick>();
 clear(){this.hits.clear();}
 offset(id:number,time:number){
  const kick=this.hits.get(id);
  if(!kick||time<kick.at)return {lag:0,across:0,lostSpeed:0};
  const age=time-kick.at,settle=Math.exp(-age/sideRecover),lostSpeed=kick.lostSpeed*Math.exp(-age/foreDecay);
  return {lag:kick.lag+(kick.lostSpeed-lostSpeed)*foreDecay,across:(kick.across+(kick.sideVelocity+kick.across/sideRecover)*age)*settle,lostSpeed};
 }
 kick(id:number,time:number,cruise:number,hit:MovingContact,force:number){
  const pose=this.offset(id,time),target=targetContact(hit,force);
  this.hits.set(id,{at:time,lag:pose.lag,across:pose.across,
   lostSpeed:cruise-(cruise-pose.lostSpeed)*target.speedMultiplier,sideVelocity:target.sideVelocity});
 }
}
