import {describe,expect,it} from 'vitest';
import {Scene} from 'three';
import {createMountainRaceTraffic,createWildRidgeTraffic} from '../src/mountain/wild-ridge-traffic';
import {wrContactLeavesFace,wrRoadContactCorrection} from '../src/mountain/wr-road-contact';
import {sweptVehicleContact} from '../src/traffic-impact';
import {point,worldYaw,sample,stationAtZ,map} from '../src/mountain/canyon-road';

describe('Wild Ridge traffic cooldown and separating face',()=>{
 it('physically holds a trailing player before and during feedback cooldown; fresh-only force',()=>{
  const traffic=createMountainRaceTraffic(new Scene());
  let encounter:{t:number;actor:ReturnType<typeof traffic.inspect>[number]}|undefined;
  for(let s=0;s<9000;s+=8){
   const t=s/45;
   traffic.update(s,t);
   const actor=traffic.inspect(s,t).find(r=>(r.kind==='car'||r.kind==='bus')&&r.opacity>=.55&&r.gap>=30&&r.gap<100);
   if(actor){encounter={t,actor};break;}
  }
  expect(encounter).toBeDefined();
  const {t,actor}=encounter!;
  const hit=traffic.hitPlayer(actor.s-7,actor.x,actor.s+5,actor.x,t-.04,t+.04);
  expect(hit).toMatchObject({kind:actor.kind,id:actor.id,fresh:true,contactKind:'rear',playerIsTrailing:true});
  expect(hit!.safeS).toBeLessThan(actor.s-3);
  const held=traffic.hitPlayer(hit!.safeS,hit!.safeX,actor.s+6,actor.x,t+.04,t+.08);
  expect(held).toMatchObject({kind:actor.kind,id:actor.id,fresh:false,contactKind:'rear',playerIsTrailing:true});
  expect(held!.safeS).toBeLessThan(actor.s-3);
  const originalSpeed=traffic.inspect(actor.s,t+.08).find(a=>a.id===actor.id)!.speed;
  held!.applyTarget(.8);
  expect(traffic.inspect(actor.s,t+.08).find(a=>a.id===actor.id)!.speed).toBe(originalSpeed);
  hit!.applyTarget(.8);
  expect(originalSpeed).toBeGreaterThan(0);
  const saved=traffic.occupants(t+.08).find(a=>a.id==='mixed:'+actor.id)!;
  expect(saved.speed).toBeGreaterThan(0);expect(saved.speed).toBeLessThan(originalSpeed);
  expect(traffic.wrecks()).toHaveLength(0);
  for(let i=1;i<=120;i++)traffic.stepDecision(1/60,t+.08+i/60,[]);
  const after=traffic.occupants(t+2.08).find(a=>a.id===saved.id)!;
  expect(after.speed).toBeGreaterThan(saved.speed);expect(after.station).toBeGreaterThan(saved.station+10);
 });
 it('gives a highway coach a recoverable impulse without creating a saved wreck',()=>{
  const road=createWildRidgeTraffic(new Scene()),entry=stationAtZ(map.bypass[0][0]-155);
  road.update(entry,0);road.update(entry,5);
  const bus=road.occupants(5).find(c=>c.id==='highway:0')!;
  const hit=road.hitPlayer(bus.station-10,bus.x,bus.station+3,bus.x,4.96,5);
  expect(hit?.fresh).toBe(true);hit!.applyTarget(.8);
  expect(road.wrecks()).toHaveLength(0);
  road.update(entry,5.08);
  const slowed=road.inspect()[0].speed;
  expect(slowed).toBeGreaterThan(0);
  expect(road.hitPlayer(bus.station-10,bus.x,bus.station+3,bus.x,5.04,5.08)?.fresh).toBe(false);
  for(let i=1;i<=120;i++)road.stepDecision(1/60,5.08+i/60,[]);
  road.update(entry,7.08);
  expect(road.inspect()[0].speed).toBeGreaterThan(slowed);
 });
 it('moves an oriented rear sweep back to the entry face, not through the far face',()=>{
  const at=450,fromS=439,toS=460,x=0;
  const a=point(fromS,x),b=point(toS,x),q=point(at,x);
  const yaw=worldYaw(sample(at).heading);
  const hit=sweptVehicleContact(a[0]-q[0],a[2]-q[2],b[0]-q[0],b[2]-q[2],.96,2.19,yaw,1.08,2.42,yaw)!;
  expect(hit.kind).toBe('rear');expect(hit.time).toBeGreaterThan(0);
  expect(wrContactLeavesFace(hit)).toBe(false);
  const safe=wrRoadContactCorrection(toS,x,b,hit);
  expect(safe.safeS).toBeLessThan(446);
 });
 it('ignores a sweep starting overlapped but already leaving the contact face',()=>{
  const hit=sweptVehicleContact(1.8,0,2.8,0,.96,2.19,0,1.08,2.42,0)!;
  expect(hit.time).toBe(0);expect(hit.remainingInset).toBeLessThan(0);
  expect(wrContactLeavesFace(hit)).toBe(true);
 });
});
