import * as T from 'three';
import {startCheckpointRace,type Clock,type Gate} from './arcade/race-rules.mjs';
import type {createTrack} from './track';
import {checkpointMarkers} from './arcade/checkpoint-markers';
import './coast-arcade.css';

// Absolute track stations. The timing allowance includes the grid launch;
// the common City rules carry at most six seconds and award at most four.
export const COAST_GATES:readonly Gate[]=[
 {at:2820,seconds:65},{at:3670,seconds:25},{at:5000,seconds:38},
 {at:7000,seconds:50},{at:8950,seconds:48},{at:10150,seconds:32},
];
export type CoastClockSave={next:number;deadline:number;won:string[]};
export function coastClock(entry:number,start:number,elapsed=0,saved?:CoastClockSave):Clock{
 const clock=startCheckpointRace(COAST_GATES,Math.max(start,Math.min(entry,COAST_GATES.at(-1)!.at-.01)),start);
 clock.deadline+=elapsed;
 if(saved&&saved.next===clock.next&&Number.isFinite(saved.deadline)&&saved.deadline>=elapsed&&
  saved.deadline-elapsed<=COAST_GATES[clock.next].seconds+10.1&&Array.isArray(saved.won)&&saved.won.length<=2&&
  saved.won.every(id=>typeof id==='string')&&new Set(saved.won).size===saved.won.length){
  clock.deadline=saved.deadline;clock.won=new Set(saved.won);clock.awards=saved.won.length*2;
 }
 return clock;
}

export function coastalGateMarkers(scene:T.Scene,sample:ReturnType<typeof createTrack>['sample'],halfAt:(d:number)=>number){
 return checkpointMarkers(scene,COAST_GATES.slice(0,-1).map(gate=>gate.at),{frame(at,side){
  const p=sample(at);
  return {position:p.position.clone().addScaledVector(p.right,side*(halfAt(at)+3.65)),heading:Math.atan2(-p.tangent.x,-p.tangent.z)};
 }});
}
