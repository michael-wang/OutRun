import {describe,expect,it} from 'vitest';
import {Scene} from 'three';
import {motorSamples,frictionSample,motorMix} from '../src/homeward/motor';
import {rustleSample,sampleRate} from '../src/homeward/acoustics';
import {contactSample} from '../src/homeward/contact-sound';
import {hit,newDrive,tick} from '../src/homeward/drive';
import {rim} from '../src/homeward/network';
import {PursuitCar} from '../src/homeward/rival';
import {actors} from '../src/homeward/traffic';
import {playerHalf} from '../src/player-footprint';

const dt=1/120;
describe('Homeward motor and rubber',()=>{
 it('opens the last exhaust layer only at speed under power in sixth',()=>{
  const d=newDrive(),mix=(gas=1,tour=false)=>motorMix(d,gas,0,0,0,tour);
  d.gear.gear=6;d.gear.rpm=7000;d.m.speed=66;
  expect(mix().pressure).toBeLessThan(.15);
  d.m.speed=83;
  expect(mix().pressure).toBe(1);
  expect(mix(0)).toMatchObject({pressure:0,load:0,wind:mix().wind});
  expect(mix(1,true).pressure).toBe(0);
  d.gear.tractionFactor=0;expect(mix().pressure).toBe(0);
  d.gear.tractionFactor=1;d.gear.gear=5;expect(mix().pressure).toBe(0);
 });
 it('separates yaw from lock and reduces dry rubber on loose or wet roads',()=>{
  const d=newDrive(),mix=(lock=0,stones=0,wet=0)=>motorMix(d,1,lock,stones,wet,false);
  d.m.speed=62;
  expect(mix()).toMatchObject({slide:0,lock:0});
  expect(mix(1)).toMatchObject({slide:0,lock:1});
  d.m.rotation=.32;
  expect(mix().pan).toBeLessThan(0);
  d.m.rotation=-.32;
  expect(mix().pan).toBeGreaterThan(0);
  expect(mix().slide).toBe(1);
  expect(mix(0,1).slide).toBeLessThan(.1);
  expect(mix(0,0,1).slide).toBeLessThan(.6);
  expect(mix(1).slide).toBeLessThan(.4);
  d.m.speed=0;expect(mix(1)).toMatchObject({slide:0,lock:0});
 });
 it('renders finite, repeatable loops and distinct bounded one-shots',()=>{
  const check=(data:Float32Array)=>{
   expect(data.every(x=>Math.abs(x)<=1)).toBe(true);
   expect(data.reduce((sum,v)=>sum+v*v,0)).toBeGreaterThan(1);
  };
  for(const touring of [true,false]){
   const {low,high}=motorSamples(touring);
   expect(low.length).toBe(high.length);
   check(low);check(high);
   expect(low.every((x,i)=>x===high[i])).toBe(false);
  }
  check(frictionSample(false));check(frictionSample(true));check(rustleSample(2));
  const signatures=new Set<number>();
  for(const kind of ['rail','concrete','curb','car','heavy','light'] as const){
   for(const scrape of [true,false])for(let variant=0;variant<3;variant++){
    const samples=contactSample(kind,scrape,variant);
    check(samples);
    expect(samples[0]).toBeCloseTo(0);
    expect(samples.at(-1)).toBeCloseTo(0);
    expect(samples.length/sampleRate/.91).toBeLessThan(.72);
    signatures.add(samples.reduce((x,y)=>x+y*y,0));
   }
  }
  expect(signatures.size).toBe(36);
  const a=contactSample('rail',true,1),b=contactSample('rail',true,1);
  expect(a.every((v,i)=>v===b[i])).toBe(true);
 });
});
describe('Homeward contact metadata',()=>{
 it.each([[32,'curb'],[5050,'rail'],[18864,'concrete'],[18668,'curb']] as const)(
  'reads the edge at %i before rebound and suppresses simultaneous hits',(s,kind)=>{
   const d=newDrive(s);
   d.m.lateral=rim(s,1);d.m.speed=65;d.m.heading=.22;
   tick(d,dt,0,0,0);
   expect(d.impact).toMatchObject({kind,side:1});
   expect(d.impact!.force).toBeGreaterThan(.9);
   const speed=d.m.speed;
   hit(d,.67,{kind:'car',side:-1,force:1,glance:0});
   expect(d.impact?.kind).toBe(kind);expect(d.impacts).toBe(1);expect(d.m.speed).toBe(speed);
  });
 it('reports the real actor before separation, including the rival',()=>{
  const traffic=actors(new Scene());
  for(const [type,kind] of [['bus','heavy'],['van','heavy'],['car','car'],['scooter','light'],['bike','light']] as const){
   traffic.reset();
   const a=traffic.pool.find(x=>x.type===type)!;
   const d=newDrive(5100);d.m.speed=65;
   a.active=true;a.s=d.s;a.d=2;d.m.lateral=1.5;
   traffic.update(d,dt);
   expect(d.impact?.kind).toBe(kind);expect(d.impact!.side).toBeGreaterThan(0);
   expect(d.impact).toMatchObject({face:'side',glance:1});
   expect(d.m.speed).toBeLessThan(65);
   expect(d.m.speed).toBeGreaterThan(65*.90);
  }
  const d=newDrive(5100),r=new PursuitCar(1,5100,-1.7,'red');
  r.separate({s:5100,x:0,speed:64,halfX:playerHalf.x,halfZ:playerHalf.z},-1.7,d);
  expect(d.impact).toMatchObject({kind:'car',glance:1});
  expect(d.impact!.side).toBeLessThan(0);
 });
});
