import {describe,it,expect,vi} from 'vitest';
import * as T from 'three';
import {CoastFarmSpray} from '../src/coast-farm-spray';


describe('Wild Ridge crossing spray',()=>{
 it('samples only the real shallow-water collision surface, not mud outside the crossing',async()=>{
  vi.resetModules();vi.stubEnv('VITE_WR_LOCAL_DEFAULT','1');
  const {fordWaterAt,map,stationAtZ}=await import('../src/mountain/canyon-road');
  vi.unstubAllEnvs();
  const [a,b]=map.detour.map(stationAtZ);
  expect(fordWaterAt(a-25,0)).toBe(0);
  expect(fordWaterAt(b+25,0)).toBe(0);
  const depth:number[]=[];
  for(let s=a;s<=b;s+=3)depth.push(fordWaterAt(s,0));
  expect(depth.filter(d=>d===0).length).toBeGreaterThan(80);
  expect(Math.max(...depth)).toBeGreaterThan(.07);
 });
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
