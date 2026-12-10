import {describe,expect,it} from 'vitest';
import {EMERGENCY_AUDIBLE_METERS,emergencyRelativePose,emergencySpatialMix} from '../src/arcade/emergency-voice';

describe('responder spatial audio',()=>{
 it('project actual positions onto the chassis right/front axes, even when the car is rotated',()=>{
  expect(emergencyRelativePose(-8,15,0,1)).toEqual({forward:15,side:8});
  expect(emergencyRelativePose(8,-15,0,1)).toEqual({forward:-15,side:-8});
  expect(emergencyRelativePose(15,8,2,0)).toEqual({forward:15,side:8});
 });
 it('keeps left and right mirrored and distance-matched front clearer than rear',()=>{
  const right=emergencySpatialMix(20,30),left=emergencySpatialMix(20,-30),rear=emergencySpatialMix(-20,30);
  expect(left.pan).toBe(-right.pan);
  expect(left.gain).toBe(right.gain);
  expect(rear.range).toBe(right.range);
  expect(rear.front).toBe(-right.front);
  expect(right.cutoff).toBeGreaterThan(rear.cutoff*1.8);
  expect(rear.gain).toBeLessThan(right.gain);
  expect(emergencySpatialMix(-EMERGENCY_AUDIBLE_METERS,0).gain).toBe(0);
 });
});
