import {atDrop,drop,dropX,parkEnd,pickupHalf,pickupSpan,pickupX} from './practice-road';
import {stop} from './town-road';
import type {Drive} from './drive';
import {shuttle} from '../player-footprint';

// One driver, then two individual seats and two three-seat benches.
// Load the back row first. Coordinates are (x,z) in the sprung cabin.
export const seats=[
 [-.55,-1.86],[0,-1.86],[.55,-1.86],
 [-.55,-1],[0,-1],[.55,-1],
 [-.44,-.235],[.44,-.235],
] as const;
export const team=seats.length,interval=.61;
// Distance from the centreline at the walking/seated animation handoff.
export const handoffX=.22;
export const schoolRow=(i:number)=>(i-3.5)*.83;
export const lineZ=(i:number)=>(3.5-i)*.92;
export const schoolX=12.76,lineX=10.1;
export const fileGap=.342;
const last=(team-1)*interval;
// Times are on the driving clock. The extreme ends of either yellow bay
// need extra running room, but the same cadence through the sliding door.
export function schedule(s=stop,x=pickupX,t=drop,parkX=dropX){
 const path=Math.hypot(schoolX-x-1.72,schoolRow(0)+s-stop+shuttle.doorZ);
 const first=1.64+path/3.15;
 const board=first+last+.99,stepOff=.97,lastStep=last+stepOff;
 const line=lastStep+.52+Math.hypot(10.1-parkX-1.8,lineZ(0))/2.94;
 const salute=line+.65,leave=salute+2.33;
 const gate=leave+.61+Math.hypot(3.44,Math.abs(drop-t)+3.22)/4.46;
 const field=gate+2.23;
 const practice=field+6.48;
 return {first,board,stepOff,lastStep,line,salute,leave,gate,field,practice,end:practice+5.25};
}
export const duration=schedule().board;
export type RunPhase='pickup'|'boarding'|'aboard'|'unloading'|'arrived'|'missed-school'|'missed-park';

export function practiceTrip(){
 let cues=schedule();
 let phase:RunPhase='pickup',seconds=0;
 function reset(atPark=false){
  cues=schedule();
  phase=atPark?'aboard':'pickup';
  seconds=0;
 }
 const dwelling=()=>phase==='boarding'||phase==='unloading';
 function step(d:Drive,dt:number,street?:{t:number;x:number}){
  if(dwelling()){
   seconds+=dt;
   if(phase==='boarding'&&seconds>=cues.board)phase='aboard';
   if(phase==='unloading'&&seconds>=cues.end)phase='arrived';
   return;
  }
  const still=d.m.speed===0;
  if(phase==='pickup'){
   if(d.s>stop+pickupSpan)phase='missed-school';
   else if(still&&d.s>=stop-pickupSpan&&Math.abs(d.m.lateral-pickupX)<=pickupHalf){
    cues=schedule(d.s,d.m.lateral);phase='boarding';
   }
  }else if(phase==='aboard'&&street){
   if(street.t>parkEnd)phase='missed-park';
   else if(still&&atDrop(street.t,street.x)){
    cues=schedule(stop,pickupX,street.t,street.x);
    phase='unloading';seconds=0;
   }
  }
 }
 const walkingTime=()=>phase==='unloading'?seconds-cues.stepOff:seconds-cues.first;
 function riders(){
  const moved=Math.min(team,Math.max(0,Math.floor(walkingTime()/interval)+1));
  if(phase==='boarding')return moved;
  if(phase==='unloading')return team-moved;
  return phase==='aboard'||phase==='missed-park'?team:0;
 }
 function beat(){
  if(phase!=='unloading')return phase;
  return seconds<cues.line?'alight':seconds<cues.salute?'line':seconds<cues.leave?'salute':
   seconds<cues.field?'enter':seconds<cues.practice?'warmup':'catch';
 }
 return {reset,step,dwelling,walkingTime,get cues(){return cues;},
  get filming(){return dwelling()||phase==='arrived';},
  get pickedUp(){return phase!=='pickup'&&phase!=='boarding'&&phase!=='missed-school';},
  get finished(){return phase==='arrived'||phase==='missed-school'||phase==='missed-park';},
  read:()=>({phase,seconds,riders:riders(),beat:beat()}),
 };
}
