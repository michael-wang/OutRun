import * as T from 'three';
import {expect,it} from 'vitest';
import {coastDuskHazeColor} from '../src/coast-dusk-haze';
import {COAST_SUN} from '../src/coast-sun-direction';

it('blends fog into coastal twilight without returning to a bright flat-grey target',()=>{
 const at=(t:number,x:number,z:number)=>coastDuskHazeColor(new T.Color(),new T.Color(),t,x,z);
 const cold=at(.8,-COAST_SUN.x,-COAST_SUN.z),sunward=at(.8,COAST_SUN.x,COAST_SUN.z);
 const gray=new T.Color('#8192ad');
 expect(cold.r).toBeLessThan(cold.b);
 expect(cold.r).toBeLessThan(gray.r);
 expect(cold.g).toBeLessThan(gray.g);
 expect(cold.b).toBeLessThan(gray.b);
 expect(sunward.r).toBeGreaterThan(sunward.b);
 expect(at(1,0,0).getHexString()).toBe('51576b');
 expect(at(0,0,0).getHexString()).toBe('696473');
 expect(at(.5,0,1).r).toBeCloseTo(at(.5,.0005,1).r,3);
});
