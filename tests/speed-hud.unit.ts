import {expect,it} from 'vitest';
import {SHIFT_SECONDS} from '../src/powertrain';
import {gearProgress,mountSpeedHud,needleProgress} from '../src/arcade/speed-hud';
import {createState,step} from '../src/handling';
import {gearReadout} from '../src/speedometer';

it('sweeps to 100 per gear and resets on actual shifts without changing road speed',()=>{
 const edges=[0,50,95,145,195,245,310];
 for(let gear=1;gear<=6;gear++){
  const low=edges[gear-1],high=edges[gear];
  expect(gearProgress(low,gear)).toBe(0);
  expect(gearProgress((low+high)/2,gear)).toBe(50);
  if(gear<6)expect(gearProgress(high-.5,gear)).toBe(100);
  expect(gearProgress(high,gear)).toBe(100);
 }
 expect(gearProgress(89,3)).toBe(0);
 expect(gearProgress(322,6)).toBe(100);
});

const box=(gear:number)=>({gear,shiftRemaining:0,shiftDirection:0});

it('freezes during pause and follows the actual gear on downshifts and resets',()=>{
 const mid={gear:2,shiftDirection:1,shiftRemaining:SHIFT_SECONDS-.16};
 expect(needleProgress(57,mid)).toBeCloseTo(50);
 expect(needleProgress(57,{...mid,shiftRemaining:SHIFT_SECONDS-.32})).toBeCloseTo(0);
 expect(needleProgress(57,{...mid,shiftRemaining:.1})).toBeCloseTo(8);
 expect(needleProgress(37,{...mid,gear:1,shiftDirection:-1})).toBe(74);
 expect(needleProgress(0,box(1))).toBe(0);
});

it.each([30,60])('sweeps smoothly down on all five upshifts at %i FPS',fps=>{
 const state=createState();
 const returns:number[][]=[];
 for(let frame=0;frame<fps*45&&(state.gear<6||state.shiftRemaining>0);frame++){
  const prior=state.gear;
  for(let sub=0;sub<120/fps;sub++)step(state,{gas:true,brake:false,steer:0},1/120,0);
  if(state.gear!==prior)returns.push([]);
  if(state.shiftRemaining>0)returns.at(-1)!.push(needleProgress(state.speed*3.6,state));
 }
 expect(returns).toHaveLength(5);
 for(const sweep of returns){
  expect(sweep[0]).toBeGreaterThan(97);
  const end=sweep.findIndex(n=>n<4);
  expect(end).toBeGreaterThanOrEqual(Math.floor(.25*fps));
  for(let i=1;i<=end;i++){
   expect(sweep[i]).toBeLessThanOrEqual(sweep[i-1]);
   expect(sweep[i-1]-sweep[i]).toBeLessThan(17);
  }
 }
});

it.each([30,60])('keeps raw gear progress independent of animation at %i FPS',fps=>{
 const state=createState();
 let value=0;
 for(let frame=0;frame<fps*45&&state.gear<6;frame++){
  const previous=state.gear;
  for(let sub=0;sub<120/fps;sub++)step(state,{gas:true,brake:false,steer:0},1/120,0);
  const next=gearProgress(state.speed*3.6,state.gear);
  if(state.gear!==previous)expect([value,next]).toEqual([100,0]);
  value=next;
 }
 expect(state.gear).toBe(6);
});

it('shows the current speed and gear across launch, downhill overspeed and restart',()=>{
 const speed={textContent:''} as HTMLElement,gear={textContent:''} as HTMLElement;
 const hud=mountSpeedHud({speed,gear});
 hud.update(7.6,box(1));
 expect([speed.textContent,gear.textContent]).toEqual(['008','1']);
 hud.update(312,box(6));
 expect([speed.textContent,gear.textContent]).toEqual(['312','6']);
 hud.update(0,box(1));
 expect([speed.textContent,gear.textContent]).toEqual(['000','1']);
});

it('keeps the Coast gear format and restores the cruising band after braking',()=>{
 const speed={} as HTMLElement,gear={} as HTMLElement,bandRoot={dataset:{}} as HTMLElement;
 const hud=mountSpeedHud({speed,gear,bandRoot,formatGear:gearReadout});
 hud.update(240,box(5));
 expect([bandRoot.dataset.band,gear.textContent]).toEqual(['fast','G5/6']);
 hud.update(300,box(6));
 expect(bandRoot.dataset.band).toBe('redline');
 hud.update(120,box(3));
 expect([bandRoot.dataset.band,gear.textContent]).toEqual(['cruise','G3/6']);
});
