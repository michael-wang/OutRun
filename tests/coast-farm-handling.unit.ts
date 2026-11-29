import {expect,it} from 'vitest';
import {CoastDriver} from '../src/coast-driver';
import {createState} from '../src/handling';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastAuthoredRoad} from '../src/content/authored-road';
import {coastSurfaceAt} from '../src/coast-surface-profile';

it('adds two signed gravel bends while preserving the straight finish',()=>{
 const track=coastWorkerRoad().track;
 for(const [station,sign] of [[9195,-1],[9440,1]]){
  expect(coastSurfaceAt(station).gravel).toBe(1);
  expect(track.sample(station).curvature*sign).toBeGreaterThan(.0057);
 }
 expect(coastAuthoredRoad.turns.filter(t=>t.start>=9145&&t.end<=9510).every(t=>t.warnOnApproach)).toBe(true);
 expect(Math.abs(track.sample(9510).roadHeading-track.sample(9145).roadHeading)).toBeLessThan(.025);
 for(let s=9930;s<=10150;s+=10)expect(track.sample(s).curvature).toBeCloseTo(0,8);
});

it('allows no preset farm speed cap, but pushes a fast car wide under the same steering',()=>{
 const run=(station:number,speed:number,k:number,raw:number,gas:number)=>{
  const state=createState(),driver=new CoastDriver();
  state.distance=station;state.speed=speed/3.6;
  for(let i=0;i<84;i++)driver.advance(state,{steer:raw,gas:true,brake:false},1/120,k,k,8.75,0,0,false,gas,0);
  return state;
 };
 expect(run(9200,295,0,0,1).speed).toBeCloseTo(run(8900,295,0,0,1).speed,8);
 const paved=run(8900,245,-.006,-.7,1),farm=run(9200,245,-.006,-.7,1);
 expect(farm.lateral).toBeGreaterThan(paved.lateral+1.2);
 expect(farm.offRoad).toBe(false);
 const managed=run(9200,155,-.006,-.75,.35);
 expect(Math.abs(managed.lateral)).toBeLessThan(1.7);
 expect(managed.offRoad).toBe(false);
});
