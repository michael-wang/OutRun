import {expect,it} from 'vitest';
import {touchPedalAt} from '../src/touch-pedals';
import {InputLatch} from '../src/input';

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
