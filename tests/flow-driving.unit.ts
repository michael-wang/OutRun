import {describe,expect,it} from 'vitest';
import {createFlowMotion,stepEasyArcade} from '../src/arcade/flow-driving';
import {createPowertrain} from '../src/powertrain';

describe('One-turn arcade variant',()=>{
 const tick=(s:ReturnType<typeof createFlowMotion>, raw:number, gas:number, brake:number, k:number, seconds:number)=>{
  const gear=createPowertrain();
  for(let i=0;i<Math.round(seconds*120);i++)stepEasyArcade(s,gear,raw,gas,brake,1/120,k,k,0,0);
 };
 it('turns deliberate steering into a sustained rear slide with full throttle and no brake',()=>{
  const s={...createFlowMotion(),speed:62,previousGas:1};
  tick(s,-.72,1,0,-.008,.46);
  expect(s.rotation).toBeLessThan(-.21);expect(s.slideBlend).toBeGreaterThan(.6);
  tick(s,-.64,1,0,-.008,.55);expect(s.rotation).toBeLessThan(-.21);
  tick(s,0,1,0,0,.8);expect(Math.abs(s.rotation)).toBeLessThan(.025);
 });
 it('does not slide on a straight, with a light correction, or on straight heavy braking',()=>{
  for(const [raw,gas,brake,k] of [[-.85,1,0,0],[-.2,1,0,-.008],[0,0,1,0],[.85,1,0,-.008]]){
   const s={...createFlowMotion(),speed:62,previousGas:1};
   tick(s,raw,gas,brake,k,.65);
   expect(s.rotation).toBe(0);
  }
 });
 it('keeps ordinary sweepers out of the slide mode',()=>{
  const s={...createFlowMotion(),speed:74,previousGas:1};
  tick(s,.75,1,0,.0023,.5);expect(s.slideBlend).toBe(0);
 });
});

describe('Easy speed comes from the line, not bend drag',()=>{
 const run=(raw:number,curvature:number,gravel=0,brake=0)=>{
  const s={...createFlowMotion(),speed:295/3.6,previousGas:1};
  const gear=createPowertrain();
  for(let i=0;i<180;i++)stepEasyArcade(s,gear,raw,brake?0:1,brake,1/120,curvature,curvature,0,gravel);
  return s;
 };
 it('keeps the same power and speed in a real paved slide as on the straight',()=>{
  const straight=run(0,0),turn=run(.90,.006);
  expect(turn.slideBlend).toBeGreaterThan(.80);
  expect(turn.rotation).toBeGreaterThan(.25);
  expect(turn.powerCut).toBe(0);
  expect(turn.speed).toBeCloseTo(straight.speed,9);
  expect(turn.speed*3.6).toBeGreaterThan(295);
 });
 it('does not steer for the player and still loses speed to a soft surface or brake',()=>{
  const handsOff=run(0,.005),sand=run(.90,.005,1),brake=run(0,0,0,1);
  expect(handsOff.lateral).toBeLessThan(-8.75);
  expect(sand.speed*3.6).toBeLessThan(240);
  expect(brake.speed*3.6).toBeLessThan(240);
 });
});

it('preserves signed gravity on paved grades with the same throttle',()=>{
 const initial=260/3.6;
 const run=(gradient:number)=>{
  const state={...createFlowMotion(),speed:initial,previousGas:.54};
  const gear=createPowertrain();
  for(let i=0;i<120;i++)stepEasyArcade(state,gear,0,.54,0,1/120,0,0,gradient,0);
  return state.speed;
 };
 const uphill=run(.09),level=run(0),downhill=run(-.09);
 expect(uphill).toBeLessThan(initial);
 expect(downhill).toBeGreaterThan(initial);
 expect(uphill).toBeLessThan(level-.65);
 expect(downhill).toBeGreaterThan(level+.65);
});

it('makes an uphill perceptible near top speed even with full pedal, then gives speed back downhill',()=>{
 const run=(state:ReturnType<typeof createFlowMotion>,gear:ReturnType<typeof createPowertrain>,grade:number)=>{
  for(let i=0;i<540;i++)stepEasyArcade(state,gear,0,1,0,1/120,0,0,grade,0);
  return state.speed*3.6;
 };
 const flat={...createFlowMotion(),speed:300/3.6,previousGas:1};
 const climbing={...flat},gear=createPowertrain();
 expect(run(flat,createPowertrain(),0)).toBeCloseTo(300,3);
 const crest=run(climbing,gear,.075);
 expect(crest).toBeLessThan(290);
 expect(crest).toBeGreaterThan(280);
 expect(run(climbing,gear,-.075)).toBeGreaterThan(crest+9);
});

it('treats 300 as a flat-road equilibrium, not a cap on downhill speed',()=>{
 const drive=(state:ReturnType<typeof createFlowMotion>,gear:ReturnType<typeof createPowertrain>,grade:number,seconds:number,gas=1,brake=0)=>{
  for(let i=0;i<seconds*120;i++)stepEasyArcade(state,gear,0,gas,brake,1/120,0,0,grade,0);
  return state.speed*3.6;
 };
 const terminal=()=>({state:{...createFlowMotion(),speed:300/3.6,previousGas:1},gear:createPowertrain()});
 const fixed=(grade:number)=>{const {state,gear}=terminal();return drive(state,gear,grade,6);};
 const gentleDown=fixed(-.04),steepDown=fixed(-.12),gentleUp=fixed(.04),steepUp=fixed(.12);
 expect(gentleDown).toBeGreaterThan(304);
 expect(steepDown).toBeGreaterThan(gentleDown+7);
 expect(gentleUp).toBeLessThan(296);
 expect(steepUp).toBeLessThan(gentleUp-7);
 // The speed carries across the bottom rather than snapping to a lower cap.
 const {state,gear}=terminal(),before=drive(state,gear,-.12,6),after=drive(state,gear,0,.25);
 expect(before-after).toBeGreaterThan(0);
 expect(after).toBeGreaterThan(310);
 expect(drive(state,gear,0,45)).toBeCloseTo(300,3);
 drive(state,gear,-.12,6);
 expect(drive(state,gear,-.12,.5,0,1)).toBeLessThan(280);
});

it('reaches a displayed 300 on flat pavement and never accelerates past it on engine power alone',()=>{
 const s={...createFlowMotion(),speed:295/3.6,previousGas:1},gear=createPowertrain();
 for(let i=0;i<5400;i++)stepEasyArcade(s,gear,0,1,0,1/120,0,0,0,0);
 expect(Math.round(s.speed*3.6)).toBe(300);
 expect(s.speed*3.6).toBeLessThanOrEqual(300);
});
