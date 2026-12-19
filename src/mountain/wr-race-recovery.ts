import type {TrafficWreck} from './wild-ridge-traffic';
import {touring} from '../touring';
import type {Clock} from '../arcade/race-rules.mjs';
import {createMountainDrive} from './canyon-driver';
import {FINISH,gates} from './canyon-road';
type Drive=ReturnType<typeof createMountainDrive>;
type DriveSave=Omit<Drive,'rockfallHit'|'incidents'>&{incidents:(Omit<Drive['incidents'][number],'lastHit'>&{lastHit:number|null})[]};
type ClockSave=Pick<Clock,'next'|'deadline'|'awards'|'events'|'rank'>&{won:(string|number)[]};
type StageSave={v:1;drive:DriveSave;clock:ClockSave;rival:unknown;trafficSeed:number;wrecks?:TrafficWreck[]};
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const between=(v:unknown,lo:number,hi:number)=>finite(v)&&v>=lo&&v<=hi;
const scalarShape=(sample:object,value:unknown)=>
 Boolean(value&&typeof value==='object'&&Object.entries(sample).every(([k,v])=>{
  const n=(value as Record<string,unknown>)[k];
  return typeof v==='number'?finite(n):typeof v===typeof n;
 }));
export function saveWildRidgeSession(drive:Drive,clock:Clock,rival:unknown,trafficSeed:number,wrecks?:TrafficWreck[]):StageSave{
 const {rockfallHit,...d}=drive;
 return {v:1,drive:{...d,incidents:d.incidents.map(w=>({...w,lastHit:finite(w.lastHit)?w.lastHit:null}))},
  clock:{next:clock.next,deadline:clock.deadline,awards:clock.awards,events:clock.events,rank:clock.rank,won:[...clock.won]},rival,trafficSeed,wrecks};
}
export function restoreWildRidgeSession(value:unknown,elapsed:number){
 if(!value||typeof value!=='object')return;
 const s=value as StageSave;
 const d=s.drive,c=s.clock;
 const base=createMountainDrive();
 if(s.v!==1||!d||!c||!between(elapsed,.01,touring?Number.MAX_SAFE_INTEGER:3600)||Math.abs(d.elapsed-elapsed)>.001||!finite(d.elapsed)||
  !between(d.s,0,FINISH-1e-6)||!between(d.hit,0,10_000)||!Number.isInteger(d.hit)||
  !between(d.railSide,-1,1)||!between(d.railUntil,0,touring?elapsed+10:4000)||!between(d.impactUntil,0,touring?elapsed+10:4000)||
  typeof d.lastHit!=='string'||d.lastHit.length>80||
  !scalarShape(base.motion,d.motion)||!between(d.motion.speed,0,110)||!between(d.motion.lateral,-55,55)||
  !scalarShape(base.gear,d.gear)||!between(d.gear.gear,1,6)||
  !d.ranchRockfall||typeof d.ranchRockfall.contact!=='boolean'||
  !(d.ranchRockfall.age===null||between(d.ranchRockfall.age,0,5))||
  !d.cedarRock||!between(d.cedarRock.age,-1,2)||!between(d.cedarRock.travel,0,1)||!between(d.cedarRock.strength,0,1)||
  !scalarShape(base.cedarRock.offset,d.cedarRock.offset)||
  !Array.isArray(d.incidents)||d.incidents.length!==base.incidents.length||
  !d.incidents.every((w,i)=>w&&w.id===base.incidents[i].id&&(w.lastHit===null||finite(w.lastHit))&&scalarShape(base.incidents[i],{...w,lastHit:0}))||
  s.wrecks!==undefined&&(!Array.isArray(s.wrecks)||s.wrecks.length>40||s.wrecks.some(w=>!w||typeof w.highway!=='boolean'||
   !Number.isInteger(w.id)||!between(w.id,0,250)||!between(w.time,0,elapsed)||!between(w.born,0,w.time)||
   (w.lastPlayerContact!==undefined&&!between(w.lastPlayerContact,0,elapsed))||!between(w.at,-500,20000)||!between(w.x,-30,30)))||
  !between(s.trafficSeed,0,0xffffffff)||!Number.isInteger(s.trafficSeed)||
  !Number.isInteger(c.next)||c.next<0||c.next>=gates.length||d.s>=gates[c.next].at||
  (c.next>0&&d.s<gates[c.next-1].at-1e-6)||
  !between(c.deadline,touring?0:elapsed,4000)||!Number.isInteger(c.awards)||!between(c.awards,0,4)||c.rank!==0||
  !Array.isArray(c.won)||c.won.length!==c.awards/2||new Set(c.won).size!==c.won.length||!c.won.every(id=>typeof id==='string')||
  !Array.isArray(c.events)||c.events.length!==c.next||
  !c.events.every((e,i)=>e&&e.kind==='gate'&&e.gate===i+1&&e.at===gates[i].at&&
   between(e.time,c.events[i-1]?.time??0,elapsed)&&between(e.rank,1,20)&&(e.bonus===0||e.bonus===2||e.bonus===4))||
  c.events.reduce((total,e)=>total+e.bonus,0)!==c.awards)return;
 const drive:Drive={...base,...d,rockfallHit:null,incidents:d.incidents.map(w=>({...w,lastHit:w.lastHit??-Infinity}))};
 const clock:Clock={...c,gates,outcome:'racing',won:new Set(c.won)};
 return {drive,clock,rival:s.rival,trafficSeed:s.trafficSeed,wrecks:s.wrecks??[]};
}
