import {describe,expect,it} from 'vitest';
import {advanceHomeward,homewardGates,homewardRace,raceStep} from '../src/homeward/race';
import {checkpoints,finish} from '../src/homeward/route';
import {homewardPoints} from '../src/homeward/practice-points';
import {newDrive,tick} from '../src/homeward/drive';
import {HomewardPursuit,PursuitCar} from '../src/homeward/rival';

describe('Homeward checkpoint race',()=>{
 it('matches the road gates and allows a fast complete run without rivals',()=>{
  const clock=homewardRace();
  expect(clock.gates.map(g=>g.at)).toEqual([...checkpoints,finish]);
  expect(clock.deadline).toBe(70);
  // Rounded up from the six splits of the full route controller run.
  let s=0,t=0;
  for(const [i,dt] of [62,49,41,52,20,56].entries()){
   const gate=clock.gates[i];
   advanceHomeward(clock,s,gate.at,t,t+dt,undefined,false);
   t+=dt;s=gate.at;
   expect(clock.events).toHaveLength(i+1);
   if(i===0)expect(clock.deadline-t).toBe(53+6);
  }
  expect(clock.outcome).toBe('finish');
  expect(clock.awards).toBe(0);
 });
 it('pays each overtake immediately, once, and never again for leading at a gate',()=>{
  const c=homewardRace();
  advanceHomeward(c,0,1000,0,20,{id:0,time:20},false);
  expect(c.deadline).toBe(72);
  advanceHomeward(c,1000,1800,20,35,{id:0,time:35},false);
  expect(c.deadline).toBe(72);
  advanceHomeward(c,1800,3900,35,69,{id:1,time:69},false);
  expect(c.deadline).toBe(74);
  expect(advanceHomeward(c,3900,4650,69,73,undefined,false)).toMatchObject({kind:'gate',bonus:0});
  expect(c.deadline-73).toBe(54);
  advanceHomeward(c,4650,4660,73,74,{id:1,time:74},false);
  expect(c.awards).toBe(4);
 });
 it.each([homewardGates[0],homewardGates[homewardGates.length-1]])('accepts a tie at $at m and stops short on a late approach',({at})=>{
  const c=homewardRace(at-100),t=c.deadline;
  expect(advanceHomeward(c,at-1,at,t-.01,t,{id:2,time:t},false)?.kind).toBe(at===finish?'finish':'gate');
  expect(c.awards).toBe(at===finish?0:2);
  const late=homewardRace(at-100);
  expect(advanceHomeward(late,at-1,at,t-.01,t+.01,{id:2,time:t+.01},false)?.kind).toBe('timeout');
  expect(late.events).toHaveLength(0);
  expect(late.awards).toBe(0);
  expect(raceStep(late,t,.01,false)).toBe(0);
 });
 it('cuts the last physics step at zero and cannot resurrect the race with a pass',()=>{
  const c=homewardRace(),d=newDrive();
  d.s=4649.6;d.m.speed=80;d.elapsed=c.deadline-.002;
  const step=raceStep(c,d.elapsed,.02,false);
  tick(d,step,0,1,0);
  expect(d.s).toBeLessThan(4650);
  expect(d.elapsed).toBe(c.deadline);
  expect(advanceHomeward(c,4649.6,d.s,70-.002,d.elapsed,{id:0,time:70},false)?.kind).toBe('timeout');
  advanceHomeward(c,d.s,4651,70,71,{id:1,time:71},false);
  expect(c.awards).toBe(0);expect(c.outcome).toBe('timeout');
 });
 it('rescues a real pass completed within the final physics step before zero',()=>{
  const c=homewardRace(),d=newDrive(),ai=new HomewardPursuit([]);
  d.s=4500;d.elapsed=69.992;d.m.speed=82;d.m.lateral=4;
  ai.active=new PursuitCar(1,4493.05,-4,'red');ai.active.speed=65;
  const step=raceStep(c,d.elapsed,.02,false);
  tick(d,step,0,1,0);
  const pass=ai.step(d,step,4500);
  expect(pass!.time).toBeGreaterThan(69.992);
  expect(pass!.time).toBeLessThan(70);
  advanceHomeward(c,4500,d.s,69.992,d.elapsed,pass,false);
  expect(c.outcome).toBe('racing');expect(c.deadline).toBe(72);
 });
 it('applies the carry cap only to passes before the gate',()=>{
  for(const time of [59.997,60.003]){
   const c=homewardRace();
   advanceHomeward(c,4649.8,4650.2,59.996,60.004,{id:0,time},false);
   expect(c.deadline).toBe(time<60?119:121);
  }
 });
 it('starts fresh with standing-start time at every practice and retry position',()=>{
  for(const at of [...homewardPoints.map(p=>p.at),...checkpoints]){
   const clock=homewardRace(at),target=clock.gates[clock.next];
   expect(target.at).toBeGreaterThan(at);
   expect(clock.awards).toBe(0);
   expect(clock.deadline).toBeGreaterThan((target.at-at)/84+4);
  }
  expect(homewardRace(4370).deadline).toBe(11);
  expect(homewardRace(4650).deadline).toBe(59);
 });
 it('lets touring drive through every gate without countdown or overtake rewards',()=>{
  const c=homewardRace();
  let from=0,t=0;
  for(const {at} of homewardGates){
   expect(raceStep(c,t,.1,true)).toBe(1/120);
   advanceHomeward(c,from,at,t,t+150,{id:3,time:t+150},true);
   t+=150;from=at;
  }
  expect(c.outcome).toBe('finish');
  expect(c.awards).toBe(0);
  expect(c.deadline).toBe(70);
 });
});
