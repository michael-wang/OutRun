import {afterEach,describe,expect,it,vi} from 'vitest';
import {newRace,restoreRace,saveRace,raceStep,type Race} from '../src/wild-ridge-h1/race-session';
import {advanceFleet,driverYaw,lane,newDriver,roster} from '../src/wild-ridge-h1/traffic';
import {rivalHalf} from '../src/homeward/rival';
import {resolveTraffic} from '../src/wild-ridge-h1/contact';
import {ridgeArrival,rollToStop} from '../src/wild-ridge-h1/finish';
import {finish,fordBed,point,rim,sample,starts} from '../src/wild-ridge-h1/route';
import {raceGates} from '../src/wild-ridge-h1/stages';
import {selectTouring} from '../src/touring';
import {sweptVehicleContact} from '../src/traffic-impact';
import {playerHalf} from '../src/player-footprint';
import {pilot,racingPilot} from './wild-ridge-h1.pilot.mjs';
import {isSharp,turns} from '../src/wild-ridge-h1/route';

const K=Array.from({length:12200},(_,i)=>sample(i).k);
const fast=racingPilot(turns,isSharp);
const dt=1/120,hud={show:()=>{}},cue=()=>{};
const snapshot=(r:Race)=>JSON.parse(JSON.stringify(saveRace(r)));
function step(r:Race,control=pilot){
 const {axis,gas,brake}=control(r.drive.s,r.drive.m,K);
 return raceStep(r,dt,axis,gas,brake,hud,cue);
}
afterEach(()=>selectTouring(false));

describe('12 km Wild Ridge race',()=>{
 it('uses the Homeward GT footprint for every duel',()=>{
  const rivals=roster.map((_,i)=>newDriver(i)).filter(a=>a.rival);
  expect(rivals).toHaveLength(3);
  for(const a of rivals)expect([a.halfX,a.halfZ]).toEqual([rivalHalf.x,rivalHalf.z]);
 });
 it('warns before a close pass even after yielding, but not on a safe line or a bicycle',()=>{
  for(const [id,x,shouldWarn] of [[2,-3.5,true],[6,-5,true],[12,-5,true],[6,2,false],[4,-6,false]] as const){
   const d=newRace().drive,a=newDriver(id),f={next:roster.length,cars:[a],decision:0};
   d.m.speed=65;d.m.lateral=x;d.s=a.s-150;
   a.x-=1.2;
   advanceFleet(f,d,dt,false);
   expect(a.hornAt).toBeUndefined();
   d.s=a.s-32;d.elapsed=1.6;
   advanceFleet(f,d,dt,false);
   expect(a.hornAt).toBe(shouldWarn?1.6:undefined);
   d.elapsed+=.1;d.s+=6.5;
   advanceFleet(f,d,dt,false);
   expect(a.hornAt).toBe(shouldWarn?1.6:undefined);
  }
 });
 it('keeps oncoming traffic in lane until a head-on impact is imminent',()=>{
  for(const tour of [false,true]){
   selectTouring(tour);
   const encounter=(gap:number,sideSpeed=0,offset=0,blocked=false)=>{
    const d=newRace().drive,a=newDriver(2),f={next:roster.length,cars:[a],decision:0};
    d.m.speed=tour?32:80;d.m.lateral=a.x+offset;d.m.sideSpeed=sideSpeed;d.s=a.s-gap;d.elapsed=1;
    const sides=[-3,3].map(dx=>({s:a.s,x:a.x+dx,halfX:1,halfZ:2,speed:0,avoid:true}));
    advanceFleet(f,d,dt,tour,blocked?sides:undefined);
    return a;
   };
   const near=tour?30:46;
   for(const a of [encounter(150),encounter(58),encounter(near,9),encounter(near,-6,3)]){
    expect([a.line,a.vx,a.target]).toEqual([1,0,a.cruise]);
   }
   expect(encounter(near).vx).toBeLessThan(0);
   const boxed=encounter(near,0,0,true);
   expect(boxed.braking).toBe(true);expect(boxed.vx).toBe(0);
  }
 });
 it('uses the same painted lanes for two-way traffic through both tapers',()=>{
  for(const a of [newDriver(17),newDriver(18)]){
   for(let s=8300;s<9620;s+=5){
    const x=lane(a,s);
    expect(Math.abs(x)+a.halfX).toBeLessThan(rim(s,a.dir));
    expect(Math.abs(lane(a,s+5)-x)).toBeLessThan(.36);
   }
   expect(lane(a,8990)).toBe(a.dir*2);
  }
 });
 it('covers all practice grids including the short standing starts',()=>{
  for(const [s] of starts){
   const race=newRace(s),d=race.drive;
   expect(d.m.speed).toBe(0);
   const next=d.clock.next;
   for(let i=0;i<120*55&&d.clock.next===next&&d.clock.outcome==='racing';i++)step(race);
   expect(d.clock.next,'start '+s).toBe(next+1);
   if(s)expect(restoreRace(snapshot(race),d.elapsed)).toBeUndefined();
  }
 });
 it.each([false,true])('reaches all five gates and the finish, touring=%s',tour=>{
  selectTouring(tour);
  const r=newRace(),d=r.drive,control=tour?pilot:fast;
  const signs=new Set<number>(),kinds=new Set<string>();
  const climbing=new Set<number>(),oncoming=new Set<string>();
  let unsafe=0;
  for(let i=0;i<120*355&&d.clock.outcome==='racing';i++){
   step(r,control);
   if(i%10)continue;
   for(const a of r.fleet.cars){
    if(Math.abs(a.s-d.s)<120){signs.add(a.dir);kinds.add(a.rival?'rival':a.kind);}
    if(a.s>=d.s&&a.s-d.s<45){
     if(a.dir<0)oncoming.add(a.kind);
     if(a.kind==='bus'&&a.speed>5&&a.speed<=11&&sample(a.s).g*a.dir>.04)climbing.add(a.id);
    }
    if((a.s>fordBed[0]&&a.s<fordBed[1])||Math.abs(a.x)+a.halfX>rim(a.s,a.dir))unsafe++;
   }
  }
  expect(unsafe).toBe(0);expect(signs.size).toBe(2);
  expect(oncoming).toEqual(new Set(['car','bus','bicycle','motorcycle']));
  expect(climbing.size).toBe(3);
  expect(kinds.has('bicycle')&&kinds.has('motorcycle')&&kinds.has('car')).toBe(true);
  expect(kinds.has('rival')).toBe(!tour);
  expect(d.clock.events.map(e=>e.at)).toEqual(raceGates.map(g=>g.at));
  expect(d.clock.awards).toBe(tour?0:4);expect(d.s).toBe(finish);
  expect(d.clock.outcome).toBe('finish');
 });
 it('restores motion, AI and awards deterministically, rejects old or corrupted slots',()=>{
  const r=newRace();
  while(r.drive.s<2400&&r.drive.elapsed<45)step(r);
  const saved=snapshot(r),elapsed=r.drive.elapsed;
  expect(saved.clock.awards).toBe(2);
  expect(restoreRace({v:1},elapsed)).toBeUndefined();
  for(const bad of [
   {...saved,clock:{...saved.clock,deadline:298}},
   {...saved,clock:{...saved.clock,won:[19]}},
   {...saved,fleet:{...saved.fleet,cars:[],next:roster.length}},
   {...saved,player:{...saved.player,gear:{}}},
  ])expect(restoreRace(bad,elapsed)).toBeUndefined();
  const replay=restoreRace(saved,elapsed)!;
  for(let i=0;i<120*12;i++){step(r);step(replay);}
  expect(snapshot(replay)).toEqual(snapshot(r));
 });
 it('stops exactly at the deadline and freezes the result',()=>{
  const race=newRace();
  for(let i=0;i<120*45;i++)raceStep(race,dt,0,0,0,hud,cue);
  expect(race.drive.clock.outcome).toBe('timeout');expect(race.drive.elapsed).toBe(raceGates[0].seconds);
 });
 it('does not award a gate until a blocking bumper has cleared it',()=>{
  const r=newRace(),d=r.drive;
  const a=newDriver(1);
  d.s=2199.75;d.m.speed=70;d.m.lateral=a.x;
  a.s=d.s+playerHalf.z+a.halfZ+.02;a.speed=0;
  r.fleet.cars=[a];r.fleet.next=7;
  raceStep(r,dt,0,1,0,hud,cue);
  expect(d.s).toBeLessThan(2200);expect(d.clock.next).toBe(0);expect(d.hits).toBe(1);
 });
 it.each([-1,1])('pushes away from the contacted face on a banked turn, side=%i',side=>{
  const r=newRace(9200),d=r.drive,a=newDriver(20);
  d.s=a.s=a.from=9780;d.m.lateral=.3*side;d.m.speed=36;
  a.fromX=a.x=side*2.25;r.fleet.cars=[a];
  const hit=resolveTraffic(d,d.s,0,r.fleet,dt,1);
  expect(hit?.side).toBe(side);expect(hit?.rear).toBe(false);
  expect(side*d.m.heading).toBeLessThan(0);expect(side*a.vx).toBeGreaterThan(0);
  const speed=d.m.speed;
  d.m.lateral=.3*side;
  expect(resolveTraffic(d,d.s,0,r.fleet,dt,1)).toBeUndefined();
  expect(d.m.speed).toBe(speed);expect(d.hits).toBe(1);
 });
 it('clears the newly rotated corners in the very tick of a fast rear impact',()=>{
  const r=newRace(),d=r.drive,a=newDriver(1);
  d.s=1100;d.m.speed=72;d.m.lateral=2;
  a.x=a.fromX=2.3;a.speed=14;
  a.s=d.s+playerHalf.z+a.halfZ-.24;a.from=a.s-a.speed*dt;r.fleet.cars=[a];
  const hit=resolveTraffic(d,d.s-d.m.speed*dt,d.m.lateral,r.fleet,dt,1);
  expect(hit?.rear).toBe(true);
  const gap=point(d.s,d.m.lateral).sub(point(a.s,a.x));
  expect(sweptVehicleContact(gap.x,gap.z,gap.x,gap.z,
   playerHalf.x,playerHalf.z,-sample(d.s).h-d.m.heading-d.m.rotation,
   a.halfX,a.halfZ,-sample(a.s).h-driverYaw(a))).toBeUndefined();
 });
 it.each([4,14])('keeps a struck two-wheeler off the moving collision list (%i)',id=>{
  const r=newRace(),d=r.drive,a=newDriver(id);
  d.s=a.s;d.m.speed=48;d.m.lateral=a.x;r.fleet.cars=[a];
  const hit=resolveTraffic(d,d.s-6,a.x,r.fleet,dt,1);
  expect(hit?.light).toBe(true);expect(a.crash).toBeDefined();
  expect(resolveTraffic(d,d.s-6,a.x,r.fleet,dt,1)).toBeUndefined();
 });
 it.each([true,false])('releases a square oncoming lock without banking speed, touring=%s',tour=>{
  selectTouring(tour);
  const r=newRace(8150),d=r.drive,a=newDriver(18);
  d.s=8990;d.m.lateral=-2;d.m.speed=25;
  a.s=a.from=d.s+playerHalf.z+a.halfZ+.001;a.x=a.fromX=-2;a.speed=5;r.fleet.cars=[a];
  let stalled=0,blockedPeak=0;
  for(let i=0;i<120*5&&d.s<9005;i++){
   const s=d.s;raceStep(r,dt,0,1,0,hud,cue);
   stalled=d.s-s<.5*dt?stalled+1:0;
   if(stalled>45)blockedPeak=Math.max(blockedPeak,d.m.speed);
  }
  expect(d.hits).toBe(1);expect(blockedPeak).toBeLessThan(3);expect(d.s).toBeGreaterThanOrEqual(9005);
 });
 it('keeps both bumpers clear during the salute and never retimes the finish',()=>{
  const r=newRace(10630),d=r.drive,lead=newDriver(19),trail=newDriver(23);
  d.s=finish;d.elapsed=25;d.m.speed=78;d.clock.outcome='finish';d.clock.rank=2;
  lead.s=finish+6;lead.x=0;lead.speed=34;
  trail.s=finish-6;trail.x=0;trail.speed=65;
  r.fleet.cars=[lead,trail];
  const arrival=ridgeArrival(r);
  expect(arrival.length).toBeGreaterThan(10);
  for(let i=0;i<300;i++){
   const stopped=rollToStop(r,arrival,1/60);
   expect(lead.s-d.s).toBeGreaterThan(lead.halfZ+playerHalf.z);
   expect(d.s-trail.s).toBeGreaterThan(trail.halfZ+playerHalf.z);
   if(stopped)break;
  }
  expect(d.m.speed).toBe(0);expect(d.elapsed).toBe(25);expect(d.clock.rank).toBe(2);
 });
});
