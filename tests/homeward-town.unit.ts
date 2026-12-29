import {describe,expect,it} from 'vitest';
import {Vector3} from 'three';
import {newDrive} from '../src/homeward/drive';
import {point,sample} from '../src/homeward/route';
import {schoolDrive} from '../src/homeward/town-drive';
import {block,boulevard,clearance,deck,ground,junction,lane,parking,start,stop,worldPoint} from '../src/homeward/town-road';

const dt=1/120;
function trial(at=1640,speed=0){
 const d=newDrive(at),r=schoolDrive();r.reset(d);d.m.speed=speed/3.6;
 let min=Infinity,jump=0;
 function step(axis=0,gas=0,brake=0){
  const before=d.m.heading+sample(d.s).h;
  r.step(d,dt,axis,gas,brake);
  const q=r.inspect().car;
  if(q)min=Math.min(min,clearance(q,1.224,2.432).gap);
  jump=Math.max(jump,Math.abs(d.m.heading+sample(d.s).h-before));
  return q;
 }
 return {d,r,step,verify(){
  expect(min).toBeGreaterThanOrEqual(0);
  expect(jump).toBeLessThan(.05);
 }};
}

describe('R0 local school trip',()=>{
 it('keeps the real car centre, pavement and mainline projection together on both arms',()=>{
  for(const v of [-4,0,3])for(let u=20;u<=135;u+=.5){
   const p=worldPoint(u,v),ref=boulevard(u,v),position=point(ref.s,ref.x);
   position.y=ground(position.x,position.z,ref.s);
   expect(p.distanceTo(position)).toBeLessThan(.001);
   expect(Math.abs(deck(u+.5)-deck(u-.5))).toBeLessThan(.14);
  }
  const p=point(stop,lane);
  expect(ground(p.x,p.z,stop)).toBeCloseTo(p.y+.016,5);
 });

 it('can wait at the stop beyond a race deadline and relaunch, then reset without a retained stop',()=>{
  const {d,r,step}=trial(start);
  for(let i=0;i<6000&&d.s<stop-8;i++)step(0,d.m.speed<19?1:0);
  for(let i=0;i<7200;i++)step(0,0,1);
  expect(r.parked).toBe(true);
  expect(d.elapsed).toBeGreaterThan(70);expect(d.m.speed).toBe(0);
  for(let i=0;i<180;i++)step(0,1);
  expect(d.s).toBeGreaterThan(stop+5);
  r.reset(newDrive(start));
  expect(r.inspect()).toMatchObject({distance:0,parked:false,done:false,car:undefined});
 });

 it.each([0,.35])('a %s second tap cannot turn the car via the opposite kerb',seconds=>{
  const {d,r,step,verify}=trial();
  let first=Infinity;
  for(let i=0;i<1600&&!r.finished;i++){
   if(d.s>1733)first=Math.min(i,first);
   step(i>=first&&i-first<120*seconds?1:0,d.s<1680||d.s>1730?1:0);
  }
  expect(r.missed).toBe(true);expect(r.intoStreet).toBe(0);verify();
 });

 it('slides past the approach seam even while held against the divider or outer edge',()=>{
  for(const dir of [-1,1]){
   const {d,r,step,verify}=trial();
   for(let i=0;i<2000&&!r.finished;i++)step(d.s>1700?dir:0,1);
   expect(d.s).toBeGreaterThan(junction);expect(d.impacts).toBeGreaterThan(0);verify();
  }
 });

 it('does not rotate at rest in the intersection',()=>{
  const {d,r,step}=trial(1726,40);
  for(let i=0;i<500&&d.s<1748;i++)step();
  for(let i=0;i<130;i++)step(i<60?1:0,0,i>=24?1:0);
  const parked=r.inspect().car!;
  expect(d.m.speed).toBe(0);expect(parked.yaw).toBeGreaterThan(.4);
  for(let i=0;i<300;i++)step(0,0,1);
  expect(r.inspect().car).toEqual(parked);
 });

 it.each([58,78])('can steer into the block from %i km/h and correct speed with the brake',speed=>{
  const {r,d,step,verify}=trial(1726,speed);
  let turning=0,stopped=false;
  for(let i=0;i<2400&&!r.finished;i++){
   const q=r.inspect().car,u=q?.u??0;
   if(q&&q.v>=(speed>70?-14.8:-10.5))turning++;
   const steer=turning&&q!.yaw<1.43&&u<26?1:0;
   const correct=speed>70&&turning>30&&u<24&&d.m.speed>15;
   if(u>parking-d.m.speed**2/51)stopped=true;
   step(steer,!stopped&&u>26&&u<70?1:0,correct||stopped?1:0);
  }
  expect(r.finished).toBe(true);expect(r.missed).toBe(false);expect(d.m.speed).toBe(0);
  expect(r.intoStreet).toBeGreaterThan(90);expect(r.distance).toBeGreaterThan(120);
  expect(Math.abs(d.s-junction)).toBeLessThan(6);expect(d.impacts).toBe(0);verify();
  const pos=point(d.s,d.m.lateral),p=block(pos.x,pos.z);
  expect(p.u).toBeCloseTo(r.inspect().car!.u,3);
 });

 it('keeps the phone eye clear of the low projecting school shelter fascia',()=>{
  const {r,d}=trial(stop+4);
  d.m.lateral=13.73;
  const eye=r.chase(d,dt).road(d.s-8.19,(d.m.lateral-lane)*.95,new Vector3());
  expect(eye.distanceTo(point(d.s-8.19,lane))).toBeLessThan(.4);
 });
});
