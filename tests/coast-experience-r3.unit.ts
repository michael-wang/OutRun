import {it,expect} from 'vitest';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastBarrierStyle,coastDriveBounds} from '../src/coast-layout';
import {CoastStoneContact} from '../src/coast-stone-contact';
import {createState} from '../src/handling';

const half=coastWorkerRoad().halfAt;

it('keeps visible continuous sea protection, low beach blocks and open ocean vistas',()=>{
 expect(coastBarrierStyle(850,-1)).toBe('rail');
 expect(coastBarrierStyle(500,-1)).toBe('rail');
 expect(coastBarrierStyle(2500,-1)).toBe('block');
 expect(coastBarrierStyle(7500,-1)).toBe('rail');
 for(const d of [495,528,3440,4800,8500,9400])
  expect(coastBarrierStyle(d,-1)).not.toBe('rock');
 expect(coastDriveBounds(850,half(850)).left).toBeCloseTo(-11.10,2);
 expect(coastDriveBounds(500,half(500)).left).toBeLessThan(-11);
 // The removed boulders must not leave ghost impacts behind the ocean view.
 const hit=new CoastStoneContact(half,1.15,2.1);
 const s=createState();s.distance=501;s.lateral=-11.2;s.speed=75;
 expect(hit.update(s,{distance:489,lateral:-11.2},.15,1)).toBeUndefined();
});
