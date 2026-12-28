import {it,expect} from 'vitest';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastBarrierClearance,coastDriveBounds} from '../src/coast-layout';
import {COAST_DRAIN_X} from '../src/coast-roadside-layout';
import {GuardrailContact} from '../src/guardrail-contact';
import {createState} from '../src/handling';

const half=coastWorkerRoad().halfAt;
it('keeps the car fully on asphalt on BOTH sides, matching guardrail and stone positions',()=>{
 for(const [d,side] of [[850,-1],[500,-1],[2500,-1],[3990,1],[8550,1]] as const){
  const bounds=coastDriveBounds(d,half(d));
  expect(bounds.left).toBeLessThanOrEqual(-10.95);
  expect(bounds.right).toBeLessThanOrEqual(COAST_DRAIN_X.leftLip+.07);
  const contact=new GuardrailContact(1.15,2.1,x=>coastDriveBounds(x,half(x)));
  const state=createState();state.distance=d;state.speed=60;
  state.lateral=side<0?-13:13;
  const impact=contact.update(state,d-0.5,state.lateral-side*.5,.016,true);
  expect(impact).toBeGreaterThan(0);
  expect(state.lateral).toBeGreaterThanOrEqual(bounds.left+1.15-.1);
  expect(state.lateral).toBeLessThanOrEqual(bounds.right-1.15+.1);
  expect(contact.inspect().impacts).toBe(1);
 }
 const beach=coastDriveBounds(2500,8.75);
 expect(beach.left).toBeCloseTo(-8.75-coastBarrierClearance(2500,-1)-.38);
 const metal=coastDriveBounds(500,8.75);
 expect(metal.left).toBeCloseTo(-8.75-coastBarrierClearance(500,-1)+.05);
 const rightStone=coastDriveBounds(850,8.75);
 expect(rightStone.right).toBeGreaterThan(COAST_DRAIN_X.outerRoad);
});
