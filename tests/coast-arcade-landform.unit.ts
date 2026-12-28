import {expect,it} from 'vitest';
import {advanceCheckpoints} from '../src/arcade/race-rules.mjs';
import onboarding from '../content/stages/coast/onboarding.json';
import {COAST_GATES,coastClock} from '../src/coast-arcade';
import {coastalFold,kentingCut} from '../src/coast-folds';
import {GuardrailContact} from '../src/guardrail-contact';
import {createState} from '../src/handling';

it('handles an exact Coast deadline and caps rewards across seven rivals and recovery',()=>{
 const opponents=Array.from({length:7},(_,i)=>({id:'car-'+i,from:1220,to:1222}));
 const clock=coastClock(350,350);
 expect(COAST_GATES[0].at).toBeGreaterThan(Math.max(...onboarding.driftLessons.map(lesson=>lesson.end)));
 const first=advanceCheckpoints(clock,2819,2821,64,66,opponents);
 expect(first).toMatchObject({kind:'gate',time:65,rank:1,bonus:4});
 expect(clock.deadline).toBe(94);
 const saved={next:clock.next,deadline:clock.deadline,won:[...clock.won].map(String)};
 const restored=coastClock(3000,350,68,saved);
 expect(restored.awards).toBe(4);
 expect(advanceCheckpoints(restored,2819,2821,68,69,opponents)).toBeUndefined();
 expect(advanceCheckpoints(restored,3669,3671,72,74,opponents)).toMatchObject({kind:'gate',bonus:0});
 const late=coastClock(350,350);
 expect(advanceCheckpoints(late,2819,2821,64.02,66.02,opponents)?.kind).toBe('timeout');
 expect(late.events).toHaveLength(0);
});

it('starts bookmarks in the right sector and preserves the final 9.8 km finish',()=>{
 expect(COAST_GATES.at(-1)!.at-350).toBe(9800);
 expect(coastClock(8910,350)).toMatchObject({next:4,deadline:8});
 expect(coastClock(8950,350)).toMatchObject({next:5,deadline:32});
 const restored=coastClock(2800,350,58,{next:1,deadline:9999,won:[]});
 expect(restored.deadline).toBeLessThan(58+41);
});

it('keeps the asphalt, drainage, beach and farm flats out of the local folds',()=>{
 for(const d of [1100,1650,3180,5900,7300,9690,10150])
  for(const x of [12,43,89,159])expect(coastalFold(x,d)).toBe(0);
 expect(kentingCut(41,4523,true)).toBeGreaterThan(.3);
 expect(kentingCut(16,4523)).toBe(0);
 expect(kentingCut(132,4523)).toBe(0);
 for(const d of [700,1940,2620,4110,8660]){
  expect([53,82,108,124].some(x=>coastalFold(x,d)>4)).toBe(true);
  for(const x of [-86,-18,0,12,16,310]){
   expect(coastalFold(x,d)).toBe(0);
   expect(coastalFold(x,d,true)).toBe(0);
  }
 }
});

it('a hard Coast barrier approach loses more speed than a brush and continuous contact is latched',()=>{
 const hit=(offset:number,heading:number)=>{
  const rail=new GuardrailContact(.8,1.6,()=>({left:-9,right:9})),state=createState();
  Object.assign(state,{distance:8500,lateral:8.6,speed:65,heading});
  rail.update(state,8499,8.6-offset,1/60,true);
  const after=state.speed;
  state.lateral=8.62;
  rail.update(state,8500,8.55,1/60,true);
  expect(rail.impacts).toBe(1);expect(state.speed).toBe(after);
  return 65-after;
 };
 expect(hit(.4,.42)).toBeGreaterThan(hit(.03,.03)*3);
});
