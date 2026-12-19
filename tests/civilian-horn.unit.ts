import {expect,it} from 'vitest';
import {CivilianHorn} from '../src/civilian-horn';

it('lets a driver answer an impact after a warning without overlapping it or retriggering on a scrape',()=>{
 const horn=new CivilianHorn(),starts:number[]=[],notes:number[]=[];
 const node={
  pan:{value:0},gain:{setValueAtTime(){},linearRampToValueAtTime(){}},
  connect(){return node},disconnect(){},
 };
 const ctx={
  state:'running',currentTime:0,createGain:()=>node,createStereoPanner:()=>node,createPeriodicWave(){},
  createOscillator:()=>({...node,frequency:{value:0},setPeriodicWave(){},stop(){},
   start(at:number){starts.push(at);notes.push(this.frequency.value);}}),
 } as unknown as AudioContext;
 const play=(at:number,impact:boolean,heavy=false)=>{
  Object.assign(ctx,{currentTime:at});
  horn.play(ctx,node as unknown as AudioNode,at,at,0,1,heavy,impact);
 };
 play(0,false);
 play(.1,true);
 play(.2,true);
 play(.6,false);
 expect(horn.count).toBe(2);
 expect(starts[2]).toBeGreaterThan(.41);
 play(2,true,true);
 expect(starts[4]).toBeCloseTo(2.145);
 expect(notes[4]).toBeLessThan(notes[2]);
 horn.reset();
 play(0,true);
 expect(horn.count).toBe(1);
});
