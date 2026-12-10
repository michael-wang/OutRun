import {expect,it} from 'vitest';
import {readCityDrivingInput} from '../src/city/driver-input';
import {InputLatch} from '../src/input';

const pad=(gas:number,brake:number,axis=0,mapping:GamepadMappingType='standard',left=0,right=0)=>{
 const values:Record<number,number>={6:brake,7:gas,14:left,15:right};
 return {mapping,axes:[axis],buttons:Array.from({length:16},(_,i)=>({value:values[i]??0,pressed:false,touched:false}))};
};

it('preserves each pedal independently with touch, keys and analog triggers',()=>{
 for(const [touch,keyGas,keyBrake] of [
  ['gas',false,true],['brake',true,false],['gas',false,false],
  ['brake',false,false],[null,false,false],[null,true,true],
 ] as const){
  const common=new InputLatch();
  if(touch)common.press('touch:pedal',touch);
  if(keyGas)common.press('key:gas','gas');
  if(keyBrake)common.press('key:brake','brake');
  expect(readCityDrivingInput(touch,keyGas,keyBrake,null,pad(.3,.7))).toMatchObject({
   gas:common.pedal('gas',.3),brake:common.pedal('brake',.7),
  });
 }
});

it('uses the shared standard-pad dead zone without suppressing small touch changes',()=>{
 for(const axis of [-.08,.08,.07,0])expect(readCityDrivingInput(null,false,false,null,pad(0,0,axis)).axis).toBe(0);
 expect(readCityDrivingInput(null,false,false,null,pad(0,0,-.081)).axis).toBe(-.081);
 expect(readCityDrivingInput(null,false,false,.07,pad(0,0,1)).axis).toBe(.07);
 expect(readCityDrivingInput(null,false,false,0,pad(0,0,1)).axis).toBe(0);
});

it('ignores nonstandard driving controls and uses the common digital threshold',()=>{
 expect(readCityDrivingInput(null,false,false,null,pad(.5,.8,.6,'',1,1))).toEqual({
  gas:0,brake:0,axis:0,padLeft:false,padRight:false,
 });
 expect(readCityDrivingInput(null,false,false,null,pad(.5,.8,.6,'standard',.51,.5))).toEqual({
  gas:.5,brake:.8,axis:.6,padLeft:true,padRight:false,
 });
});
