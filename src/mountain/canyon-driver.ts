import {playerHalf,playerEdgeReach} from '../player-footprint';
import {cedarGrassExtra,cedarGrassContact} from './cedar-grass-shoulder';
import {createFlowMotion,stepEasyArcade,easySlideContact} from '../arcade/flow-driving';
import {createPowertrain} from '../powertrain';
import {civilianContact,trafficVehicleContactResponse,movingVehicleSeverity} from '../arcade-contact';
import {createWildRidgeIncidents,hitWildRidgeIncident,moveWildRidgeIncidents} from './wild-ridge-incidents';
import {bumpCedarRock,cedarRockOffset,cedarRockRetention,createCedarRockSlide,fordFootprintHit,stepCedarRock,usesFordFootprint} from './ford-boulder-contact';
import {advanceRanchRockfall,createRanchRockfallState,hitRanchRockfall,RANCH_ROCKFALL_RETENTION,type RanchRockfallTrack} from './wr-r13-ranch-rockfall';
import {h3Pile,h3LaneRock,isFordBoulder,mountainHairpin,curvatureAt,FINISH,halfForSide,worldYaw,leafBedAt,integration,map,obstacles,roadSurface,SHOULDER,sample,smooth} from './canyon-road';

export function createMountainDrive(){return {motion:createFlowMotion(),gear:createPowertrain(),incidents:createWildRidgeIncidents(),ranchRockfall:createRanchRockfallState(),cedarRock:createCedarRockSlide(),s:0,elapsed:0,hit:0,lastHit:'',rockfallHit:null as {z:number;at:number;speed:number}|null,impactUntil:0,railSide:0,railUntil:0};}
type MountainDrive=ReturnType<typeof createMountainDrive>;
/** Translate the shared rear-end impulse to Mountain's route-relative heading.
 * Two-wheel crashes and head-on encounters retain their distinct local response. */
export function mountVehicleImpact(
 m:MountainDrive['motion'],vehicle:{kind:'car'|'bus'|'bicycle'|'motorcycle';side:number;speed:number;oncoming:boolean;contactKind:'rear'|'side';playerIsTrailing:boolean},rival=false,
){
 const big=vehicle.kind==='bus',twoWheels=vehicle.kind==='bicycle'||vehicle.kind==='motorcycle';
 const relative=m.speed-(vehicle.oncoming?-vehicle.speed:vehicle.speed);
 const force=twoWheels||vehicle.oncoming?Math.min(.9,.27+Math.abs(relative)*.014+(big?.15:0)):
  movingVehicleSeverity(vehicle.contactKind,relative,m.sideSpeed);
 const mass=big?1.4:twoWheels?vehicle.kind==='bicycle'?.42:.56:1;
 const impulse=rival?trafficVehicleContactResponse(vehicle.contactKind,vehicle.playerIsTrailing,force):
  civilianContact(vehicle.contactKind,vehicle.playerIsTrailing,force,mass);
 m.speed*=vehicle.oncoming?(big?.67:.74):impulse.playerSpeedMultiplier;
 m.heading-=vehicle.side*Math.min(twoWheels?.058:.16,Math.atan2(impulse.playerSideSpeed,Math.max(8,m.speed)));
 easySlideContact(m,twoWheels?force*.45:force);
 return force;
}
export function advanceMountain(d:MountainDrive,dt:number,steer:number,gas:number,brake:number,ranchTrack?:RanchRockfallTrack){
 d.rockfallHit=null;moveWildRidgeIncidents(d.incidents,dt);
 const from=d.s,p=sample(from),m=d.motion;
 const speedBefore=m.speed,headingBefore=m.heading,lateralBefore=m.lateral,rotationBefore=m.rotation;
 const firstThree=integration!==null||p.z<map.previousFinishZ;
 const road=roadSurface(p.z,m.lateral);
 const leafLoad=(Number(leafBedAt(p.z,m.lateral-.89))+Number(leafBedAt(p.z,m.lateral+.89)))*.5;
 const recovering=d.railSide&&d.elapsed<d.railUntil;
 if(recovering&&Math.sign(steer)===d.railSide)steer=0;
 const bend=mountainHairpin(from);
 const half=halfForSide(p,m.lateral);
 const edgeBias=smooth((Math.abs(m.lateral)/half-.46)/.48);
 const inward=-Math.sign(m.lateral);
 const authority=smooth((steer*inward-.25)/.65)*smooth(m.speed/5)*(1-smooth((m.speed-32)/22));
 // In a missed tight turn, decisive input can still bring the nose back
 // across the road. This adds only steering authority, never speed or auto-steer.
 const correctionYaw=inward*authority*bend*edgeBias*(1-smooth((m.heading*inward-.09)/.27))*3.15;
 const grass=integration?Math.max(cedarGrassContact(p.z,m.lateral-.89,half),cedarGrassContact(p.z,m.lateral+.89,half)):0;
 const usualOutside=smooth((Math.abs(m.lateral)+.72-half-(firstThree?0:.85))/2.1);
 const outside=usualOutside*(1-.73*grass);
 stepEasyArcade(m,d.gear,steer,gas,brake,dt,p.curve,curvatureAt(from+m.speed*.22),p.grade,outside,Math.max(road.loose,leafLoad*.61,grass*.40),correctionYaw);
 m.speed=Math.max(0,m.speed-Math.max(road.drag,leafLoad*.88,grass*1.10)*dt*(.35+.65*smooth(m.speed/22)));
 // Crossfall pulls an uncorrected car down the road crown; wet surfaces amplify it.
 const bankPush=Math.sin(p.bank)*9.81*(.22+.45*road.loose);
 m.lateral+=bankPush*dt*.24*smooth(m.speed/13);
 // Distance follows the actual speed across the tick, including surface drag.
 // Project at the midpoint so braking on a grade never snaps to another mark.
 const meanSpeed=(speedBefore+m.speed)*.5;
 const mid=sample(from+meanSpeed*dt*.5);
 const advance=meanSpeed*Math.cos((headingBefore+m.heading)*.5)/
  (Math.hypot(1,mid.grade)*Math.max(.85,1-mid.curve*(lateralBefore+m.lateral)*.5));
 d.s=Math.min(FINISH,from+Math.max(0,advance*dt));d.elapsed+=dt;
 const next=sample(d.s);
 // Clamp the car's envelope, not its center. Rotation exposes front/rear
 // corners in tight turns, so the bumper can touch before the tires do.
 const edge=halfForSide(next,m.lateral)+next.shoulder+(integration?cedarGrassExtra(next.z,m.lateral):0)-playerEdgeReach(m.heading+m.rotation);
 function hit(label:string,retention:number,cooldown:number){
  if(d.elapsed<d.impactUntil)return;
  m.speed*=retention;easySlideContact(m,.62);d.hit++;d.lastHit=label;d.impactUntil=d.elapsed+cooldown;
 }
 let footprintTime:number|undefined;
 let cedarBefore:ReturnType<typeof cedarRockOffset>|undefined;
 let cedarAfter:ReturnType<typeof cedarRockOffset>|undefined;
 if(h3LaneRock&&d.cedarRock.age>=0&&d.cedarRock.travel<1){
  cedarBefore=cedarRockOffset(d.cedarRock);stepCedarRock(d.cedarRock,dt);
  cedarAfter=cedarRockOffset(d.cedarRock);
 }else if(h3LaneRock&&d.cedarRock.travel>0&&Math.abs(from-h3LaneRock.at)<14){
  cedarAfter=cedarBefore=cedarRockOffset(d.cedarRock);
 }
 const obstacle=obstacles.find(o=>{
  if(o.kind==='breakdown')return false;
  if(usesFordFootprint(o)){
   footprintTime=fordFootprintHit(o,from,lateralBefore,d.s,m.lateral,worldYaw((p.heading+headingBefore+rotationBefore+next.heading+m.heading+m.rotation)*.5),
    o===h3LaneRock?cedarBefore:undefined,o===h3LaneRock?cedarAfter:undefined);
   return footprintTime!==undefined;
  }
  return from-playerHalf.z<=o.at+o.span*.5&&d.s+playerHalf.z>=o.at-o.span*.5&&Math.abs(m.lateral-o.u)<o.width*.5+playerHalf.x;
 });
 // The five large clusters are solid; unlike scattered surface stones,
 // the player cannot use the impact cooldown to drive through a boulder.
 const solid=obstacle&&(obstacle===h3Pile||obstacle===h3LaneRock||isFordBoulder(obstacle));
 if(solid&&(footprintTime!==undefined||from<=obstacle.at-obstacle.span*.5-playerHalf.z+.01)){
  if(footprintTime===undefined)d.s=Math.min(d.s,obstacle.at-obstacle.span*.5-playerHalf.z);
  else {
   const safe=Math.max(0,footprintTime-.015);
   d.s=from+(d.s-from)*safe;
   if(footprintTime>0)m.lateral=lateralBefore+(m.lateral-lateralBefore)*safe;
  }
  // Respect the chosen bypass. When no intent is apparent, escape toward
  // the near face's side (the wider channel is the center-hit fallback).
  const clearSide=Math.abs(steer)>.20?Math.sign(steer):Math.sign(lateralBefore-obstacle.u)||-Math.sign(obstacle.u);
  if(obstacle===h3LaneRock){
   // The slab gives way toward its shoulder; guide the chassis toward the
   // open (right) channel instead of trapping it against the left rail.
   m.heading+=dt*1.25;
   m.lateral+=4.4*dt;
  }else{
   // Fixed riverbed stones and the anchored pile still block passage.
   m.speed=Math.min(m.speed,11);
   m.heading+=clearSide*dt*1.8;
   m.lateral+=clearSide*(1.8+Math.min(2.2,m.speed*.22))*dt;
  }
 }
 if(obstacle){
  const names={breakdown:'故障車',slide:'坍方碎石',works:'施工封路',boulder:'河床巨石'};
  if(obstacle===h3LaneRock){
   const overlap=1-Math.min(1,Math.abs(lateralBefore-obstacle.u)/(playerHalf.x+obstacle.width*.5));
   if(bumpCedarRock(d.cedarRock,speedBefore,overlap)){
    d.rockfallHit={z:h3Pile!.z,at:d.s,speed:speedBefore};
    m.lateral+=.28+.25*overlap;
    hit(names[obstacle.kind as keyof typeof names]??'路障',cedarRockRetention(overlap),.62);
   }
  }else{
   if(obstacle.kind==='slide'&&d.elapsed>=d.impactUntil)d.rockfallHit={z:obstacle.z,at:d.s,speed:speedBefore};
   hit(names[obstacle.kind as keyof typeof names]??'路障',.48,.95);
   if(!solid)m.heading-=Math.sign(obstacle.u)*.018;
  }
 }
 if(!obstacle&&d.elapsed>=d.impactUntil){
  const yaw=worldYaw((p.heading+headingBefore+rotationBefore+next.heading+m.heading+m.rotation)*.5);
  const incident=hitWildRidgeIncident(d.incidents,from,lateralBefore,d.s,m.lateral,yaw,speedBefore,d.elapsed);
  if(incident){
   hit('故障車',.48,.95);
   m.heading-=Math.sign(incident.lateral)*.018;
  }
 }
 if(ranchTrack){
  const rock=d.ranchRockfall,previousAge=rock.age;
  advanceRanchRockfall(rock,from,d.s,dt);
  if(d.elapsed>=d.impactUntil&&hitRanchRockfall(ranchTrack,rock,previousAge,from,lateralBefore,d.s,m.lateral,
   worldYaw((p.heading+headingBefore+rotationBefore+next.heading+m.heading+m.rotation)*.5))){
   rock.contact=true;
   hit('\u649e\u5230\u6efe\u77f3',RANCH_ROCKFALL_RETENTION,.70);
   m.heading-=.032;
  }
 }
 if(Math.abs(m.lateral)>edge){
  const side=Math.sign(m.lateral);
  if(d.railSide!==side){
   hit(p.z>=map.detour[0]&&p.z<=map.detour[1]?'擦撞河床邊界':'擦撞護欄',firstThree?.65:.57,.56);
   d.railSide=side;d.railUntil=d.elapsed+.62;
   m.lateral=side*(edge-.20);
   // At the switchback do not swing the car through a new yaw in one frame.
   // Preserve the driver’s heading correction and let inward input move it off the rail.
   m.heading=bend>.12?side*Math.min(0,side*m.heading):-side*.28;
   m.rotation*=.22;
   if(Math.sign(m.steering)===side)m.steering=0;
  }else{
   m.lateral=side*(edge-.03);
   m.heading=side*Math.min(0,side*m.heading);
  }
  m.sideSpeed=m.speed*Math.sin(m.heading);
 }
 if(d.railSide&&d.elapsed>=d.railUntil&&d.railSide*m.lateral<halfForSide(next,d.railSide)-.6)d.railSide=0;
 return d.s-from;
}
