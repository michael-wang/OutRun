import {expect,it} from 'vitest';
import {setRuntimeFps} from '../src/runtime-fps';

it('uses strict thresholds on the shown FPS and clears warnings on recovery or missing samples',()=>{
 const value={textContent:''};
 const node={firstElementChild:value,dataset:{}} as unknown as HTMLElement;
 for(const [sample,shown,level] of [
  [null,'\u2014',undefined],[60,60,undefined],[30,30,undefined],[29,29,'low'],
  [20,20,'low'],[19,19,'warning'],[10,10,'warning'],[9,9,'critical'],
  [0,0,'critical'],[29.6,30,undefined],[9.2,9,'critical'],[NaN,'\u2014',undefined],
 ] as const){
  setRuntimeFps(node,sample);
  expect(value.textContent).toBe(String(shown));
  expect(node.dataset.level).toBe(level);
 }
});
