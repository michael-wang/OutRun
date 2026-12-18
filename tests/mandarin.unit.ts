import {afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Box3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {awardMandarin,canTour,selectTouring,unlocked} from '../src/touring';
import {playerHalf,playerEdgeReach} from '../src/player-footprint';
import {newDrive,tick} from '../src/homeward/drive';
import {checkpoints,finish,sample} from '../src/homeward/route';
import {gates as mountainGates} from '../src/mountain/canyon-road';
import {gates as cityGates} from '../src/city/checkpoint-race.mjs';
import {COAST_GATES} from '../src/coast-arcade';
import {canonicalGameQuery,isDevelopmentRace} from '../src/runtime-query';
import {createPowertrain} from '../src/powertrain';
import {createFlowMotion,stepEasyArcade} from '../src/arcade/flow-driving';
import {gearProgress} from '../src/arcade/speed-hud';
import {stepPresentedCheckpoint} from '../src/arcade/checkpoint-hud';
import {startCheckpointRace} from '../src/arcade/race-rules.mjs';
import {readAnyRaceCheckpoint,saveStageRaceCheckpoint} from '../src/race-recovery';
import payload from '../src/homeward/d12/payload.js';
import hashes from '../content/homeward-d12/sha256.json';

afterEach(()=>selectTouring(false));
const storage=()=>{
 const values=new Map<string,string>();
 return {getItem:(key:string)=>values.get(key)??null,setItem:vi.fn((key:string,v:string)=>{values.set(key,v);}),removeItem:(key:string)=>{values.delete(key);}};
};

it('offers a beta test drive without changing a new or previously earned garage entry',()=>{
 const store=storage();
 expect(canTour(store)).toBe(true);
 expect(unlocked(store)).toBe(false);
 expect(store.setItem).not.toHaveBeenCalled();
 store.setItem('outrun.homeward.mandarin.v1','1');
 expect(canTour(store)).toBe(true);
 expect(unlocked(store)).toBe(true);
 expect(store.setItem).toHaveBeenCalledTimes(1);
});

it('awards once for a full Homeward finish, never a checkpoint, a preview drive or a partial run',()=>{
 const store=storage();
 expect(awardMandarin(0,false,store)).toBe('');
 expect(awardMandarin(14100,true,store)).toBe('');
 selectTouring(true);
 expect(awardMandarin(0,true,store)).toBe('');
 selectTouring(false);
 expect(unlocked(store)).toBe(false);
 expect(awardMandarin(0,true,store)).toContain('已解鎖');
 expect(awardMandarin(0,true,store)).toBe('');
 expect(store.setItem).toHaveBeenCalledTimes(1);
 expect(unlocked(store)).toBe(true);
 expect(awardMandarin(0,true,{...storage(),setItem(){throw Error('full');}})).toContain('仍可選小橘');
});

it('preserves the local garage on Coast exit without selecting a practice race',()=>{
 const query=canonicalGameQuery(new URLSearchParams('car=mandarin'));
 expect(query.has('car')).toBe(import.meta.env.DEV);
 expect(isDevelopmentRace(query)).toBe(false);
});

it('saves vehicle identity independently from unlock and subsequent menu selection',()=>{
 const store=storage();
 selectTouring(true);
 expect(saveStageRaceCheckpoint('city',4200,{},'test',store)).toBe(true);
 selectTouring(false);
 expect(readAnyRaceCheckpoint('test',store)?.vehicle).toBe('mandarin');
 expect(unlocked(store)).toBe(false);
 saveStageRaceCheckpoint('canyon',12,{},'test',store);
 expect(readAnyRaceCheckpoint('test',store)?.vehicle).toBeUndefined();
});

it('passes gates beyond the old deadline without a racing bonus, and restores timeout for Swallow',()=>{
 const gates=[{at:100,seconds:10},{at:200,seconds:10}],clock=startCheckpointRace(gates);
 const show=vi.fn(),cue=vi.fn(),pass=()=>stepPresentedCheckpoint({show},cue,clock,90,101,999,1000,[{id:0,from:80,to:85}]);
 selectTouring(true);
 expect(pass()?.kind).toBe('gate');
 expect(clock.awards).toBe(0);expect(show).not.toHaveBeenCalled();expect(cue).toHaveBeenCalledWith(false);
 expect(stepPresentedCheckpoint({show},cue,clock,198,202,3601,3602,[])?.kind).toBe('finish');
 selectTouring(false);
 expect(stepPresentedCheckpoint({show},cue,startCheckpointRace(gates),0,50,0,11,[])?.kind).toBe('timeout');
});

it('completes all three touring courses with arbitrarily long stops between actual gates',()=>{
 selectTouring(true);
 for(const gates of [COAST_GATES,cityGates,mountainGates]){
  const clock=startCheckpointRace(gates,0);
  let s=0,t=0;
  for(const {at} of gates){
   const event=stepPresentedCheckpoint({show:vi.fn()},vi.fn(),clock,s,at,t,t+900,[]);
   expect(event?.kind).toBe(at===gates.at(-1)!.at?'finish':'gate');
   s=at;t+=900;
  }
  expect(clock.outcome).toBe('finish');expect(clock.awards).toBe(0);
 }
});

it('drives the whole Homeward route in fixed steps with each car and awards only the original',()=>{
 const store=storage();
 for(const orange of [false,true]){
  selectTouring(orange);
  const d=newDrive(),passed=new Set<number>();
  while(d.s<finish&&d.elapsed<1000){
   const m=d.m,k=sample(d.s+m.speed*.17).k;
   const u=m.speed**2*k/((17+m.slideBlend*37)*(orange?.78:1))-1.9*m.heading-.023*m.lateral;
   const raw=Math.sign(u)*(.055+.945*Math.min(1,Math.abs(u))**(1/1.28));
   tick(d,1/120,raw,m.speed<38?1:0,0);
   if(d.checkpoint)passed.add(d.checkpoint);
  }
  expect([...passed]).toEqual(checkpoints);expect(d.s).toBe(finish);
  expect(Boolean(awardMandarin(d.start,d.s===finish,store))).toBe(!orange);
 }
 expect(store.setItem).toHaveBeenCalledTimes(1);
});

it('uses a distinct power curve, steering response, grip and six gear ranges',()=>{
 function run(tour:boolean){
  selectTouring(tour);
  const m=createFlowMotion(),gear=createPowertrain(),seen=new Set<number>();
  for(let i=0;i<120*60;i++){
   stepEasyArcade(m,gear,0,1,0,1/120,0,0,0,0);
   seen.add(gear.gear);
  }
  const kmh=m.speed*3.6;
  const {front}=stepEasyArcade(m,gear,1,1,0,1/60,0,0,0,0);
  return {kmh,front,steering:m.steering,seen:[...seen]};
 }
 const orange=run(true);
 expect(orange.kmh).toBeCloseTo(160,0);expect(orange.seen).toEqual([1,2,3,4,5,6]);
 expect(gearProgress(160,6)).toBe(100);
 const fast=run(false);
 expect(fast.kmh).toBeCloseTo(300,0);expect(orange.front).toBeLessThan(fast.front);
 expect(orange.steering).toBeLessThan(fast.steering);
});

it('fits the orange road shell and restores the Swallow footprint on selection',async()=>{
 selectTouring(true);
 const data=readFileSync('content/homeward-d12/'+payload.mandarin.file);
 expect(data.length).toBe(payload.mandarin.bytes);
 const digest=createHash('sha256').update(data).digest('hex');
 expect(digest).toBe(payload.mandarin.sha256);
 expect(digest).toBe(hashes['Mandarin-SUN-062-road.glb']);
 const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
 const body=new Box3().setFromObject(scene.children.find(o=>o.name.startsWith('Body')&&o.name.includes('Mandarin'))!,true);
 for(const axis of ['x','z'] as const){
  expect(Math.abs(body.max[axis]-playerHalf[axis]-.10)).toBeLessThan(.025);
  expect(Math.abs(-body.min[axis]-playerHalf[axis]-.10)).toBeLessThan(.025);
 }
 expect(playerEdgeReach(.4)).toBeCloseTo(.902+1.10*Math.sin(.4));
 selectTouring(false);
 expect(playerHalf).toEqual({x:1.124,z:2.332});
});
