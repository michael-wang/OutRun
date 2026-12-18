import {describe,expect,it} from 'vitest';
import {birdSample,fireworkSample,nearbyFlight,noiseSample,sampleRate,surroundings,wheelMix} from '../src/homeward/acoustics';
import {fireworks,finaleDuration} from '../src/homeward/celebration';
import {flights} from '../src/homeward/flocks';
import {runoffs} from '../src/homeward/network';

describe('Homeward soundscape',()=>{
 it('places breaking waves on exposed shores and wet tires beyond the shower',()=>{
  const env=(s:number,speed=75,rain=true)=>surroundings(s,3,speed,rain);
  expect(env(200).seaPan).toBeLessThan(0);
  expect(env(16500).seaPan).toBeLessThan(0);
  expect(env(19900).seaPan).toBeGreaterThan(0);
  expect(env(3100).seaPan).toBeLessThan(0);
  expect(env(7200).surf).toBe(0);
  expect(env(16500).surf).toBeGreaterThan(0);
  expect(env(19900).surf).toBeGreaterThan(env(16500).surf);
  expect(env(13650).rain).toBe(1);
  expect(env(13100)).toMatchObject({gallery:1,rain:0});
  expect(env(13650,75,false)).toMatchObject({rain:0,spray:0});
  expect(env(13650,0)).toMatchObject({rain:1,spray:0});
  expect(env(16000).rain).toBe(0);expect(env(16000).spray).toBeGreaterThan(0);
 });
 it('distinguishes individual shoulder wheels, island taper and actual loose strips',()=>{
  const mix=(at:number,...xs:number[])=>wheelMix(at,xs.map(x=>({x})));
  expect(mix(10,-1,1,-1,1)).toEqual({strip:0,pan:0,stones:0});
  expect(mix(10,-9,-7,-7,-7)).toEqual({strip:.5,pan:-.32,stones:0});
  expect(mix(19500,3,5,3,5)).toEqual({strip:1,pan:.64,stones:0});
  for(const {s,side} of runoffs)expect(mix(s,13*side,13*side).stones).toBe(1);
 });
 it('only calls with a visible passing flock, leaving quiet intervals in the highlands and rain',()=>{
  expect(nearbyFlight(2930)).toMatchObject({kind:'gull',at:3010});
  expect(nearbyFlight(2999)).toBeUndefined();
  expect(nearbyFlight(5520)).toBeUndefined();
  expect(nearbyFlight(13200)).toBeUndefined();
  for(const [at,,,direction,kind] of flights){
   if(kind!=='egret')expect(nearbyFlight(at-60)).toMatchObject({at,direction,kind});
  }
 });
 it('synthesizes repeatable, bounded sounds with clean ends',()=>{
  const sounds=[noiseSample(),...(['kite','gull','swift','osprey','tern'] as const).map(birdSample),...[0,1,2].map(fireworkSample)];
  for(const data of sounds){
   let peak=0,energy=0;
   for(const x of data){peak=Math.max(peak,Math.abs(x));energy+=x*x;}
   expect(peak).toBeLessThanOrEqual(1.05);expect(energy).toBeGreaterThan(4);
   if(data.length<=2*sampleRate){
    expect(data[0]).toBe(0);expect(Math.abs(data.at(-1)!)).toBeLessThan(.001);
   }
  }
  expect(fireworkSample(0).every((x,i)=>x===sounds[6][i])).toBe(true);
  expect(fireworks).toHaveLength(9);
  expect(fireworks.at(-1)![0]+.13).toBeLessThan(finaleDuration);
 });
});
