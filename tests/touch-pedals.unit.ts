import {expect,it} from 'vitest';
import {touchPedalAt,touchPedalDemand} from '../src/touch-pedals';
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

it('maps pedal travel outward to three strengths through an unambiguous coasting band',()=>{
 const gas={top:0,bottom:90},brake={top:114,bottom:204};
 const demand=(y:number)=>touchPedalDemand(y,gas,brake);
 expect([80,66,51,45,10].map(demand)).toEqual([.35,.68,1,1,1].map(strength=>({pedal:'gas',strength})));
 expect([122,138,153,159,195].map(demand)).toEqual([.35,.68,1,1,1].map(strength=>({pedal:'brake',strength})));
 for(const y of [90,101,114])expect(demand(y)).toEqual({pedal:null,strength:0});
});
it('partial demand goes into the common input and the City adapter, while real trigger values stay analog',()=>{
 const latch=new InputLatch();latch.press('touch:pedal','gas',.35);
 expect(latch.pedal('gas',0)).toBe(.35);
 expect(latch.pedal('gas',.52)).toBe(.52);
 latch.press('touch:pedal','gas',.68);expect(latch.pedal('gas',0)).toBe(.68);
 latch.release('touch:pedal');expect(latch.pedal('gas',0)).toBe(0);
 const buttons=Array.from({length:16},()=>({value:0,pressed:false,touched:false}));
 buttons[6].value=.22;buttons[7].value=.56;
 const pad={mapping:'standard',buttons,axes:[0,0]};
 expect(readCityDrivingInput(null,false,false,null,pad)).toMatchObject({gas:.56,brake:.22});
 expect(readCityDrivingInput('gas',false,false,null,undefined,.35)).toMatchObject({gas:.35,brake:0});
});
