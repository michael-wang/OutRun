import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {ArcadeChaseFeel} from '../src/arcade/chase-feel';
describe('arcade chase presentation',()=>{
 it('moves the foreground while preserving the chosen world look ray instead of centring on the car',()=>{
  const feel=new ArcadeChaseFeel();
  for(let i=0;i<75;i++){
   feel.begin(600+i/2,0);
   feel.consider('lead',650+i/2,1);
   feel.consider('next',680+i/2,8);
   feel.step(82,i>65?.35:0,1/60);
  }
  expect(feel.target.id).toBe('lead');
  expect(feel.target.weight).toBeGreaterThan(.99);
  expect(Math.abs(feel.motion.side)).toBeGreaterThan(.10);
  expect(Math.abs(feel.motion.side)).toBeLessThan(.38);
  const cam=new PerspectiveCamera(56,1.6,.2,200);
  cam.position.set(0,2.75,0);
  const ahead=new Vector3(0,1,-33),actor=new Vector3(6,1,-50),roadEdge=new Vector3(3,0,-8);
  cam.lookAt(ahead);cam.updateMatrixWorld();
  const before=actor.clone().project(cam),road=roadEdge.clone().project(cam);
  feel.apply(cam,ahead,actor,new Vector3(1,0,0));cam.updateMatrixWorld();
  const after=actor.clone().project(cam),movedRoad=roadEdge.clone().project(cam);
  expect(Math.abs(before.x)).toBeGreaterThan(.10);
  expect(Math.hypot(before.x-after.x,before.y-after.y)).toBeLessThan(.0015);
  expect(Math.hypot(road.x-movedRoad.x,road.y-movedRoad.y)).toBeGreaterThan(.01);
 });
 it('uses steering for pan, with only a modest gain change at driving speeds',()=>{
  const sample=(speed:number,steer:number)=>{
   const feel=new ArcadeChaseFeel();feel.begin(700,0);
   for(let i=0;i<8;i++)feel.step(speed,steer,1/60);
   return feel.motion.side;
  };
  const atCruise=sample(50,.35),atCap=sample(83,.35);
  expect(sample(0,.35)).toBe(0);expect(sample(83,0)).toBe(0);
  expect(atCruise).toBeGreaterThan(atCap*.50);expect(atCruise).toBeLessThan(atCap*.60);
  expect(sample(30,.35)).toBeLessThan(atCap*.13);
  expect(sample(83,-.35)).toBeCloseTo(-atCap);
 });
 it('keeps chassis motion separate, bounds a collision kick and respects reduced motion',()=>{
  const feel=new ArcadeChaseFeel();
  feel.begin(803,0);feel.step(16,0,.016);
  expect(Math.abs(feel.motion.bodyY)).toBe(0);
  let last=0,crossings=0,peak=0;
  for(let d=800;d<=1000;d++){
   feel.begin(d,0);feel.step(83,0,1/60);
   const y=feel.motion.bodyY;
   if(y*last<0)crossings++;last=y;peak=Math.max(peak,Math.abs(y));
   expect(Math.abs(y)).toBeLessThan(.0115);
   expect(Math.abs(feel.motion.bodyPitch)).toBeLessThan(.0019);
   expect(Math.abs(feel.motion.up)).toBeLessThan(.0121);
  }
  expect(peak).toBeGreaterThan(.007);expect(crossings).toBeGreaterThan(48);
  feel.kick(.8,-1);feel.step(55,0,.016);
  expect(feel.motion.shock).toBeGreaterThan(.7);
  expect(Math.abs(feel.motion.roll)).toBeLessThan(.03);
  for(let i=0;i<50;i++)feel.step(55,0,.016);
  expect(feel.motion.shock).toBe(0);
  feel.step(80,1,.016,false);
  expect(Object.values(feel.motion)).toEqual([0,0,0,0,0,0]);
 });
});
