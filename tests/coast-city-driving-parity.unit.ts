import {it,expect} from 'vitest';
import {CoastDriver} from '../src/coast-driver';
import {createState} from '../src/handling';
import {createPowertrain} from '../src/powertrain';
import {InputLatch} from '../src/input';
import {createFlowMotion,stepEasyArcade} from '../src/arcade/flow-driving';
import {stages} from '../src/racing-stages';
import {grade as cityElevation} from '../src/city/route.mjs';
import {createAuthoredCoastTrack} from '../src/content/authored-track';
import {coastAuthoredRoad} from '../src/content/authored-road';

it('holds full pedal when a keyboard or touch source overlaps a partial trigger',()=>{
 const keys=new InputLatch();
 keys.press('pad:gas','gas');
 expect(keys.pedal('gas',.37)).toBe(.37);
 keys.press('pointer:1','gas');expect(keys.pedal('gas',.37)).toBe(1);
 keys.release('pointer:1');expect(keys.pedal('gas',.37)).toBe(.37);
});

it('keeps the seaward asphalt shoulder in grip and reserves brake lock for a hard pedal',()=>{
 const run=(x:number,brake:number)=>{
  const drive=new CoastDriver(),car=createState();car.speed=220/3.6;car.lateral=x;
  for(let i=0;i<60;i++)drive.advance(car,{gas:false,brake:brake>0,steer:0},1/120,0,0,8.75,0,0,false,0,brake);
  return car;
 };
 const lane=run(0,0),apron=run(-9.2,0),gravel=run(-12.2,0);
 expect(apron.offRoad).toBe(false);expect(apron.speed).toBeCloseTo(lane.speed,9);
 expect(gravel.offRoad).toBe(true);expect(gravel.speed).toBeLessThan(apron.speed-5);
 const light=run(0,.5),hard=run(0,1);
 expect(light.brakeSlip).toBe(0);expect(hard.brakeSlip).toBeGreaterThan(.9);
 expect(hard.drifting).toBe(false);
});

it('makes the shared Easy model the default for every currently playable menu stage',()=>{
 expect(stages.filter(s=>s.enter).map(s=>s.id).sort()).toEqual(['canyon','city','coast']);
 const coast=new CoastDriver(),car=createState(),city=createFlowMotion(),box=createPowertrain();
 car.speed=city.speed=60;
 const h=1/120;
 let heldAngle=0;
 for(const [seconds,raw,gas,brake,k] of [[.3,.2,1,0,0],[1.05,-.70,1,0,-.007],[.65,0,1,0,0],[.4,0,0,1,0]]){
  for(let i=0;i<Math.round(seconds*120);i++){
   coast.advance(car,{rawSteer:raw,steer:raw,gas:gas>0,brake:brake>0},h,k,k,1500,0,0,false,gas,brake);
   stepEasyArcade(city,box,-raw,gas,brake,h,-k,-k,0,0);
   expect(car.speed).toBeCloseTo(city.speed,9);
   expect(car.lateral).toBeCloseTo(-city.lateral,9);
   expect(car.velocityHeading).toBeCloseTo(-city.heading,9);
   expect(car.slipAngle).toBeCloseTo(-city.rotation,9);
   if(raw===-.70)heldAngle=Math.max(heldAngle,Math.abs(car.heading-car.velocityHeading));
  }
 }
 expect(heldAngle).toBeGreaterThan(.25);
 expect(car.drifting).toBe(false);
});

it('crosses 300 on the authored Coast and City descents, and loses speed on their climbs',()=>{
 const track=createAuthoredCoastTrack(coastAuthoredRoad,{id:'grade-test',name:'Grade test',sceneryAct:0});
 const coastGrade=(d:number)=>{const {tangent:t}=track.sample(d);return t.y/Math.hypot(t.x,t.z);};
 const cityGrade=(d:number)=>cityElevation(d+1)-cityElevation(d);
 for(const [grade,climb,descent] of [[coastGrade,1870,2440],[cityGrade,4390,5470]] as const){
  const run=(d:number)=>{
   const h=1/120,gear=createPowertrain(),motion={...createFlowMotion(),speed:300/3.6,previousGas:1};
   // Hold identical throttle and pavement. This isolates the authored grade
   // from traffic, steering and contact losses while advancing through it.
   for(let n=0;n<240;n++)d+=h*stepEasyArcade(motion,gear,0,1,0,h,0,0,grade(d),0).advance;
   return motion.speed*3.6;
  };
  expect(run(climb)).toBeLessThan(297);
  expect(run(descent)).toBeGreaterThan(302);
  expect(run(30)).toBeCloseTo(300,1);
 }
});
