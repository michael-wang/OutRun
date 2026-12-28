import {RivalRace,raceEntries} from '../src/rival-race';
import {describe,it,expect} from 'vitest';
import {CHECKPOINT_MAX_AGE_MS,RACE_CHECKPOINT_KEY,clearRaceCheckpoint,readAnyRaceCheckpoint,readRaceCheckpoint,saveRaceCheckpoint,saveStageRaceCheckpoint,type RaceCheckpointData} from '../src/race-recovery';
import {createState} from '../src/handling';

function memoryStore(){
 const m=new Map<string,string>();
 return {
  getItem:(k:string)=>m.get(k)??null,
  setItem:(k:string,v:string)=>{m.set(k,v);},
  removeItem:(k:string)=>{m.delete(k);},
 };
}
function stub():RaceCheckpointData{
 const race=new RivalRace(10350,()=>({curvature:0,grade:0,half:7}),()=>[],[raceEntries[1]]);
 race.reset(4800);
 return {stage:'coast',elapsed:84,trafficSessionVariation:42,
  player:{...createState(),distance:4800,speed:62},
  race:{time:84,playerFinish:null,duels:{next:2,passed:['RIVAL 1'],escaped:[],active:'RIVAL 2'},rivals:race.snapshot().rivals},
  traffic:{time:84,trafficSeed:42,world:{time:84,decisionAt:84,spawnAt:null,spawnIndex:0,nextId:1,cars:[]}},
  cones:null,triangles:null,stats:{speedMetres:300,peak:82,collisions:2},rivalPassCount:3};
}
describe('race interruption recovery storage',()=>{
 it('survives reload with lap, rank, traffic seed and time',()=>{
  const s=memoryStore();
  expect(saveRaceCheckpoint(stub(),'build-a',s,1000)).toBe(true);
  expect(readRaceCheckpoint('build-a',s,1500)).toMatchObject({
   elapsed:84,trafficSessionVariation:42,player:{distance:4800,speed:62},
   race:{time:84},rivalPassCount:3,stats:{collisions:2}});
 });
 it('rejects stale and incompatible checkpoints',()=>{
  const s=memoryStore();
  saveRaceCheckpoint(stub(),'build-a',s,1000);
  expect(readRaceCheckpoint('build-b',s,1001)).toBeNull();
  expect(s.getItem(RACE_CHECKPOINT_KEY)).toBeNull();
  saveRaceCheckpoint(stub(),'build-a',s,1000);
  expect(readRaceCheckpoint('build-a',s,1000+CHECKPOINT_MAX_AGE_MS)).toBeNull();
  clearRaceCheckpoint(s);
  expect(s.getItem(RACE_CHECKPOINT_KEY)).toBeNull();
 });
 it('ignores corrupt checkpoint bytes and schema',()=>{
  const s=memoryStore();s.setItem(RACE_CHECKPOINT_KEY,'{not-json');
  expect(readRaceCheckpoint('build-a',s,1000)).toBeNull();
  s.setItem(RACE_CHECKPOINT_KEY,JSON.stringify({schema:1,version:'build-a',stage:'coast',savedAt:1000,elapsed:22}));
  expect(readRaceCheckpoint('build-a',s,1000)).toBeNull();
 });
});

it('starts a fresh natural race while preserving the previous pace checkpoint and preferences',()=>{
 const storage=memoryStore(),oldKey='outrun-coast-race-checkpoint-v1';
 saveRaceCheckpoint(stub(),'same-build',storage,1000);
 const original=storage.getItem(RACE_CHECKPOINT_KEY)!;
 storage.setItem(oldKey,original);
 storage.removeItem(RACE_CHECKPOINT_KEY);
 storage.setItem('preference','muted');
 expect(readRaceCheckpoint('same-build',storage,1010)).toBeNull();
 expect(saveRaceCheckpoint({...stub(),elapsed:3},'same-build',storage,1020)).toBe(true);
 expect(readRaceCheckpoint('same-build',storage,1030)?.elapsed).toBe(3);
 clearRaceCheckpoint(storage);
 expect(storage.getItem(oldKey)).toBe(original);
 expect(storage.getItem('preference')).toBe('muted');
});

it('uses one active session across routes and still reads the existing Coast save',()=>{
 const s=memoryStore();
 expect(saveRaceCheckpoint(stub(),'build-a',s,1000)).toBe(true);
 expect(readAnyRaceCheckpoint('build-a',s,1001)).toMatchObject({stage:'coast',schema:1,elapsed:84});
 const session={position:2848,clock:{next:1,deadline:91,events:[{kind:'gate',gate:1}]}};
 expect(saveStageRaceCheckpoint('canyon',46,session,'build-a',s,1100)).toBe(true);
 expect(readAnyRaceCheckpoint('build-a',s,1200)).toMatchObject({stage:'canyon',schema:2,elapsed:46,session});
 expect(saveStageRaceCheckpoint('city',21,{position:915},'build-a',s,1300)).toBe(true);
 expect(readAnyRaceCheckpoint('build-a',s,1310)).toMatchObject({stage:'city',elapsed:21});
 clearRaceCheckpoint(s);
 expect(readAnyRaceCheckpoint('build-a',s,1400)).toBeNull();
});
it('ignores a zero-time save, mismatched builds, stale and corrupted stage data',()=>{
 const s=memoryStore();
 expect(saveStageRaceCheckpoint('city',0,{position:0},'build-a',s,1000)).toBe(false);
 expect(saveStageRaceCheckpoint('canyon',24,[], 'build-a',s,1000)).toBe(false);
 saveStageRaceCheckpoint('canyon',24,{position:720},'build-a',s,1000);
 expect(readAnyRaceCheckpoint('build-b',s,1100)).toBeNull();
 saveStageRaceCheckpoint('canyon',24,{position:720},'build-a',s,1000);
 expect(readAnyRaceCheckpoint('build-a',s,1000+CHECKPOINT_MAX_AGE_MS)).toBeNull();
 s.setItem(RACE_CHECKPOINT_KEY,'{invalid');
 expect(readAnyRaceCheckpoint('build-a',s,1600)).toBeNull();
 expect(s.getItem(RACE_CHECKPOINT_KEY)).toBeNull();
});
