import {expect,it} from 'vitest';
import {createFlowMotion,stepEasyArcade} from '../src/arcade/flow-driving';
import {createSteerBar,stepSteerBar} from '../src/city/steer-bar.mjs';
import {createPowertrain} from '../src/powertrain';

it('starts at rest, runs through all six gears and travels at the indicated speed',()=>{
 const car=createFlowMotion(),gearbox=createPowertrain(),gears=new Set<number>();
 const step=(gas:number)=>stepEasyArcade(car,gearbox,0,gas,0,1/60,0,0,0,0);
 for(let i=0;i<90;i++)expect(step(0).advance).toBe(0);
 for(let i=0;i<60*70;i++){step(1);gears.add(gearbox.gear);}
 expect([...gears]).toEqual([1,2,3,4,5,6]);
 expect(car.speed*3.6).toBeCloseTo(300,4);
 expect(step(1).advance).toBeCloseTo(300/3.6,4);
});

it('allows mirrored fine corrections and full lock on a straight without triggering a slide',()=>{
 const steer=(raw:number)=>{
  const car={...createFlowMotion(),speed:220/3.6},gearbox=createPowertrain();
  for(let i=0;i<72;i++)stepEasyArcade(car,gearbox,raw,.4,0,1/120,0,0,0,0);
  expect(car.slideBlend).toBe(0);
  return car.lateral;
 };
 expect(steer(0)).toBe(0);
 let last=0;
 for(const input of [.1,.2,.4,1]){
  const offset=steer(input);
  expect(offset).toBeGreaterThan(last);
  expect(steer(-input)).toBeCloseTo(-offset);
  last=offset;
 }
});

it('keeps the City steering display responsive to raw travel and release',()=>{
 const bar=createSteerBar();
 for(const [input,level] of [[.4,2],[-1,4],[0,0]]){
  stepSteerBar(bar,input);
  expect(bar.raw).toBe(input);
  expect(bar.level).toBe(level);
 }
});
