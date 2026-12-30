import {drop,dropX,parkEnd,pickupX} from './practice-road';
import {stop} from './town-road';
import type {Drive} from './drive';

// One driver, then two individual seats and two three-seat benches.
// Load the back row first. Coordinates are (x,z) in the sprung cabin.
export const seats=[
 [-.55,-1.86],[0,-1.86],[.55,-1.86],
 [-.55,-1],[0,-1],[.55,-1],
 [-.44,-.12],[.44,-.12],
] as const;
export const team=seats.length,interval=.38,walk=1.35;
// Allow one more interval to close up after the last player gets in.
export const duration=team*interval+walk;
export type RunPhase='pickup'|'boarding'|'aboard'|'unloading'|'arrived'|'missed-school'|'missed-park';

export function practiceTrip(){
 let phase:RunPhase='pickup',seconds=0;
 function reset(atPark=false){
  phase=atPark?'aboard':'pickup';
  seconds=0;
 }
 const dwelling=()=>phase==='boarding'||phase==='unloading';
 function step(d:Drive,dt:number,street?:{t:number;x:number}){
  if(dwelling()){
   seconds+=dt;
   if(phase==='boarding'&&seconds>=duration)phase='aboard';
   if(phase==='unloading'&&seconds>=duration+1.8)phase='arrived';
   return;
  }
  const still=d.m.speed===0;
  if(phase==='pickup'){
   if(d.s>stop+14)phase='missed-school';
   else if(still&&d.s>=stop-14&&Math.abs(d.m.lateral-pickupX)<=2.2)phase='boarding';
  }else if(phase==='aboard'&&street){
   if(street.t>parkEnd)phase='missed-park';
   else if(still&&street.t>=drop-16&&Math.abs(street.x-dropX)<=2.36){
    phase='unloading';seconds=0;
   }
  }
 }
 const walkingTime=()=>phase==='unloading'?seconds-interval:seconds;
 function riders(){
  const moved=Math.min(team,Math.max(0,Math.floor((walkingTime()-walk)/interval)+1));
  if(phase==='boarding')return moved;
  if(phase==='unloading')return team-moved;
  return phase==='aboard'||phase==='missed-park'?team:0;
 }
 return {reset,step,dwelling,walkingTime,
  get pickedUp(){return phase!=='pickup'&&phase!=='boarding'&&phase!=='missed-school';},
  get finished(){return phase==='arrived'||phase==='missed-school'||phase==='missed-park';},
  read:()=>({phase,seconds,riders:riders()}),
 };
}
