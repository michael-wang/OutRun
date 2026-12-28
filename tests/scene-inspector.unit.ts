import {expect,it} from 'vitest';
import {canStepBack} from '../src/scene-inspector';

it('never steps backward into a retired or unprepared road chunk',()=>{
 let queried:number[]=[];
 const present=(d:number)=>{queried.push(d);return d>=900&&d<1100;};
 expect(canStepBack(950,present,69000)).toBe(true);
 expect(canStepBack(899,present,69000)).toBe(false);
 expect(canStepBack(-100,present,69000)).toBe(false);
 expect(canStepBack(69000,present,69000)).toBe(false);
 expect(canStepBack(NaN,present,69000)).toBe(false);
 expect(queried).toEqual([950,899]);
});
