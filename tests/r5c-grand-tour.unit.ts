import {expect,it} from 'vitest';
import * as THREE from 'three';
import {COAST_STAGE} from '../src/content/coast-stage';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastBarrierStyle,coastBarrierClearance,coastDriveBounds} from '../src/coast-layout';

const {road}=COAST_STAGE;
const rt=coastWorkerRoad(),track=rt.track;
const finish=road.startDistance+road.length;

it('R5c: the full road stays apart from other distant road sections',()=>{
 const points:Array<{d:number;position:THREE.Vector3}>=[];
 for(let d=road.startDistance;d<=finish;d+=55)points.push({d,position:track.sample(d).position});
 for(let i=0;i<points.length;i++){
  const a=points[i];
  for(let j=i+13;j<points.length;j++){
   const b=points[j];
   const space=Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z);
   expect(space,`nonlocal road clearance at ${a.d}/${b.d}`).toBeGreaterThan(75);
  }
 }
});

it('R5c: every ocean-side collision bound is backed by a visible low guardrail',()=>{
 for(let d=road.startDistance;d<=finish;d+=97){
  const style=coastBarrierStyle(d,-1);
  expect(['rail','block']).toContain(style);
  const expected=-rt.halfAt(d)-coastBarrierClearance(d,-1);
  const actual=coastDriveBounds(d,rt.halfAt(d)).left;
  expect(Math.abs(actual-expected)).toBeLessThan(.5);
 }
});
