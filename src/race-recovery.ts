import {touring} from './touring';
import {KENTING_INSTALLATION} from './kenting-installation';
import type {DrivingState} from './handling';
import type {RivalRace} from './rival-race';
import type {Traffic} from './traffic';
import type {RoadCones} from './road-cones';
import type {FinishStats} from './finish-stats';

/** Keep the existing Coast checkpoint key readable. There is one active race per
 * browser origin; writing a checkpoint replaces the previous stage's session. */
const baseKey='outrun-coast-race-checkpoint-easy-v1';
export const RACE_CHECKPOINT_KEY=KENTING_INSTALLATION.relocated
 ? baseKey+'-kenting-r1-'+KENTING_INSTALLATION.delta : baseKey;
export const CHECKPOINT_MAX_AGE_MS=24*60*60*1000;

export interface RaceCheckpoint {
 arcadeClock?:import('./coast-arcade').CoastClockSave;
 splits?:import('./coast-splits').CoastSplit[];
 arcadeMotion?:import('./arcade/motion').ArcadeMotion;
 flowMotion?:import('./arcade/flow-driving').FlowMotion;
 vehicle?:'mandarin';
 schema:1;
 version:string;
 stage:'coast';
 savedAt:number;
 elapsed:number;
 trafficSessionVariation:number;
 player:DrivingState;
 race:ReturnType<RivalRace['snapshot']>;
 traffic:ReturnType<Traffic['snapshot']>;
 cones:ReturnType<RoadCones['snapshot']>|null;
 triangles:ReturnType<RoadCones['snapshot']>|null;
 stats:ReturnType<FinishStats['snapshot']>;
 rivalPassCount:number;
}
export type RaceCheckpointData=Omit<RaceCheckpoint,'schema'|'version'|'savedAt'>;
export interface StageRaceCheckpoint {
 vehicle?:'mandarin';
 schema:2;
 version:string;
 stage:'city'|'canyon';
 savedAt:number;
 elapsed:number;
 session:unknown;
}
export type AnyRaceCheckpoint=RaceCheckpoint|StageRaceCheckpoint;
type CheckpointStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;

export function saveRaceCheckpoint(data:RaceCheckpointData,version:string,
 storage?:CheckpointStorage,now=Date.now()):boolean{
 try{
  const target=storage??localStorage;
  target.setItem(RACE_CHECKPOINT_KEY,JSON.stringify({...data,schema:1,vehicle:touring?'mandarin':undefined,version,savedAt:now}));
  return true;
 }catch{return false;} // Storage may be disabled or full.
}
export function clearRaceCheckpoint(storage?:CheckpointStorage):void{
 try{(storage??localStorage).removeItem(RACE_CHECKPOINT_KEY);}catch{/* unavailable */}
}
export function readRaceCheckpoint(version:string,storage?:CheckpointStorage,now=Date.now()):RaceCheckpoint|null{
 try{
  const target=storage??localStorage,raw=target.getItem(RACE_CHECKPOINT_KEY);
  if(!raw)return null;
  const saved=JSON.parse(raw) as RaceCheckpoint;
  const valid=saved?.schema===1&&saved.version===version&&saved.stage==='coast'
   &&Number.isFinite(saved.savedAt)&&now>=saved.savedAt&&now-saved.savedAt<CHECKPOINT_MAX_AGE_MS
   &&Number.isFinite(saved.elapsed)&&saved.elapsed>0&&(saved.vehicle==='mandarin'||saved.elapsed<3600)
   &&Number.isInteger(saved.trafficSessionVariation)&&saved.trafficSessionVariation>=0
   &&Number.isFinite(saved.player?.distance)&&Number.isFinite(saved.player?.speed)
   &&saved.player.distance>=0&&saved.player.speed>=0
   &&Number.isFinite(saved.race?.time)&&saved.race.time>0
   &&Array.isArray(saved.race?.rivals)&&!!saved.race.duels&&saved.race.rivals.length<=1
   &&Number.isFinite(saved.traffic?.time)&&Array.isArray(saved.traffic?.world?.cars)
   &&Number.isFinite(saved.stats?.speedMetres)
   &&Number.isInteger(saved.rivalPassCount)&&saved.rivalPassCount>=0;
  if(valid)return saved;
  target.removeItem(RACE_CHECKPOINT_KEY);
 }catch{/* malformed data or blocked storage */}
 return null;
}

export function saveStageRaceCheckpoint(stage:StageRaceCheckpoint['stage'],elapsed:number,session:unknown,version:string,storage?:CheckpointStorage,now=Date.now()):boolean{
 if(!Number.isFinite(elapsed)||elapsed<=0||(!touring&&elapsed>=3600)||!session||typeof session!=='object'||Array.isArray(session))return false;
 try{(storage??localStorage).setItem(RACE_CHECKPOINT_KEY,JSON.stringify({schema:2,vehicle:touring?'mandarin':undefined,stage,elapsed,session,version,savedAt:now}));return true;}
 catch{return false;}
}

export function readAnyRaceCheckpoint(version:string,storage?:CheckpointStorage,now=Date.now()):AnyRaceCheckpoint|null{
 try{
  const target=storage??localStorage,raw=target.getItem(RACE_CHECKPOINT_KEY);
  if(!raw)return null;
  const saved=JSON.parse(raw) as AnyRaceCheckpoint;
  if(saved?.schema===1)return readRaceCheckpoint(version,target,now);
  if(saved?.schema===2&&saved.version===version&&(saved.stage==='city'||saved.stage==='canyon')
   &&Number.isFinite(saved.savedAt)&&now>=saved.savedAt&&now-saved.savedAt<CHECKPOINT_MAX_AGE_MS
   &&Number.isFinite(saved.elapsed)&&saved.elapsed>0&&(saved.vehicle==='mandarin'||saved.elapsed<3600)
   &&saved.session&&typeof saved.session==='object'&&!Array.isArray(saved.session))return saved;
  clearRaceCheckpoint(target);
 }catch{clearRaceCheckpoint(storage);}
 return null;
}
