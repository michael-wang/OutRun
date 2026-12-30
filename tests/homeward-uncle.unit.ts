import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {newDrive} from '../src/homeward/drive';
import {schoolDrive} from '../src/homeward/town-drive';
import {junction} from '../src/homeward/town-road';
import {coachAt,beepEnd,replyAt,subtitle,voicePosition} from '../src/homeward/uncle-lines';
import {curtain,getUp,scooterAt,UncleChase,uncle} from '../src/homeward/uncle-chase';
import {mint,selectCoach} from '../src/player-footprint';
import {selectTouring} from '../src/touring';

describe('R1 optional scooter encounter',()=>{
 beforeEach(()=>{selectTouring(true);selectCoach(true);});
 afterEach(()=>{selectTouring(false);selectCoach(false);});
 it('requires a real contact and restores the same rider and passengers after a retry',()=>{
  expect(schoolDrive(true).residents?.chase).toBeUndefined();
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
   expect(Math.abs(-c.gap-mint.driverZ)).toBeLessThan(.12);
   expect(c.dx).toBeLessThan(-mint.halfX);
  }
 });
 it('leaves a stopped bus on the driver side and returns around its back bumper',()=>{
  const r=schoolDrive(true,true),d=newDrive(junction),c=r.residents!.chase!;
  r.reset(d);let crossing=false,down=0;
  for(let i=0;i<46*120;i++){
   r.step(d,1/120,0,+!c.fall,+!!c.fall);
   if(c.phase==='down')down+=1/120;
   if(c.walk&&Math.abs(c.gap)<mint.halfZ+.27&&Math.abs(c.dx)<mint.halfX+.205)crossing=true;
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
 it('separates the question and interjection and holds the reply for two seconds',()=>{
  expect(subtitle(getUp)).toBeUndefined();
  expect(subtitle(14)?.[3]).toBe('教練……');expect(subtitle(15)).toBeUndefined();
  expect(subtitle(replyAt-.2)?.[3]).toBe('後面怎麼有一個阿伯一直在吹口哨？');
  expect(subtitle(replyAt)?.[2]).toBe('阿北');
  expect(coachAt-beepEnd).toBeCloseTo(2);
  expect(subtitle(coachAt-.1)).toBeUndefined();expect(subtitle(coachAt)?.[2]).toBe('教練');
  expect(subtitle(curtain)).toBeUndefined();
 });
});
