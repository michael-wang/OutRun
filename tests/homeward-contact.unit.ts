import {describe,expect,it} from 'vitest';
import {playerHalf} from '../src/player-footprint';
import {newDrive,tick} from '../src/homeward/drive';
import {meetVehicle} from '../src/homeward/vehicle-contact';
import {HomewardPursuit,PursuitCar} from '../src/homeward/rival';
import {advanceHomeward,homewardRace} from '../src/homeward/race';
import {rim} from '../src/homeward/network';
import {checkpoints} from '../src/homeward/route';

const dt=1/120;
function duel(line:'clean'|'straight'|'recover',kph:number){
 const d=newDrive(16550),ai=new HomewardPursuit([]),clock=homewardRace(d.s);
 const rival=ai.active=new PursuitCar(0,d.s+40,0,'red');
 ai.next=7;rival.speed=65;d.m.speed=kph/3.6;
 let impact,lead;
 while(d.s<d.start+550&&d.elapsed<12){
  const {s,m,elapsed}=d;
  const target=line==='clean'||(line==='recover'&&d.impacts)?3.8:0;
  const axis=line==='straight'?0:.32*(target-m.lateral)-3*m.heading;
  tick(d,dt,Math.max(-1,Math.min(1,axis)),1,0);
  const pass=ai.step(d,dt,s);
  advanceHomeward(clock,s,d.s,elapsed,d.elapsed,pass,false);
  if(!impact&&d.impacts)impact={speed:m.speed,rival:rival.speed,x:rival.x};
  if(!lead&&d.s>rival.s+7)lead=d.elapsed;
 }
 return {impact,lead,clock,ai,d};
}
describe('Homeward overtakes',()=>{
 it.each([270,288,300])('rewards an open line over a rear shunt at %i km/h',speed=>{
  const clean=duel('clean',speed),straight=duel('straight',speed),recover=duel('recover',speed);
  expect(clean.impact).toBeUndefined();
  expect(clean.clock.awards).toBe(2);
  expect(straight.impact!.speed).toBeLessThan(straight.impact!.rival);
  expect(straight.impact!.x).toBeCloseTo(0);
  expect(straight.clock.awards).toBe(0);
  expect(recover.lead).toBeGreaterThan(clean.lead!);
  expect(recover.d.elapsed).toBeGreaterThan(clean.d.elapsed);
  expect(recover.ai.passes).toBe(0);
  expect(recover.ai.deniedAt).toBeGreaterThan(0);
  expect(recover.clock.awards).toBe(0);
 });
 it('allows a fresh run after dropping back, never a second attempt after the lead',()=>{
  const ai=new HomewardPursuit([]),d=newDrive(16550);
  const r=ai.active=new PursuitCar(0,d.s,1.9,'silver');
  d.m.speed=r.speed;
  ai.step(d,dt);
  expect(d.impact?.face).toBe('side');
  expect(r.clean).toBe(false);
  for(let i=0;i<120;i++)r.checkRun(14,dt);
  r.checkRun(16,.6);r.checkRun(14,dt);r.checkRun(16,.5);
  expect(r.clean).toBe(false);
  r.checkRun(16,.31);
  expect(r.clean).toBe(true);
  d.s=r.s+10;
  expect(ai.step(d,dt)?.id).toBe(0);
  d.s=r.s-25;ai.step(d,dt);d.s=r.s+10;
  expect(ai.step(d,dt)).toBeUndefined();
  expect(ai.passes).toBe(1);
 });
});

const body=(s:number,x=0,speed=22)=>({s,x,speed,touchingPlayer:false});
describe('Homeward contact direction and control',()=>{
 it('recognises the bumper at high closing speed, and leaves steering to escape a slow queue',()=>{
  const d=newDrive(16550),reach=playerHalf.z+2.33;
  d.m.speed=82;
  const a=body(d.s+reach+.04,1.73,0);
  const step=(u:number)=>{
   tick(d,dt,u,1,0);
   meetVehicle(d,a,'car',1,2.33,a.s,0);
  };
  step(0);
  expect(d.impact?.face).toBe('rear');
  for(let j=0;j<60;j++)step(0);
  expect(d.s).toBeLessThanOrEqual(a.s-reach);
  expect(d.impacts).toBe(1);
  for(let j=0;j<150;j++)step(-.65);
  expect(d.s).toBeGreaterThan(a.s);
  expect(d.m.lateral).toBeLessThan(0);
 });
 it('does not credit a checkpoint when a stopped vehicle blocks the nose',()=>{
  const cp=checkpoints[0],d=newDrive(cp-.2),a=body(cp-.1+playerHalf.z+2.33,0,0);
  d.m.speed=80;tick(d,dt,0,1,0);
  expect(d.checkpoint).toBe(cp);
  meetVehicle(d,a,'van',1,2.33,a.s,0);
  expect(d.s).toBeLessThan(cp);
  expect(d.checkpoint).toBe(d.start);
  expect(d.split).toBe(0);
 });
 it('separates a side swipe from a broadside, scales by body, keeps the outside line free',()=>{
  function flank(type:Parameters<typeof meetVehicle>[2],lateral:number){
   const d=newDrive(5100),a=body(d.s,1.9,50);
   d.m.speed=65;d.m.sideSpeed=lateral;d.m.heading=Math.asin(lateral/d.m.speed);
   meetVehicle(d,a,type,1,2,a.s,0);
   expect(d.m.heading).toBeLessThan(0);
   expect(d.m.lateral).toBeLessThan(0);
   expect(a.x).toBe(1.9);
   return d.m.speed;
  }
  const side=flank('car',8);
  expect(flank('car',.2)).toBeGreaterThan(side);
  expect(flank('scooter',8)).toBeGreaterThan(side);
  expect(flank('bus',8)).toBeLessThan(side);
 });
 it('yields to a player in front and latches only the body still touching',()=>{
  const d=newDrive(5100),a=body(d.s-playerHalf.z-1.99,0,60);
  d.m.speed=30;
  meetVehicle(d,a,'pickup',1,2,a.s-.5,0);
  expect(d.impact?.face).toBe('behind');
  expect(a.speed).toBeLessThanOrEqual(d.m.speed);
  expect(d.m.speed).toBeGreaterThan(29);
  d.elapsed+=dt;a.s+=.02;
  meetVehicle(d,a,'pickup',1,2,a.s-.02,0);
  expect(d.impacts).toBe(1);
  const b=body(d.s,-2,31);
  meetVehicle(d,b,'car',1,2,b.s,0);
  expect(d.impacts).toBe(2);
  expect(d.impact?.face).toBe('side');
 });
});
function wall(s:number,heading:number){
 const d=newDrive(s);
 d.m.speed=65;d.m.lateral=rim(s,1);d.m.heading=heading;
 tick(d,dt,0,0,0);
 return d;
}
describe('Homeward roadside',()=>{
 it('distinguishes rail grazes, solid casts and gaps',()=>{
  const graze=wall(5050,.018),rail=wall(5050,.22),block=wall(18864,.22),gap=wall(18870,.22);
  expect(graze.impact!.glance).toBeGreaterThan(.8);
  expect(graze.m.speed).toBeGreaterThan(rail.m.speed);
  expect(rail.m.speed).toBeGreaterThan(block.m.speed);
  expect(gap.impact?.kind).toBe('curb');
  expect(gap.m.speed).toBeGreaterThan(block.m.speed);
 });
 it('tracks the material under sustained pressure without kicking on every cast',()=>{
  const d=newDrive(18870);
  d.m.speed=32;d.m.lateral=rim(d.s,1)-playerHalf.x;d.m.heading=.015;d.m.steering=1;
  const rub=new Set<string>();
  for(let i=0;i<300;i++){
   tick(d,dt,1,1,0);
   if(d.rub>0)rub.add(d.rubKind);
  }
  expect(rub).toEqual(new Set(['concrete','curb']));
  expect(d.impacts).toBe(1);
 });
 it('scrubs under continuous pressure and gives immediate steering away',()=>{
  const hold=wall(5050,.01),away=wall(5050,.01);
  for(let i=0;i<70;i++){
   tick(hold,dt,1,0,0);tick(away,dt,-.35,0,0);
  }
  expect(hold.impacts).toBe(1);
  expect(hold.rub).toBeGreaterThan(0);
  expect(away.rub).toBe(0);
  expect(away.m.lateral).toBeLessThan(hold.m.lateral);
  expect(away.m.speed).toBeGreaterThan(hold.m.speed);
 });
});
