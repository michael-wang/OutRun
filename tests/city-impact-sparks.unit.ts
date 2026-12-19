import {describe,it,expect} from 'vitest';
import {CityTraffic,civilianCount,rivalStart} from '../src/city/city-traffic.mjs';

describe('City moving-vehicle visual contact',()=>{
 const fixture=(id:number)=>{
  const traffic=new CityTraffic(5390,0,(station:number,lateral:number)=>[lateral,station,0]);
  const actor=traffic.actors[id];
  Object.assign(actor,{distance:800,lateral:0,speed:24,stopYaw:0});
  Object.assign(traffic.before[id],{x:0,d:800,speed:24});
  return {traffic,actor};
 };
 it('puts rear-contact sparks at the swept bumper, not a displaced position',()=>{
  const {traffic,actor}=fixture(rivalStart);
  const player={oldD:794,d:798,oldX:0,x:0,speed:44,vel:0,kick:0,width:2,length:4.4};
  const hit=traffic.resolve(player,actor);
  expect(hit?.kind).toBe('rear');
  expect(hit?.sparkContact).toMatchObject({x:0,normalZ:-1});
  expect(hit?.sparkContact?.normalX).toBeCloseTo(0,7);
  expect(hit?.sparkContact?.z).toBeCloseTo(800-actor.length/2,7);
  expect(traffic.resolve(player,actor)).toBeUndefined(); // a held contact is not a second burst
 });
 it('puts side-contact sparks against the other moving car',()=>{
  const {traffic,actor}=fixture(0);
  const player={oldD:800,d:800,oldX:-4,x:-.8,speed:33,vel:6,kick:0,width:2,length:4.4};
  const hit=traffic.resolve(player,actor);
  expect(hit?.kind).toBe('side');
  expect(hit?.sparkContact).toMatchObject({at:800,z:800,normalX:-1,normalZ:0});
  expect(hit?.sparkContact?.x).toBeCloseTo(-actor.width/2,7);
 });
 it('anchors metal sparks on a parked incident too',()=>{
  const {traffic,actor}=fixture(civilianCount);
  const player={oldD:794,d:798,oldX:0,x:0,speed:44,vel:0,kick:0,width:2,length:4.4};
  const hit=traffic.resolve(player,actor);
  expect(hit?.type).toBe('incident');
  expect(hit?.sparkContact?.z).toBeCloseTo(800-actor.length/2,6);
 });
});
