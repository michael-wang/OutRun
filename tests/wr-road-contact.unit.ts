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
  expect(traffic.inspect(actor.s,t+.08).find(a=>a.id===actor.id)!.speed).toBe(0);
  const restored=createMountainRaceTraffic(new Scene());
  restored.restoreWrecks(JSON.parse(JSON.stringify(traffic.wrecks())));
  const saved=restored.occupants(t+.08).find(a=>a.id==='mixed:'+actor.id)!;
  expect(saved.speed).toBe(0);
  expect(restored.occupants(t+20).find(a=>a.id===saved.id)).toEqual(saved);
  expect(restored.hitPlayer(hit!.safeS,hit!.safeX,actor.s+6,actor.x,t+.08,t+.12)?.fresh).toBe(false);
 });
 it('restores a highway wreck without a new fade-in, contact or movement',()=>{
  const road=createWildRidgeTraffic(new Scene()),entry=stationAtZ(map.bypass[0][0]-155);
  road.update(entry,0);road.update(entry,5);
  const bus=road.occupants(5).find(c=>c.id==='highway:0')!;
  const hit=road.hitPlayer(bus.station-10,bus.x,bus.station+3,bus.x,4.96,5);
  expect(hit?.fresh).toBe(true);hit!.applyTarget(.8);
  const loaded=createWildRidgeTraffic(new Scene());
  loaded.restoreWrecks(JSON.parse(JSON.stringify(road.wrecks())));
  loaded.update(entry,5.08);
  expect(loaded.inspect()[0]).toMatchObject({opacity:1,speed:0,visible:true});
  expect(loaded.hitPlayer(bus.station-10,bus.x,bus.station+3,bus.x,5.04,5.08)?.fresh).toBe(false);
  expect(loaded.occupants(8)[0]).toEqual(road.occupants(5.08)[0]);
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
