import {describe,expect,it,vi} from 'vitest';
import {starts,stationLabel} from '../src/practice-menu';
import {stages} from '../src/racing-stages';
import road from '../content/stages/coast/road.json';
import {length} from '../src/city/route.mjs';
import {FINISH,gates as ridgeGates} from '../src/mountain/canyon-road';
import {finish,gates} from '../src/homeward/route';

describe('development stage starts',()=>{
 it('matches the menu distances to the four driving lines in the shipped profile',async()=>{
  vi.stubGlobal('location',{search:''});
  try{
   vi.resetModules();
   const ridge=await import('../src/mountain/canyon-road');
   expect(ridge.integration).toBeTruthy();
   const lengths={coast:road.length,city:length,canyon:ridge.FINISH,homeward:finish};
   for(const stage of stages)expect(stage.metres).toBe(Math.round(lengths[stage.id]));
  }finally{vi.unstubAllGlobals();}
 });
 const end={coast:road.startDistance+road.length,city:length,canyon:FINISH,homeward:finish};
 for(const {id} of stages)it(id+' has a full course, then unique stops in driving order',()=>{
  const points=starts[id];
  expect(points.length).toBeGreaterThan(1);
  expect(points[0].at).toBe(id==='coast'?road.startDistance:0);
  expect(stationLabel(id,points[0])).toMatch(/^全程　.+　0\.00 km$/);
  for(const [i,p] of points.entries()){
   expect(p.name).toBeTruthy();
   expect(p.at).toBeLessThan(end[id]);
   if(i)expect(p.at).toBeGreaterThan(points[i-1].at);
  }
 });
 it('uses driven kilometres rather than run-in distance or world Z',()=>{
  expect(stationLabel('coast',starts.coast[1])).toBe('斜層岩鼻　0.90 km');
  expect(starts.canyon.slice(1).map(p=>p.at)).toEqual(ridgeGates.slice(0,-1).map(g=>g.at));
 });
 it('keeps the Homeward approaches and its extra landmarks',()=>{
  expect(starts.homeward.map(p=>p.at)).toEqual([...gates,2220,4370,5420,9870,14100].sort((a,b)=>a-b));
 });
});
