import * as T from 'three';
import {expect,it} from 'vitest';
import {COAST_FARM_PUDDLES,coastPuddleAt,readFarmPuddles} from '../src/coast-farm-puddles';
import {CoastFarmSpray,sweptPuddle} from '../src/coast-farm-spray';
import {coastVehicleRide} from '../src/coast-surface-profile';
import {createArrival,stepArrival} from '../src/arcade/arrival';

it('keeps the finish stripe dry and lets the centered arrival cross a separate wet rut',()=>{
 const line=10150;
 for(let d=line-3;d<=line+3;d++)for(let x=-8;x<=8;x+=.25)expect(coastPuddleAt(d,x)).toBe(0);
 expect(coastPuddleAt(10131,.83)).toBeGreaterThan(.9);
 const arrival=createArrival(45,600);
 let contact=false;
 while(arrival.age<arrival.duration){
  const s=stepArrival(arrival,1/120);
  if(s.speed>5&&coastPuddleAt(line+s.offset,-.83)>.7)contact=true;
 }
 expect(contact).toBe(true);
 expect(stepArrival(arrival,0)).toEqual({offset:50,speed:0,stopped:true});
 expect(coastPuddleAt(10200,0)).toBe(0);
});

it('shares authored puddle extents between reflection and tyre contact',()=>{
 for(const [d,x,r,w] of COAST_FARM_PUDDLES){
  expect(coastPuddleAt(d,x)).toBe(1);
  expect(coastPuddleAt(d-r*1.4,x)).toBe(0);
  expect(coastPuddleAt(d,x+w*1.4)).toBe(0);
  const catchup=sweptPuddle({distance:d-r*1.2,x},{distance:d+r*1.2,x});
  expect(catchup.water).toBe(1);
 }
 expect(coastPuddleAt(9050,0)).toBe(0);
 expect(()=>readFarmPuddles({schemaVersion:1,coordinateSpace:'absolute-road-meters',puddles:[[6400,0,4,1,0]]})).toThrow();
});
it('sprays from the wet tyre only, expires, and clears on replay',()=>{
 const scene=new T.Scene(),spray=new CoastFarmSpray(scene,()=>({right:new T.Vector3(1,0,0),tangent:new T.Vector3(0,0,1)}));
 const [distance,x]=COAST_FARM_PUDDLES[0];
 const hit={distance,x,surface:[1,0,1],side:1,speed:56};
 spray.wheel('player-right',0,{...hit,x:x+6});
 spray.update(0,720);expect(spray.inspect().particles).toBe(0);
 spray.wheel('player-left',.1,{...hit,speed:1});expect(spray.inspect().bursts).toBe(0);
 spray.wheel('player-right',.2,hit);
 spray.update(.27,720);
 expect(spray.inspect().particles).toBeGreaterThanOrEqual(20);
 const mesh=scene.getObjectByName("coast-farm-wheel-spray") as T.Points;
 const positions=mesh.geometry.getAttribute("position");
 spray.update(.34,720);
 const scatter=Array.from({length:spray.inspect().particles},(_,i)=>positions.getX(i));
 expect(Math.max(...scatter)).toBeGreaterThan(hit.surface[0]+1.5);
 expect(Math.min(...scatter)).toBeLessThan(hit.surface[0]-.6);
 expect(spray.inspect().bursts).toBe(1);

 spray.update(.43,720);expect(spray.inspect().particles).toBeGreaterThan(0);
 spray.update(1.2,720);expect(spray.inspect().particles).toBe(0);
 spray.clear();expect(spray.inspect().bursts).toBe(0);
});
it('gives moving road users visual heave and pitch on gravel without moving stationary cars',()=>{
 expect(coastVehicleRide(8900,0,55)).toEqual({heave:0,pitch:0});
 expect(coastVehicleRide(9241,0,0)).toEqual({heave:0,pitch:0});
 const rides=Array.from({length:20},(_,i)=>coastVehicleRide(9241+i*.7,0,45));
 expect(Math.max(...rides.map(r=>r.heave))).toBeGreaterThan(.014);
 expect(Math.min(...rides.map(r=>r.heave))).toBeLessThan(-.014);
 expect(Math.max(...rides.map(r=>r.pitch))).toBeGreaterThan(.004);
});
