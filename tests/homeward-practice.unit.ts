import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fitBlocks} from '../src/homeward/practice-blocks';
import {newDrive} from '../src/homeward/drive';
import {schoolDrive} from '../src/homeward/town-drive';
import {arcLength,junction,stop} from '../src/homeward/town-road';
import {atDrop,corners,drop,dropHalf,dropSpan,dropX,halfRoad,parkEnd,pickupX,plan,practicePoint,seam} from '../src/homeward/practice-road';
import {duration,interval,practiceTrip,schedule,seats,team} from '../src/homeward/practice-trip';
import {selectTouring} from '../src/touring';
import {axleSupport,playerHalf,selectCoach} from '../src/player-footprint';

describe('R1 coach',()=>{
 beforeEach(()=>{selectTouring(true);selectCoach(true);});
 afterEach(()=>{selectCoach(false);selectTouring(false);});

 it('preserves a continuous centre, tangent and room for the wheelbase through each junction',()=>{
  for(const at of [arcLength,seam,...corners.flatMap(c=>[c.from,c.to])]){
   const a=practicePoint(at-.001,0),b=practicePoint(at+.001,0);
   expect(a.distanceTo(b)).toBeCloseTo(.002,5);
   expect(Math.abs(plan(at+.001).angle-plan(at-.001).angle)).toBeLessThan(.0001);
   expect(halfRoad(at)).toBeGreaterThan(playerHalf.x*2);
  }
  expect(axleSupport()*2).toBeCloseTo(3.12);
  expect([2*playerHalf.x,2*playerHalf.z]).toEqual([1.96,5.16]);
  selectCoach(false);
  expect(playerHalf.z).toBe(1.86);
 });

 it('carries eight players plus the driver and allows time for the sliding door',()=>{
  expect(team+1).toBe(9);
  expect(new Set(seats.map(p=>p.join())).size).toBe(8);
  const d=newDrive(stop),trip=practiceTrip();
  d.m.speed=0;d.m.lateral=pickupX;
  trip.step(d,0);trip.step(d,duration-interval/2);
  expect(trip.read()).toMatchObject({phase:'boarding',riders:8});
  trip.step(d,interval);expect(trip.read().phase).toBe('aboard');
  trip.step(d,0,{t:drop,x:dropX});trip.step(d,interval/2);
  expect(trip.walkingTime()).toBeLessThan(0);
  expect(trip.read()).toMatchObject({phase:'unloading',riders:8});
  trip.step(d,duration);expect(trip.read().riders).toBe(0);
 });

 it('requires stopping beside the school, not just braking in a through lane',()=>{
  const d=newDrive(stop),r=schoolDrive(true);
  r.reset(d);
  const step=()=>r.step(d,1/120,0,1,0);
  r.step(d,.01,0,0,1);
  expect(r.trip?.read().phase).toBe('pickup');
  d.m.lateral=pickupX;d.m.speed=1;step();
  expect(r.trip?.read().phase).toBe('pickup');
  d.m.speed=0;r.step(d,.01,0,0,1);
  for(let i=0;i<360;i++)step();
  expect(r.trip?.read().riders).toBeGreaterThan(0);
  expect(r.parked).toBe(false);
  expect(d.m.speed).toBe(0);
  for(let i=0;i<Math.ceil((duration-3)*120)+3;i++)step();
  expect(r.trip?.read()).toMatchObject({phase:'aboard',riders:team});
  expect(d.m.speed).toBeGreaterThan(0);
  expect(r.finished).toBe(false);
  r.reset(newDrive(1100));
  expect(r.trip?.read()).toMatchObject({phase:'pickup',riders:0});
 });

 it('keeps the marker and the stopped-car test in agreement at the ballpark edges',()=>{
  const d=newDrive(stop),trip=practiceTrip();
  for(const s of [-1,1])for(const u of [-1,1])for(const delta of [-.001,.001]){
   const t=drop+s*(dropSpan-.001),x=dropX+u*(dropHalf+delta);
   trip.reset(true);trip.step(d,.01,{t,x});
   expect(atDrop(t,x)).toBe(delta<0);
   expect(trip.read().phase==='unloading').toBe(atDrop(t,x));
  }
 });

 it('keeps surviving towers grounded at the old footing without moving their roofs',()=>{
  const bytes=gunzipSync(readFileSync('content/homeward-d12/far.bin.gz'));
  const before=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4),far=before.slice();
  const avenue=Array.from({length:200},(_,j)=>practicePoint(810+5*j,0));
  const {lots}=fitBlocks(far,(x,z,r)=>avenue.some(p=>(x-p.x)**2+(z-p.z)**2<=(r+44)**2),()=>false);
  const towers=lots.filter(b=>b.kind==='tower');
  expect(towers.length).toBeGreaterThan(0);
  for(const b of towers){
   const i=before.findIndex((v,j)=>j%12===0&&v===0&&before[j+2]===b.x&&before[j+4]===b.z);
   expect(i).toBeGreaterThan(0);
   expect(far[i+3]-far[i+6]/2).toBeLessThan(b.y);
   expect(far[i+3]+far[i+6]/2).toBeCloseTo(before[i+3]+before[i+6]/2,4);
  }
 });

 it('counts a safe arrival only after the team has alighted and distinguishes missed stops',()=>{
  const trip=practiceTrip(),d=newDrive(stop+15);
  trip.step(d,.01);expect(trip.read().phase).toBe('missed-school');
  trip.reset(true);trip.step(d,.01,{t:drop,x:-1});
  expect(trip.read().phase).toBe('aboard');
  d.m.speed=.02;trip.step(d,.01,{t:drop,x:dropX});
  expect(trip.read().phase).toBe('aboard');
  trip.step(d,.01,{t:parkEnd+.1,x:dropX});
  expect(trip.read().phase).toBe('missed-park');
  trip.reset(true);d.m.speed=0;
  trip.step(d,.01,{t:drop,x:dropX});trip.step(d,2);
  expect(trip.finished).toBe(false);
  trip.step(d,schedule().salute-2+.1);
  expect(trip.read()).toMatchObject({phase:'unloading',riders:0,beat:'salute'});
  expect(trip.finished).toBe(false);
  trip.step(d,schedule().practice-schedule().salute);
  expect(trip.read().beat).toBe('catch');
  trip.step(d,schedule().end-schedule().practice);
  expect(trip.read()).toMatchObject({phase:'arrived',riders:0});
 });

 it('holds the door at the actual parking angle until the last rider is seated',()=>{
  const d=newDrive(stop-4),r=schoolDrive(true);
  r.reset(d);d.m.lateral=7.2;d.m.speed=12;
  for(let j=0;j<240&&!r.trip!.dwelling();j++)r.step(d,1/120,1,0,1);
  expect(r.trip!.filming).toBe(true);
  const {heading,lateral,rotation}=d.m;
  expect(Math.abs(heading)).toBeGreaterThan(.05);
  for(let j=0;j<120;j++)r.step(d,1/120,-1,1,0);
  expect(d.m).toMatchObject({heading,lateral,rotation,speed:0});
  r.reset(newDrive(1100));
  expect(r.trip!.filming).toBe(false);
 });

 it('starts a park retry on the inland road, with the team, regardless of earlier failure',()=>{
  const d=newDrive(junction),r=schoolDrive(true);
  r.reset(d);
  const p=r.localPosition()!;
  expect(r.trip?.read().riders).toBe(team);
  expect(r.ground(p.x,p.z,d.s)).toBeCloseTo(p.y,4);
  const view=r.chase(d)!;
  expect(view.road(d.s,0,p.clone()).distanceTo(p)).toBeLessThan(.001);
  for(let i=0;i<300;i++)r.step(d,1/120,0,1,0);
  expect(p.distanceTo(r.localPosition()!)).toBeCloseTo(r.inspect().distance,1);
 });
});
