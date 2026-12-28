import {expect,it} from 'vitest';
import {COAST_STAGE,validateCoastStage} from '../src/content/coast-stage';
import {validateAuthoredRoad,sampleAuthoredRoad} from '../src/content/authored-road';
import {createAuthoredCoastTrack} from '../src/content/authored-track';
import {coastLessonAt,validateCoastOnboarding} from '../src/content/coast-onboarding';

const road=COAST_STAGE.road,plan=COAST_STAGE.onboarding;
const identity={id:'ROAD-TRIP-10M',name:'R5a first map',sceneryAct:0};

it('P0 R5a: opening four lessons are safe, ordered and matched to the authored road',()=>{
 expect(()=>validateCoastStage(COAST_STAGE)).not.toThrow();
 expect(()=>validateCoastOnboarding(plan,road)).not.toThrow();
 expect(plan.lessons.map(l=>l.id)).toEqual(['A0','A1','A2','A3']);
 expect(plan.lessons[0].start).toBe(350);
 for(let i=1;i<plan.lessons.length;i++)
  expect(plan.lessons[i].start).toBe(plan.lessons[i-1].end);
 for(const lesson of plan.lessons){
  expect(coastLessonAt((lesson.start+lesson.end)/2)?.id).toBe(lesson.id);
 }
 expect(coastLessonAt(plan.lessons.at(-1)!.end)).toBeUndefined();
 expect(sampleAuthoredRoad(road,750).demand).toBe(0);
 expect(sampleAuthoredRoad(road,425).demand).toBe(0);
 expect(sampleAuthoredRoad(road,road.turns[0].start-10).demand).toBe(0);
 expect(sampleAuthoredRoad(road,road.turns[0].end+10).demand).toBe(0);
 expect(Math.abs(road.turns[0].steer)).toBeLessThan(Math.abs(road.turns[1].steer));
});

it('P0 R5a: banked S has two opposite, finite physical cross slopes in the shared track',()=>{
 expect(road.banks!.filter(b=>b.start<plan.lessons.at(-1)!.end)).toHaveLength(3);
 const track=createAuthoredCoastTrack(road,identity);
 for(let d=road.startDistance;d<=road.turns[0].end;d+=5)
  expect(Math.abs(track.sample(d).right.y),`opening crossfall at ${d}m`).toBeLessThan(.16);
 const entry=road.turns[0].start;
 expect(track.sample(entry-60).curvature).toBe(0);
 const left=track.sample((road.banks![1].start+road.banks![1].end)/2);
 const right=track.sample((road.banks![2].start+road.banks![2].end)/2);
 expect(left.right.y).toBeGreaterThan(.065);
 expect(right.right.y).toBeLessThan(0);
 // Limit the rise at the seaward shoulder along the approach and the vista.
 for(const [start,end,maxRise] of [[1000,1250,2],[8460,8750,2.1],[9830,10150,.75]]){
  for(let d=start;d<=end;d+=5)
   expect(-11*track.sample(d).right.y,`blocked coast at ${d}m`).toBeLessThan(maxRise);
 }
 for(let d=350;d<=4710;d+=13){
  const p=track.sample(d);
  expect(p.position.toArray().every(Number.isFinite)).toBe(true);
  expect(p.right.toArray().every(Number.isFinite)).toBe(true);
  expect(Math.abs(p.right.y)).toBeLessThan(.36);
 }
 for(const bank of road.banks!){
  for(const edge of [bank.start,bank.end]){
   const before=track.sample(edge-.05),after=track.sample(edge+.05);
   expect(Math.abs(before.right.y-after.right.y)).toBeLessThan(.015);
   expect(before.position.distanceTo(after.position)).toBeLessThan(.3);
  }
 }
});

it('P0 R5a: stage authoring rejects impossible teaching or banking configuration',()=>{
 const invalid=(alter:(s:typeof COAST_STAGE)=>void)=>{
  const data=structuredClone(COAST_STAGE);alter(data);
  expect(()=>validateCoastStage(data)).toThrow();
 };
 invalid(s=>{s.onboarding.traffic.firstCivilianDistance=800;});
 invalid(s=>{s.onboarding.traffic.nextWaveDistance=1200;});
 invalid(s=>{s.onboarding.breakdownsAfter=2500;});
 invalid(s=>{s.onboarding.lessons[1].start=s.road.turns[0].start-50;});
 invalid(s=>{const b=s.road.banks![0];b.ramp=(b.end-b.start)/2;});
 invalid(s=>{s.road.banks![0].degrees=30;});
 invalid(s=>{s.road.turns[1].rampFraction=.5;});
 invalid(s=>{s.onboarding.driftLessons[0].start=4800;});
 invalid(s=>{s.onboarding.driftLessons[1].suggestedEntryKmh=260;});
 invalid(s=>{s.onboarding.accident.distance=s.onboarding.accident.start+20;});
 invalid(s=>{s.road.turns[3].steer=0.1;});
 const broken=structuredClone(road);broken.banks![1].start=broken.banks![0].start+1;
 expect(()=>validateAuthoredRoad(broken)).toThrow();
});

it('R5b: no nonlocal early-road overlap before the new scenic rebuild',()=>{
 const track=createAuthoredCoastTrack(road,identity),stations=[];
 for(let d=350;d<=7350;d+=50){
  const p=track.sample(d).position;
  stations.push({d,x:p.x,z:p.z});
 }
 for(let i=0;i<stations.length;i++)for(let j=i+11;j<stations.length;j++){
  const a=stations[i],b=stations[j];
  expect(Math.hypot(a.x-b.x,a.z-b.z),`road self-approach at ${a.d}/${b.d}`).toBeGreaterThan(45);
 }
});
