import {describe,expect,it} from 'vitest';
import {playerHalf,playerProjectedHalfWidth} from '../src/player-footprint';
import {selectTouring} from '../src/touring';
import {newDrive,tick} from '../src/homeward/drive';
import {driveCivilian,driverState} from '../src/homeward/road-users';
import {point,sample} from '../src/homeward/route';
import {schoolDrive} from '../src/homeward/town-drive';
import {approachLeft,arcLength,bend,block,boulevard,centre,ground,guideStart,junction,parking,project,routePoint,start,stop,stopLane,streetHalf,turnStart} from '../src/homeward/town-road';

const dt=1/120;
function trial(at=turnStart-8,speed=100,x=3){
 const d=newDrive(at),r=schoolDrive();d.m.speed=speed/3.6;d.m.lateral=x;r.reset(d);
 let jump=0,distance=0;
 function step(axis=0,gas=0,brake=0,traffic?:()=>void){
  const yaw=()=>d.m.heading+d.m.rotation+sample(d.s).h,before=yaw();
  distance=Math.max(distance,r.step(d,dt,axis,gas,brake,traffic));
  jump=Math.max(jump,Math.abs(yaw()-before));
 }
 return {d,r,step,t:()=>r.inspect().car?.t??d.s-turnStart,
  verify(){expect(jump).toBeLessThan(.05);expect(distance).toBeLessThan(.45);}};
}

describe('R0 school turn from the boulevard',()=>{
 it('uses the selected chassis for the virtual rail even when the route was loaded first',()=>{
  const {d,step}=trial(turnStart,0,centre-streetHalf+1.2);
  selectTouring(true);
  try{
   step();
   expect(d.impacts).toBe(0);
   expect(d.m.lateral).toBeCloseTo(centre-streetHalf+1.2,4);
  }finally{selectTouring(false);}
  const swallow=trial(turnStart,0,centre-streetHalf+1.2);
  swallow.step();expect(swallow.d.impact?.kind).toBe('rail');
 });

 it('takes Mandarin through the bend and stops in town with its ordinary touring brakes',()=>{
  selectTouring(true);
  try{
   const {d,r,step,t,verify}=trial(turnStart-8,85);
   let turning=0,braking=false;
   for(let i=0;i<2000&&!r.finished;i++){
    const u=r.inspect().car?.u??0;
    if(u>parking-d.m.speed**2/35)braking=true;
    step(t()>=3&&turning++<240?1:0,!braking&&t()>55&&u<75?1:0,braking?1:0);
   }
   expect(d.impacts).toBe(0);expect(d.m.speed).toBe(0);
   expect(r.finished).toBe(true);expect(r.intoStreet).toBeGreaterThan(90);verify();
  }finally{selectTouring(false);}
 });

 it('joins both tangents and keeps the car, road surface and traffic in one place',()=>{
  for(const x of [-streetHalf,0,streetHalf]){
   expect(routePoint(0,x).distanceTo(point(turnStart,centre+x))).toBeLessThan(.001);
   expect(bend(0,x).angle).toBeCloseTo(bend(-.001,x).angle,5);
   expect(bend(arcLength-.001,x).angle).toBeCloseTo(Math.PI/2,4);
   for(let t=0;t<140;t+=.5){
    const p=routePoint(t,x),{u,v}=block(p.x,p.z),q=project(u,v);
    expect(q.t).toBeCloseTo(t,6);expect(q.x).toBeCloseTo(x,6);
    const ref=boulevard(u,v),pose=point(ref.s,ref.x);
    pose.y=ground(pose.x,pose.z,ref.s);
    expect(p.distanceTo(pose)).toBeLessThan(.001);
    expect(Math.abs(p.y-routePoint(t+.5,x).y)).toBeLessThan(.08);
   }
  }
  expect(approachLeft(turnStart)).toBe(centre-streetHalf);
 });

 it('uses the original start and motion until the approach, including a short restart',()=>{
  for(const at of [start,1640]){
   const {d,step}=trial(at,0,0),ref=newDrive(at);
   for(let i=0;i<3000&&ref.s<Math.max(at+15,guideStart);i++){step(0,1);tick(ref,dt,0,1,0);}
   expect(d).toEqual(ref);
  }
 });

 it('can wait on the through lane, relaunch, then reset without a retained stop',()=>{
  const {d,r,step}=trial(stop,0,stopLane);
  for(let i=0;i<8401;i++)step(0,0,1);
  expect(r.parked).toBe(true);expect(d.elapsed).toBeGreaterThan(70);
  for(let i=0;i<180;i++)step(0,1);
  expect(d.s).toBeGreaterThan(stop+5);
  r.reset(newDrive(start));
  expect(r.inspect()).toMatchObject({distance:0,parked:false,done:false,car:undefined});
 });

 it('steers through the bend without a scrape and stops in the street',()=>{
  const {d,r,step,t,verify}=trial();
  let turning=0,braking=false;
  for(let i=0;i<2000&&!r.finished;i++){
   const u=r.inspect().car?.u??0;
   if(u>parking-d.m.speed**2/51)braking=true;
   step(t()>=-7&&turning++<192?1:0,!braking&&t()>55&&u<75?1:0,braking?1:0);
  }
  expect(d.impacts).toBe(0);expect(d.m.speed).toBe(0);
  expect(r.finished).toBe(true);expect(r.intoStreet).toBeGreaterThan(90);
  expect(Math.abs(d.s-junction)).toBeLessThan(6);expect(r.inspect().distance).toBeGreaterThan(120);
  verify();
 });

 it('scrubs speed on the outer rail without locking the steering',()=>{
  const {d,r,step,t,verify}=trial();
  for(let i=0;i<300&&d.impacts===0;i++)step();
  expect(d.impact?.kind).toBe('rail');
  const speed=d.m.speed;
  for(let i=0;i<48;i++)step();
  expect(d.m.speed).toBeLessThan(speed);
  const x=r.inspect().car!.x;
  for(let i=0;i<120;i++)step(1,1);
  expect(r.inspect().car!.x).toBeGreaterThan(x+.5);
  for(let i=0;i<600&&t()<arcLength;i++)step(0,1);
  expect(r.inStreet).toBe(true);verify();
 });

 it('holds position and body angle at rest mid-turn and resumes',()=>{
  const {d,r,step,t,verify}=trial();
  let turning=0;
  for(let i=0;i<500&&d.m.speed>0;i++)step(t()>=-7&&turning++<188?1:0,0,t()>=7?1:0);
  const parked=r.inspect().car!,rotation=d.m.rotation;
  expect(d.m.speed).toBe(0);expect(t()).toBeGreaterThan(7);expect(r.inStreet).toBe(false);
  for(let i=0;i<180;i++)step(0,0,1);
  expect(r.inspect().car).toEqual(parked);expect(d.m.rotation).toBe(rotation);
  for(let i=0;i<1400&&!r.finished;i++)step(0,1);
  expect(r.finished).toBe(true);verify();
 });

 it('yields between the outer rail and a passing bus without snapping or overlapping',()=>{
  const {d,r,step,verify}=trial(turnStart-8,150,0),{m}=d;
  const bus={at:1550,d:7.2,type:'bus',v:19,s:turnStart-2,x:4,halfX:1.26,halfZ:5.2,touchingPlayer:false,...driverState(19)};
  const width=()=>playerProjectedHalfWidth(m.heading+m.rotation);
  let touched=false;
  for(let i=0;i<1200&&!r.inStreet;i++){
   step(0,1,0,()=>{
    driveCivilian(bus,[bus,{s:d.s,x:m.lateral,speed:m.speed,vx:m.sideSpeed,halfX:width(),halfZ:playerHalf.z}],d.elapsed,dt);
    if(r.contact(d,bus,'bus')==='side')touched=true;
   });
   if(Math.abs(bus.s-d.s)<playerHalf.z+bus.halfZ)expect(Math.abs(bus.x-m.lateral)).toBeGreaterThanOrEqual(width()+bus.halfX);
  }
  expect(touched).toBe(true);expect(bus.s).toBeGreaterThan(junction);expect(r.inStreet).toBe(true);verify();
 });
});
