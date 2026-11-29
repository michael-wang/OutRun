import {expect,it} from 'vitest';
import {Raycaster,Scene,Vector3} from 'three';
import {advanceCheckpoints} from '../src/arcade/race-rules.mjs';
import onboarding from '../content/stages/coast/onboarding.json';
import {COAST_GATES,coastClock} from '../src/coast-arcade';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastBeachX} from '../src/coast-layout';
import {coastalFold,kentingCut} from '../src/coast-folds';
import {addReturnArch} from '../src/coast-return-arch';
import {COAST_SEA_LEVEL} from '../src/scenery-cross-section';
import {COASTAL_COURTS,COASTAL_FRONTAGES,type CoastalFrontage} from '../src/coast-rural-layout';
import {buildCoastalFrontage} from '../src/coast-rural-vignette';
import {coastTwilightAt} from '../src/coast-dusk';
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

it('the sea arch has an open sea-level passage and supported rock on both sides',()=>{
 const {sample}=coastWorkerRoad().track,scene=new Scene(),station=2140;
 expect(addReturnArch(scene,sample,8950,13000)).toBeUndefined();
 const arch=addReturnArch(scene,sample,2100,2200)!;
 const p=sample(station),centre=p.position.clone().addScaledVector(p.right,coastBeachX(-26,station)-45);
 const along=p.right.clone().setY(0).normalize().multiplyScalar(.96).addScaledVector(p.tangent,.29).setY(0).normalize();
 const depth=new Vector3(-along.z,0,along.x);
 arch.updateMatrixWorld();
 const through=(foot:number,height:number)=>{
  const origin=centre.clone().addScaledVector(along,foot).addScaledVector(depth,-28);
  origin.y=COAST_SEA_LEVEL+height;
  return new Raycaster(origin,depth,0,60).intersectObject(arch,false).length;
 };
 expect(through(1,3)).toBe(0);
 expect(through(1,10)).toBeGreaterThan(0);
 expect(through(-19,2)).toBeGreaterThan(0);
 expect(through(20,2)).toBeGreaterThan(0);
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

it('progresses from warm light through the harbour to blue hour and restores the grid on replay',()=>{
 const samples=[350,1250,3170,5000,7000,8950,10150].map(coastTwilightAt);
 expect(samples[0]).toBe(0);expect(samples.at(-1)).toBe(1);
 for(let i=1;i<samples.length;i++)expect(samples[i]).toBeGreaterThan(samples[i-1]);
 expect(coastTwilightAt(350)).toBe(0);
});

it('builds reproducible working and residential silhouettes and keeps the whole rotated site outside the shoulder',()=>{
 const sizes=COASTAL_FRONTAGES.map(p=>{
  const g=buildCoastalFrontage(p);g.computeBoundingBox();
  const size=g.boundingBox!.getSize(new Vector3());
  const original=Array.from(g.getAttribute('position').array);
  const repaint=buildCoastalFrontage({...p,finish:p.finish==='lime'?'brick':'lime'} as CoastalFrontage);
  expect(Array.from(repaint.getAttribute('position').array)).toEqual(original);
  expect(g.index!.count/3).toBeLessThan(950);
  g.dispose();repaint.dispose();return size;
 });
 expect(new Set(sizes.map(s=>s.toArray().map(n=>n.toFixed(2)).join(','))).size).toBe(5);
 for(const site of COASTAL_COURTS){
  const s=sizes[site.profile];
  expect(site.x-Math.hypot(s.x,s.z)*.5).toBeGreaterThan(16);
 }
});
