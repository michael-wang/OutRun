import {it,expect} from 'vitest';
import {createState} from '../src/handling';
import {CoastStoneContact} from '../src/coast-stone-contact';
import {coastBarrierStyle,coastBarrierStoneAt} from '../src/coast-layout';

const half=()=>8.75;

it('uses the same physical concrete-stone slots as the visible right-side resort blocks',()=>{
 const slot=852,stone=coastBarrierStoneAt(slot,1);
 expect(coastBarrierStyle(slot,1)).toBe('block');
 expect(stone.d).toBeGreaterThan(850);
 expect(stone.d).toBeLessThan(854);
 const detector=new CoastStoneContact(half,1.15,2.1);
 const car=createState();car.distance=stone.d+6;car.lateral=8.7;car.speed=83;car.lateralRate=3;
 const hit=detector.update(car,{distance:stone.d-6,lateral:8.7},.12,1);
 expect(hit?.slot).toBe(slot);
 expect(hit?.lateral).toBeCloseTo(9.8,7);
 expect(hit?.distance).toBeCloseTo(stone.d,8);
 expect(car.speed).toBeLessThan(75);
 expect(car.lateral).toBeLessThan(8.7);
 expect(car.lateralRate).toBeLessThanOrEqual(0);
 expect(detector.inspect().impacts).toBe(1);
 const replay=detector.update(car,{distance:stone.d-6,lateral:8.7},.12,1.12);
 expect(replay).toBeUndefined(); // one contact episode, not repeated braking
 expect(detector.inspect().impacts).toBe(1);
 detector.reset();expect(detector.inspect().impacts).toBe(0);
});

it('never hits where a stone does not physically exist, or before that scenery is drawn',()=>{
 const stone=coastBarrierStoneAt(852,1);
 const car=()=>{const s=createState();s.distance=stone.d+6;s.lateral=8.7;s.speed=70;return s;};
 const notReady=new CoastStoneContact(half,1.15,2.1,()=>false);
 expect(notReady.update(car(),{distance:stone.d-6,lateral:8.7},.12,1)).toBeUndefined();
 const ready=new CoastStoneContact(half,1.15,2.1);
 const inLane=car();inLane.lateral=7;
 expect(ready.update(inLane,{distance:stone.d-6,lateral:7},.12,1)).toBeUndefined();
 for(const d of [3990,8700]){
  const safelyOvertaking=car();safelyOvertaking.distance=d+6;
  expect(coastBarrierStyle(d,1)).toBe('none');
  expect(ready.update(safelyOvertaking,{distance:d-6,lateral:8.7},.12,2)).toBeUndefined();
 }
});
