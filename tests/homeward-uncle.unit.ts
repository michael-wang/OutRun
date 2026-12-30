import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {newDrive} from '../src/homeward/drive';
import {schoolDrive} from '../src/homeward/town-drive';
import {practiceTraffic} from '../src/homeward/practice-traffic';
import {junction} from '../src/homeward/town-road';
import {subtitle,voicePosition} from '../src/homeward/uncle-lines';
import {calling,parts,phraseLength,teamLines} from '../src/homeward/team-cheers';
import {schedule,team} from '../src/homeward/practice-trip';
import {curtain,getUp,scooterAt,UncleChase,uncle} from '../src/homeward/uncle-chase';
import {shuttle,selectCoach} from '../src/player-footprint';
import {selectTouring} from '../src/touring';

describe('R1 scooter encounters',()=>{
 beforeEach(()=>{selectTouring(true);selectCoach(true);});
 afterEach(()=>{selectTouring(false);selectCoach(false);});
 it('requires a real contact and restores the same rider and passengers after a retry',()=>{
  expect(schoolDrive().residents).toBeUndefined();
  const route=schoolDrive(true,true),fleet=route.residents!,c=fleet.chase!;
  for(let i=0;i<2;i++){
   const d=newDrive(junction);route.reset(d);
   expect(c.fall).toBeUndefined();expect(c.mirror).toBe(false);
   expect(route.trip!.read().riders).toBe(8);
   const rider=fleet.pool.find(a=>a.at===uncle.at)!;
   expect(rider.active).toBe(true);expect(rider.fall).toBeNull();
   for(let n=0;n<1800&&!c.fall;n++)route.step(d,1/120,0,1,0);
   expect(c.fall).toBeTruthy();expect(d.elapsed).toBeGreaterThan(10);expect(d.elapsed).toBeLessThan(15);
   expect(c.fall).toBe(rider.fall);expect(d.impact?.kind).toBe('light');
   for(let n=0;n<600;n++)route.step(d,1/120,0,0,1);
   expect(c.phase).toBe('window');expect(d.impacts).toBe(1);
   expect(Math.abs(-c.gap-shuttle.driverZ)).toBeLessThan(.12);
   expect(c.dx).toBeLessThan(-shuttle.halfX);
  }
 });
 it('follows the actual scooter and its colours on both routes, including park practice',()=>{
  for(const [shortcut,park] of [[false,false],[false,true],[true,false]]){
   const fleet=practiceTraffic(shortcut);
   const scooters=fleet.pool.filter(a=>a.short===park&&a.type==='scooter');
   expect(scooters.length).toBeGreaterThan(0);
   for(const a of scooters){
    fleet.reset(park);
    const d=newDrive(0);
    d.previous.s=d.s=a.at-3.1;d.previous.dt=1/120;
    d.m.lateral=a.x;d.m.speed=25;a.active=a.started=true;
    fleet.step(d,1/120);
    expect(a.fall,'scooter at '+a.at).not.toBeNull();
    expect(fleet.chase.fall).toBe(a.fall);
    expect(fleet.chase.rider).toEqual({at:a.at,paint:a.paint});
   }
  }
 });
 it('keeps a single speaker through the fall and reply, skips the second hit and accepts a fresh third one',()=>{
  const fleet=practiceTraffic(),c=fleet.chase,d=newDrive(0);
  fleet.reset(false);
  const [first,second,third]=fleet.pool.filter(a=>a.type==='scooter');
  function contact(a:typeof first,t:number){
   d.elapsed=t;d.previous.s=d.s=a.s-3.4;d.previous.dt=1/120;
   d.m.lateral=a.x;d.m.heading=d.m.rotation=0;d.m.speed=25;a.active=a.started=true;
   fleet.step(d,1/120);
   c.step(t,1/120,d.s,d.m.lateral,0,25);
   expect(a.active).toBe(false);expect(a.fall).not.toBeNull();
  }
  contact(first,2);
  c.begin({...first.fall!},second);
  expect(c.fall).toBe(first.fall);
  contact(second,9);
  expect(c.fall).toBe(first.fall);expect(c.age).toBe(7);
  expect(second.fall).not.toBe(first.fall);
  c.begin({...second.fall!,time:2+teamLines.invite.at},second);
  expect(c.rider?.at).toBe(first.at);
  c.step(2+curtain+.1,.01,d.s,0,0,25);
  expect(c.mirror).toBe(false);expect(c.fall).toBe(first.fall);
  contact(third,2+curtain+1);
  expect(c.fall).toBe(third.fall);expect(c.rider?.at).toBe(third.at);
  expect(c.read()).toMatchObject({age:0,phase:'fall',mirror:true});
  expect(c.stride).toBe(0);expect(c.turn).toBe(0);
  fleet.reset(false);expect(c.rider).toBeUndefined();expect(c.phase).toBe('idle');
  expect(fleet.pool.every(a=>!a.fall)).toBe(true);
 });
 it('allows a new collision when the mirror closes even if the previous rider is walking back',()=>{
  const c=new UncleChase(),f={s:310,x:0,speed:10,launch:16,time:12,side:1};
  c.begin(f);
  c.step(f.time+curtain-.001,.01,316,0,0,0);
  c.begin({...f,time:f.time+curtain},{at:347,paint:0x427ea9});
  expect(c.read()).toMatchObject({age:0,phase:'fall',rider:{at:347},mirror:true});
 });
 it.each([0,.15,-.15])('rounds the nose from a right-side landing after a hard stop at yaw %f',yaw=>{
  const c=new UncleChase(),bus=370.363,x=2.834,dt=1/120;
  c.begin({s:362.4375,x:3.2134,time:0,side:1,speed:9.5,launch:20.64367},{at:195,paint:0xd35434});
  let crossedFront=false;
  for(let n=0;n<34*120;n++){
   c.step(n*dt,dt,bus,x,yaw,0);
   if(!c.walk)continue;
   const z=-c.gap*Math.cos(yaw)+c.dx*Math.sin(yaw);
   const right=c.dx*Math.cos(yaw)+c.gap*Math.sin(yaw);
   if(Math.abs(right)<shuttle.halfX+.24){
    expect(Math.abs(z)).toBeGreaterThan(shuttle.halfZ+.24);
    if(z>0&&n<7*120)crossedFront=true;
   }
   if(n===7*120)expect(c.phase).toBe('window');
  }
  expect(crossedFront).toBe(true);
  expect(c.phase).toBe('home');
 });
 it('gets around a diagonal rear corner without getting stuck on the way to the window',()=>{
  const c=new UncleChase(),dt=1/60;
  c.begin({s:335,x:.3,time:0,side:1,speed:10,launch:25});
  for(let n=0;n<9*60;n++){
   const speed=Math.max(0,25-18*n*dt);
   c.step(n*dt,dt,335-3.48+(625-speed*speed)/36,0,.16,speed);
  }
  expect(c.phase).toBe('window');
 });
 it('leaves a stopped bus on the driver side and returns around its back bumper',()=>{
  const r=schoolDrive(true,true),d=newDrive(junction),c=r.residents!.chase!;
  r.reset(d);let crossing=false,down=0;
  for(let i=0;i<46*120;i++){
   r.step(d,1/120,0,+!c.fall,+!!c.fall);
   if(c.phase==='down')down+=1/120;
   if(c.walk&&Math.abs(c.gap)<shuttle.halfZ+.27&&Math.abs(c.dx)<shuttle.halfX+.205)crossing=true;
  }
  expect(down).toBeGreaterThan(.5);expect(down).toBeLessThan(1);
  expect(crossing).toBe(false);expect(c.phase).toBe('home');expect(c.mirror).toBe(false);
  const bike=scooterAt(c.fall!,c.age);
  expect(Math.hypot(c.s-bike.s,c.x-bike.x)).toBeLessThan(1);
 });
 it('keeps running when the bus slows after pulling away, then falls behind and releases the scene',()=>{
  const c=new UncleChase();c.begin({s:180,x:0,speed:10,launch:30,time:0,side:-1});
  let s=176,atSpeed=0,whenSlow=0;
  for(let n=1;n<=1800;n++){
   const v=n<=270||n>780?31:2;s+=v/60;
   c.step(n/60,1/60,s,0,0,v);
   if(n===270)atSpeed=c.gap;
   if(n===780)whenSlow=c.gap;
  }
  expect(atSpeed).toBeGreaterThan(80);expect(whenSlow).toBeLessThan(12);
  expect(c.phase).toBe('done');expect(c.walk).toBe(false);
  expect(voicePosition(atSpeed,0).gain).toBeLessThan(voicePosition(whenSlow,0).gain);
  expect(voicePosition(-2.3,-2).pan).toBeLessThan(0);
 });
 it('hands the chase from the runner to a child, the coach and a wave of thanks',()=>{
  const {notice,invite,thanks}=teamLines;
  expect(subtitle(getUp)).toBeUndefined();
  expect(subtitle(12)?.[2]).toBe('阿北');
  expect(subtitle(notice.at)?.[3]).toBe('教練，那個阿北好像在幫我們加油耶！');
  expect(notice.at+notice.span).toBeLessThan(invite.at);
  expect(subtitle(invite.at)?.[3]).toBe('沒錯！大家一起謝謝阿北！');
  expect(invite.at+invite.span).toBeLessThan(thanks.at);
  expect(subtitle(thanks.at)?.[3]).toBe('謝謝阿北！');
  expect(thanks.at+thanks.span).toBeLessThan(curtain);
  expect(subtitle(curtain)).toBeUndefined();
 });
 it('fits all eight parts into the correct shot, with a much tighter outdoor unison',()=>{
  const c=schedule();
  for(const key of ['salute','thanks'] as const){
   const mix=parts(key),line=teamLines[key];
   expect(mix).toHaveLength(team);
   expect(new Set(mix.map(p=>p.delay)).size).toBe(team);
   for(const [i,p] of mix.entries()){
    expect(calling(key,i,line.at+p.delay-.01)).toBe(0);
    expect(calling(key,i,line.at+p.delay+.13)).toBeGreaterThan(0);
    expect(p.delay+phraseLength(key)/p.rate).toBeLessThan(line.span);
   }
   const spread=Math.max(...mix.map(p=>p.delay))-Math.min(...mix.map(p=>p.delay));
   if(key==='salute')expect(spread).toBeLessThan(.2);
   else expect(spread).toBeGreaterThan(2);
  }
  expect(subtitle(.5,true)?.[3]).toBe('謝謝教練！');
  expect(subtitle(c.leave-c.salute,true)).toBeUndefined();
  expect(subtitle(.5)).toBeUndefined();
 });
});
