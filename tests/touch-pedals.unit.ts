import {expect,it} from 'vitest';
import {touchPedalAt} from '../src/touch-pedals';
import {InputLatch} from '../src/input';
import {readCityDrivingInput} from '../src/city/driver-input';

const box={top:70,bottom:200,left:600,right:680},seam=135,at=(y:number,held:'gas'|'brake'|null=null,x=640)=>touchPedalAt(x,y,box,seam,held);

it('switches in both directions, holds steady on the seam and disengages outside the rocker',()=>{
 expect(at(100)).toBe('gas');
 expect(at(136,'gas')).toBe('gas');
 expect(at(150,'gas')).toBe('brake');
 expect(at(134,'brake')).toBe('brake');
 expect(at(113,'brake')).toBe('gas');
 expect(at(113,'gas',560)).toBeNull();
 expect(at(225,'brake')).toBeNull();
});

it('switches one touch source without accumulating pedals or releasing steering',()=>{
 const input=new InputLatch();
 input.setAnalog('steering:4',.6);
 input.press('touch:pedal','gas');
 expect(input.snapshot()).toMatchObject({gas:true,brake:false});
 input.press('touch:pedal','brake');
 expect(input.snapshot()).toMatchObject({gas:false,brake:true});
 input.release('touch:pedal');
 expect(input.snapshot()).toMatchObject({gas:false,brake:false});
 expect(input.steeringTarget).toBe(.6);
});

it('uses the entire face of either pedal with only the middle band for coasting',()=>{
 const demand=(y:number)=>touchPedalAt(640,y,box,120,null,144);
 for(const y of [70,100,112,119.9])expect(demand(y)).toBe('gas');
 for(const y of [120,132,143.9])expect(demand(y)).toBeNull();
 for(const y of [144,150,164,200])expect(demand(y)).toBe('brake');
});

it('delivers on/off pedals and returns to the physical trigger value on release',()=>{
 const latch=new InputLatch();
 for(const pedal of ['gas','brake'] as const){
  latch.press('touch:pedal',pedal);
  expect(latch.pedal(pedal,.52)).toBe(1);
  expect(readCityDrivingInput(pedal,false,false,null)[pedal]).toBe(1);
  latch.release('touch:pedal');
  expect(latch.pedal(pedal,.52)).toBe(.52);
  expect(latch.pedal(pedal,0)).toBe(0);
 }
});
