import {afterEach,beforeEach,describe,it,expect} from 'vitest';
import {overlaps} from '../src/civilian-driving';
import {selectCoach,playerHalf} from '../src/player-footprint';
import {selectTouring} from '../src/touring';
import {newDrive} from '../src/homeward/drive';
import {practiceTraffic} from '../src/homeward/practice-traffic';
import {drop,dropX,halfRoad,streetLanes} from '../src/homeward/practice-road';
import {schoolDrive} from '../src/homeward/town-drive';
import {junction} from '../src/homeward/town-road';

describe('R1 mixed traffic',()=>{
 beforeEach(()=>{selectCoach(true);selectTouring(true);});
 afterEach(()=>{selectCoach(false);selectTouring(false);});

 it('opens only the left passing lane and preserves three driveable lanes on both sides of the taper',()=>{
  for(const t of [65,272,871,940,1487,1790,1945,drop]){
   const {edge,stripe,width,passing,shift}=streetLanes(t);
   expect((stripe-shift)/width).toBeCloseTo(1.5);
   expect(edge-stripe).toBeGreaterThan(.6);
   expect(2*stripe/width).toBeCloseTo(3+passing);
  }
  expect(streetLanes(320).passing).toBe(0);
  expect(streetLanes(1310).passing).toBe(1);
  expect(streetLanes(1830).passing).toBe(0);
 });

 it.each([9,13,28])('keeps a %i m/s school run clear of duplicate spawns, closed lanes and the unloading box',speed=>{
  const traffic=practiceTraffic(),d=newDrive(0),dt=1/60;
  traffic.reset(false);
  let conflict=false,outside=false,blocked=false;
  const seen=new Set<string>();
  for(let i=0;i<Math.ceil(2150/speed/dt);i++){
   d.previous.s=d.s;d.previous.dt=dt;d.elapsed+=dt;d.s+=speed*dt;
   Object.assign(d.m,{speed,lateral:-4,sideSpeed:0,rotation:0,heading:0});
   traffic.step(d,dt);
   const cars=traffic.pool.filter(a=>a.active);
   for(const a of cars){
    if(Math.abs(a.s-d.s)<160)seen.add(a.type);
    if(Math.abs(a.x)+a.halfX>halfRoad(a.s))outside=true;
    if(Math.abs(a.s-drop)<16+a.halfZ&&a.x+a.halfX>dropX-2.36)blocked=true;
    if(cars.some(b=>a!==b&&overlaps(a,b)))conflict=true;
   }
  }
  expect({outside,blocked,conflict}).toEqual({outside:false,blocked:false,conflict:false});
  expect(seen).toEqual(new Set(['car','scooter','bike']));
 });

 it('responds at street coordinates and can start fresh after a two-wheeler impact',()=>{
  const r=schoolDrive(true),d=newDrive(junction);
  r.reset(d);
  const a=r.residents!.pool.find(a=>a.active&&a.type==='bike')!;
  const t=r.streetCar!.t;
  a.s=t+playerHalf.z+1;a.x=0;a.offset=-a.path.centre(a.s);d.m.speed=22;
  r.step(d,1/120,0,0,0);
  expect(d.impact?.kind).toBe('light');
  expect(a.active).toBe(false);expect(a.fall).not.toBeNull();
  expect(r.residents!.chase.phase).toBe('idle');
  expect(d.s).toBe(junction);
  expect(r.streetCar!.t-t).toBeLessThan(.25);
  r.reset(newDrive(junction));
  expect(a.active).toBe(true);expect(a.fall).toBeNull();expect(a.s).toBe(a.at);
  r.reset(newDrive(1100));expect(r.residents!.inspect()).toEqual([]);
  expect(schoolDrive().residents).toBeUndefined();
 });
});
