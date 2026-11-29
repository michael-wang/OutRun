import {expect,it} from 'vitest';
import {armSlide,createArcadeMotion,stepArcadeMotion,ARCADE_TOP_SPEED_KMH} from '../src/arcade/motion';
import {createPowertrain} from '../src/powertrain';

it('starts at rest, runs through all six gears and travels at the indicated speed',()=>{
 const car=createArcadeMotion(),gearbox=createPowertrain(),gears=new Set<number>();
 const step=(gas:number)=>stepArcadeMotion(car,gearbox,0,gas,0,1/60,0,0,0,0,true,false,()=>{},()=>{});
 for(let i=0;i<90;i++)expect(step(0).advance).toBe(0);
 for(let i=0;i<60*70;i++){step(1);gears.add(gearbox.gear);}
 expect([...gears]).toEqual([1,2,3,4,5,6]);
 expect(car.speed*3.6).toBeCloseTo(ARCADE_TOP_SPEED_KMH,4);
 expect(step(1).advance).toBeCloseTo(300/3.6,4);
});

import {createSteerBar,stepSteerBar} from '../src/city/steer-bar.mjs';

it('keeps small lane corrections proportional while the visible bar and slide gate read raw travel',()=>{
 const steer=(raw:number)=>{
  const car=createArcadeMotion(),gearbox=createPowertrain(),bar=createSteerBar();
  const target=stepSteerBar(bar,raw);
  for(let i=0;i<72;i++){
   car.speed=220/3.6;armSlide(car,raw,false,true,()=>{},()=>{});
   stepArcadeMotion(car,gearbox,target,.4,0,1/120,0,0,0,0,true,false,()=>{},()=>{});
  }
  return {car,bar};
 };
 expect(steer(0).car.x).toBe(0);
 for(const direction of [-1,1]){
  const fine=steer(.1*direction),mid=steer(.2*direction),turn=steer(.4*direction);
  expect(direction*fine.car.x).toBeGreaterThan(0);
  expect(direction*mid.car.x).toBeGreaterThan(direction*fine.car.x);
  expect(direction*mid.car.x).toBeLessThan(.30);
  expect(direction*turn.car.x).toBeGreaterThan(1);
  expect(turn.bar.level).toBe(2);
  expect(steer(.94*direction).car.driftDir).toBe(0);
  expect(steer(.98*direction).car.driftDir).toBe(direction);
 }
});
