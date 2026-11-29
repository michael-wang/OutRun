import {describe,expect,it} from 'vitest';
import {RivalRace,coastDuelEntries} from '../src/rival-race';

const race=()=>new RivalRace(10150,()=>({curvature:0,grade:0,half:8}),()=>[],coastDuelEntries,true);
const body=(distance:number)=>({distance,lateral:0,speed:0});
describe('Coast solo pursuit',()=>{
 it('places exactly one rolling opponent in an adjacent lane at the starting line',()=>{
  const r=race();r.reset(350);
  const [first]=r.rivals;
  expect(r.rivals).toHaveLength(1);
  expect(first.entry.id).toBe('RIVAL 1');
  expect(r.encounters).toEqual({next:1,passed:[],escaped:[],active:'RIVAL 1'});
  expect(first.distance).toBeGreaterThan(368);
  expect(first.distance).toBeLessThan(390);
  expect(Math.abs(first.lateral)).toBeGreaterThan(2.5);
  expect(first.speed).toBeGreaterThan(0);
  expect(r.time).toBe(0);
  const start=first.distance;
  for(let i=0;i<120;i++)expect(r.step(1/120,body(350),body(350))).toBeUndefined();
  expect(first.distance).toBeGreaterThan(start);
  expect(r.rivals).toEqual([first]);
  r.reset(350);
  expect(r.rivals.map(o=>o.entry.id)).toEqual(['RIVAL 1']);
  expect(r.rivals[0].distance).toBe(start);
 });

 it('preserves the distance-triggered encounters when seeking away from the race start',()=>{
  const r=race();r.reset(350);
  r.reset(600);
  for(let i=0;i<2400;i++)r.step(1/60,body(600),body(600));
  expect(r.time).toBeGreaterThan(39);expect(r.rivals).toHaveLength(0);
  r.step(1/60,body(650),body(649));const first=r.rivals[0];
  expect(first.entry.id).toBe('RIVAL 1');expect(first.distance).toBeGreaterThan(850);
  r.step(1/60,body(first.distance+9),body(first.distance+8));
  expect(r.encounters.passed).toEqual(['RIVAL 1']);expect(r.rivals).toHaveLength(1);
  const resume=race();resume.reset(350);resume.restore(r.snapshot());
  expect(resume.encounters).toEqual(r.encounters);
  resume.step(1/60,body(2870),body(2869));
  expect(resume.rivals.map(car=>car.entry.id)).toEqual(['RIVAL 2']);
  expect(resume.encounters.passed).toEqual(['RIVAL 1']);
  resume.reset(350);expect(resume.encounters).toEqual({next:1,passed:[],escaped:[],active:'RIVAL 1'});
 });

});
