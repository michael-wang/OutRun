import {describe,expect,it} from 'vitest';
import {approachStrength,followRisk} from '../src/homeward/approach-risk';
import {newDrive} from '../src/homeward/drive';
import {driverState,trafficLine,type Driver} from '../src/homeward/road-users';
import {readSight,sightStarts} from '../src/homeward/sight-trial';
import {traffic} from '../src/homeward/traffic';
import {PursuitCar} from '../src/homeward/rival';

function situation(gap:number,s=14190){
 const drive=newDrive(s);
 drive.m.speed=80;
 const rider:Driver={s:s+gap,d:7.5,at:14300,type:'scooter',x:0,v:14,halfX:.4,halfZ:.73,...driverState(14)};
 drive.m.lateral=rider.x=trafficLine(rider,rider.s);
 return {drive,rider};
}

describe('Homeward phone approach contrast',()=>{
 it('applies all three improvements to ordinary phones only, independently of local test tools',()=>{
  expect(readSight(true)).toEqual({paint:true,camera:true,risk:true});
  expect(readSight(false)).toEqual({paint:false,camera:false,risk:false});
 });
 it('increases continuously with time to contact and suppresses rear or receding vehicles',()=>{
  const score=(d:number)=>{const {drive,rider}=situation(d);return approachStrength(drive,rider);};
  expect(score(238)).toBe(0);
  expect(score(197)).toBeGreaterThan(0);
  expect(score(197)).toBeLessThan(score(132));
  expect(score(132)).toBeGreaterThan(.5);
  expect(score(75)).toBeCloseTo(1,3);
  expect(score(-5)).toBe(0);
  const late=situation(120,21500);
  expect(approachStrength(late.drive,late.rider)).toBe(0);
  const {drive,rider}=situation(25);drive.m.speed=12;
  expect(approachStrength(drive,rider)).toBe(0);
 });
 it('uses the curved lane, predicted cut-ins and evasion independent of the camera',()=>{
  const {drive,rider}=situation(94);
  drive.m.lateral-=3.6;
  expect(approachStrength(drive,rider)).toBe(0);
  rider.goal=-3.6;
  expect(approachStrength(drive,rider)).toBeGreaterThan(.85);
  drive.m.sideSpeed=-5;
  expect(approachStrength(drive,rider)).toBe(0);
  rider.goal=0;drive.m.sideSpeed=5;
  expect(approachStrength(drive,rider)).toBeGreaterThan(.85);
 });
 it('uses relative speed, including the projected width of a slide',()=>{
  const {drive,rider}=situation(90);
  drive.m.speed=38;
  expect(approachStrength(drive,rider)).toBe(0);
  drive.m.speed=80;drive.m.lateral-=2;
  expect(approachStrength(drive,rider)).toBe(0);
  drive.m.rotation=.55;
  expect(approachStrength(drive,rider)).toBeGreaterThan(.6);
 });
 it('keeps a GT starting a late lane change in the forecast',()=>{
  const drive=newDrive(21100);drive.m.speed=80;
  const gt=new PursuitCar(0,drive.s+14.612,1.2,'red');
  gt.speed=40;gt.targetX=4;
  expect(approachStrength(drive,gt)).toBeGreaterThan(.9);
  gt.s+=50;
  expect(approachStrength(drive,gt)).toBe(0);
 });
 it('eases out over several frames and has a consistent response at 30 and 60 FPS',()=>{
  const up=followRisk(0,1,1/30);
  expect(up).toBeGreaterThan(0);expect(up).toBeLessThan(.3);
  expect(followRisk(followRisk(0,1,1/60),1,1/60)).toBeCloseTo(up,6);
  let value=followRisk(up,0,1/30);
  expect(value).toBeGreaterThan(.8*up);
  for(let i=0;i<90;i++)value=followRisk(value,0,1/30);
  expect(value).toBe(0);
 });
 it('starts with room for both authored scooters to enter the simulation',()=>{
  for(const [start,a,b] of [[2220,3040,3075],[sightStarts[0].at,14300,14337],[sightStarts[1].at,17650,17700],[20200,21145,21222]]){
   for(const target of [a,b]){
    expect(target-start).toBeGreaterThan(800);
    expect(traffic.some(([at,,,type])=>at===target&&type==='scooter')).toBe(true);
   }
  }
 });
});
