import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {CoastFarmSpray} from '../src/coast-farm-spray';


describe('Coast crossing spray',()=>{
 it('anchors a swept burst at the rendered waterline, then stops on dry land',()=>{
  const scene=new T.Scene();
  const frame={right:new T.Vector3(1,0,0),tangent:new T.Vector3(0,0,1)};
  const fx=new CoastFarmSpray(scene,()=>frame,(s)=>s>1&&s<4?1:0,()=>10.13);
  const hit=(distance:number)=>({distance,x:0,surface:[0,10,distance],speed:30,side:1});
  fx.wheel('front',0,hit(0));fx.update(0,412);
  expect(fx.inspect().particles).toBe(0);
  fx.wheel('front',.08,hit(5));fx.update(.08,412);
  expect(fx.inspect().particles).toBeGreaterThan(11);
  const spray=scene.getObjectByName('wild-ridge-ford-wheel-spray') as T.Points;
  expect(spray.geometry.getAttribute('position').getY(0)).toBeCloseTo(10.192,3);
  fx.wheel('front',.20,hit(9));fx.update(1.2,412);
  expect(fx.inspect()).toMatchObject({particles:0,bursts:1});
  fx.clear();expect(fx.inspect().bursts).toBe(0);
 });
});
