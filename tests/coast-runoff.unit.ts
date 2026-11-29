import {describe,expect,it} from 'vitest';
import {COAST_RUNOFF_BAYS,coastLateralWatchdog,coastPavedEdge,coastRunoffWidth,coastSoftSurface} from '../src/coast-runoff';
import {coastBarrierClearance,coastDriveBounds,coastVisibleBarrierStyle} from '../src/coast-layout';
import {coastBeachHeight} from '../src/scenery-cross-section';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {COAST_DRAIN_X} from '../src/coast-roadside-layout';
import {CoastDriver} from '../src/coast-driver';
import {createState} from '../src/handling';

const half=8.75;
describe('coastal runoff matches the authored scene',()=>{
 it('preserves the opener and flares out beyond the paved apron only at selected bends',()=>{
  for(let d=350;d<=2820;d+=5)expect(coastRunoffWidth(d)).toBe(0);
  const {track}=coastWorkerRoad();
  for(const bay of COAST_RUNOFF_BAYS){
   const {start,full,release,end,width}=bay,d=(full+release)/2;
   expect(Math.max(...Array.from({length:11},(_,i)=>track.sample(full+(release-full)*i/10).curvature))).toBeGreaterThan(.002);
   expect(coastRunoffWidth(start)).toBe(0);
   expect(coastRunoffWidth(d)).toBeCloseTo(width,5);
   expect(coastRunoffWidth(end)).toBe(0);
   expect(coastVisibleBarrierStyle(d,-1)).toBe('rail');
   const bounds=coastDriveBounds(d,half);
   expect(bounds.left).toBeCloseTo(-half-coastBarrierClearance(d)+.05,5);
   expect(-11-bounds.left).toBeGreaterThan(4.7);
   expect(-coastLateralWatchdog(d,-12,half)).toBeLessThan(bounds.left);
   expect(bounds.right).toBeCloseTo(COAST_DRAIN_X.outerRoad,5);
   const p=track.sample(d),x=bounds.left+.1;
   expect(coastBeachHeight(x,p.position.y,p.right.y,d)).toBeCloseTo(p.position.y+p.right.y*x-.09-.045*(-x-11),2);
  }
 });
 it('adds no gravel drag to either paved apron; sand drag ramps continuously',()=>{
  const d=8180;
  expect(coastPavedEdge(d,-10,half)).toBe(11);
  expect(coastPavedEdge(d,9,half)).toBeCloseTo(10.12,5);
  for(const x of [-11,-10.4,-9.5,0,9.4,10.12])expect(coastSoftSurface(d,x,half)).toBe(0);
  expect(coastSoftSurface(d,-11.3,half)).toBeGreaterThan(0);
  expect(coastSoftSurface(d,-11.3,half)).toBeLessThan(1);
  expect(coastSoftSurface(d,-13,half)).toBe(1);
  function run(x:number){
   const driver=new CoastDriver(),s=createState();
   Object.assign(s,{distance:d,lateral:x,speed:74});
   for(let n=0;n<30;n++)driver.advance(s,{steer:0,gas:true,brake:false},1/120,0,0,half,0,0,false,1,0);
   return s;
  }
  const centre=run(0),apron=run(-9.5),right=run(9.4),sand=run(-13);
  expect(apron.speed).toBe(centre.speed);expect(right.speed).toBe(centre.speed);
  expect(sand.speed).toBeLessThan(centre.speed-2);
  expect(sand.lateral).toBe(-13);
 });
});
