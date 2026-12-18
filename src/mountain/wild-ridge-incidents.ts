import {playerHalf} from '../player-footprint';
import {incidentContactImpulse} from '../arcade-contact';
import {fleetModels} from '../arcade/civilian-fleet';
import {sweptVehicleContact} from '../traffic-impact';
import {point,sample,worldYaw} from './canyon-road';
import {wildRidgeStationedRoster} from './wild-ridge-stationed-fleet';

export function createWildRidgeIncidents(){
 return wildRidgeStationedRoster().flatMap(entry=>entry.id===null?[]:[{
  id:entry.id,anchor:entry.at,station:entry.at,lateral:entry.u,width:entry.width,
  length:fleetModels[entry.slot].length,yaw:0,forward:0,side:0,spin:0,lastHit:-Infinity,
 }]);
}
export type WildRidgeIncident=ReturnType<typeof createWildRidgeIncidents>[number];
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function moveWildRidgeIncidents(incidents:readonly WildRidgeIncident[],dt:number){
 for(const w of incidents){
  if(w.forward===0&&w.side===0&&w.spin===0)continue;
  const foreDecay=Math.exp(-3.2*dt),sideDecay=Math.exp(-4*dt);
  w.station=Math.min(w.anchor+12,w.station+w.forward*(1-foreDecay)/3.2);
  const road=sample(w.station),half=(w.width*Math.abs(Math.cos(w.yaw))+w.length*Math.abs(Math.sin(w.yaw)))*.5+.1;
  w.lateral=clamp(w.lateral+w.side*(1-sideDecay)/4,-road.leftHalf+half,road.rightHalf-half);
  w.yaw=clamp(w.yaw+w.spin*(1-sideDecay)/4,-.62,.62);
  w.forward*=foreDecay;w.side*=sideDecay;w.spin*=sideDecay;
  if(Math.max(Math.abs(w.forward),Math.abs(w.side),Math.abs(w.spin))<.012)w.forward=w.side=w.spin=0;
 }
}
export function hitWildRidgeIncident(
 incidents:readonly WildRidgeIncident[],fromS:number,fromX:number,toS:number,toX:number,heading:number,speed:number,elapsed:number,
){
 let earliest=Infinity,best:WildRidgeIncident|undefined;
 for(const w of incidents){
  if(elapsed-w.lastHit<.95||toS<w.station-9||fromS>w.station+9)continue;
  const a=point(fromS,fromX),b=point(toS,toX),target=point(w.station,w.lateral);
  const hit=sweptVehicleContact(a[0]-target[0],a[2]-target[2],b[0]-target[0],b[2]-target[2],
   playerHalf.x,playerHalf.z,heading,w.width*.5,w.length*.5,worldYaw(sample(w.station).heading+w.yaw));
  if(hit&&hit.time<earliest){earliest=hit.time;best=w;}
 }
 if(!best)return;
 const side=Math.sign(best.lateral-(fromX+(toX-fromX)*earliest))||Math.sign(best.lateral)||1;
 const impulse=incidentContactImpulse(speed,side);
 best.forward=Math.max(best.forward,impulse.forward);best.side+=impulse.side;best.spin+=impulse.spin;best.lastHit=elapsed;
 return best;
}
