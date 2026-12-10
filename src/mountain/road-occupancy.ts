import {trafficFollowingTarget} from '../traffic-flow';
import {map,obstacles,sample} from './canyon-road';
import type {WildRidgeIncident} from './wild-ridge-incidents';

export type RoadOccupant={id:string;station:number;x:number;speed:number;width:number;length:number;surface:'race'|'upper';publicRoad?:boolean};
export type PassingState={x:number;target:number|null;leader:string|null};
export function newPassingState():PassingState{return {x:0,target:null,leader:null};}
const fork=map.bypass[0][0],join=map.bypass.at(-1)![0];
export function trafficSurface(station:number,publicRoad:boolean):RoadOccupant['surface']{
 const z=sample(station).z;return publicRoad&&z>fork&&z<join?'upper':'race';
}
export function incidentOccupancy(incidents:readonly WildRidgeIncident[]):RoadOccupant[]{
 return incidents.map(w=>{const c=Math.abs(Math.cos(w.yaw)),s=Math.abs(Math.sin(w.yaw));
  return {id:'wreck:'+w.id,station:w.station,x:w.lateral,speed:0,width:c*w.width+s*w.length,length:c*w.length+s*w.width,surface:'race'};});
}
const slot=(v:RoadOccupant)=>({id:0,distance:v.station,lateral:v.x,speed:v.speed,length:v.length});
// A two-way public shelf has no additional same-direction lane. It follows instead
// of using the oncoming lane. Race-road actors use the local asymmetric pavement.
export function chooseMountainLine(me:RoadOccupant,preferred:number,cruise:number,dt:number,state:PassingState,world:readonly RoadOccupant[],racing=false,allowPass=true){
 const road=sample(me.station),edge=me.width*.5+.32;
 const others=world.filter(o=>o.id!==me.id&&(o.surface===me.surface||(o.publicRoad&&me.publicRoad))&&Math.abs(o.station-me.station)<190);
 const covers=(x:number,o:RoadOccupant)=>(Math.abs(x-o.x)<(me.width+o.width)*.5+.42);
 const bumper=(o:RoadOccupant)=>o.station-me.station-(o.length+me.length)*.5;
 const sight=Math.max(22,Math.min(155,me.speed*1.25+Math.max(0,me.speed-8)**2/38));
 const lead=others.filter(o=>o.station>=me.station&&bumper(o)<sight&&covers(preferred,o)&&o.speed<cruise-1)
   .sort((a,b)=>a.station-b.station)[0];
 const closedSide=(x:number,to:number)=>me.surface==='race'&&obstacles.some(o=>o.kind!=='breakdown'&&o.kind!=='raceMarker'&&o.at+o.span*.5>me.station-me.length&&o.at-o.span*.5<to&&Math.abs(o.u-x)<(o.width+me.width)*.5+.4);
 const stored=others.find(o=>o.id===state.leader);
 if(state.target!==null&&(!stored||closedSide(state.target,stored.station+stored.length+8)||stored.station+(me.length+stored.length)*.5+8<me.station||state.target< -road.leftHalf+edge||state.target>road.rightHalf-edge)){
  state.target=null;state.leader=null;
 }
 const laneClear=(candidate:number,lead:RoadOccupant)=>{
  if(closedSide(candidate,lead.station+lead.length+8))return false;
  // Check the whole maneuver, including a faster trailing vehicle and any
  // oncoming actor that would occupy the proposed gap before we clear the lead.
  const maneuver=Math.min(4.2,Math.max(1.45,(lead.station-me.station+lead.length+me.length)/Math.max(8,cruise-lead.speed)));
  return !others.some(o=>{
   if(!covers(candidate,o))return false;
   const d=o.station-me.station,end=d+(o.speed-Math.max(me.speed,cruise*.87))*maneuver;
   const clear=(o.length+me.length)*.5+3.2;
   return Math.min(d,end)<clear+4&&Math.max(d,end)>-clear;
  });
 };
 if(lead&&!state.leader&&allowPass&&me.surface!=='upper'){
  const inside=preferred>0?-1:1,step=3.5;
  for(const dir of [inside,-inside]){
   const proposed=preferred+dir*step;
   const candidate=Math.max(-road.leftHalf+edge,Math.min(road.rightHalf-edge,proposed));
   if(Math.abs(candidate-preferred)<2.35||covers(candidate,lead)||!laneClear(candidate,lead))continue;
   state.leader=lead.id;state.target=candidate;break;
  }
 }
 let desired=state.target??preferred;
 // Do not cut back onto a flanker's body after the leader disappears.
 if(state.target===null&&Math.abs(me.x-preferred)>.3&&others.some(o=>Math.abs(o.station-me.station)<(o.length+me.length)*.5+3&&covers(preferred,o)))desired=me.x;
 const rate=racing?5.1:3.5;
 const x=me.x+Math.max(-rate*dt,Math.min(rate*dt,desired-me.x));
 let target=cruise,limit=Infinity;
 for(const o of others){
  if(o.station<=me.station||!covers(x,o)||bumper(o)>sight)continue;
  // When overtaking, an open escape does not require lifting while the
  // lateral clearance can be achieved well before the bumpers meet.
  if(state.target!==null&&!covers(state.target,o)&&bumper(o)>3+Math.max(0,me.speed-o.speed)*Math.max(0,((me.width+o.width)*.5+.5-Math.abs(me.x-o.x))/rate))continue;
  target=Math.min(target,trafficFollowingTarget(slot(me),slot(o),cruise));
  limit=Math.min(limit,Math.max(0,bumper(o)-1.7+Math.max(0,o.speed)*dt));
 }
 state.x=x-preferred;
 return {x,speed:target,limit};
}
