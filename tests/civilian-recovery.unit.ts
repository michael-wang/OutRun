import {it,expect} from 'vitest';
import {Scene} from 'three';
import {actors} from '../src/homeward/traffic';
import {newDrive,tick} from '../src/homeward/drive';
import {trafficLine} from '../src/homeward/road-users';
import {playerHalf} from '../src/player-footprint';

const dt=1/120;
for(const kind of ['scooter','bike','car','pickup','bus'] as const){
 it('keeps control and responds once on a square hit with '+kind,()=>{
  const scene=new Scene(),traffic=actors(scene),d=newDrive(5100);
  const a=traffic.pool.find(a=>a.type===kind)!;
  for(const car of traffic.pool)car.passed=car!==a;
  a.active=true;a.s=d.s+playerHalf.z+a.halfZ+.01;a.x=trafficLine(a,a.s);
  d.m.lateral=a.x;d.m.speed=65;
  const x=a.x;
  let min=65,maxShift=0,first=0,correction=0;
  for(let i=0;i<240;i++){
   tick(d,dt,0,1,0);traffic.update(d,dt);
   if(!i)first=d.m.speed;
   if(a.frame&&i===24){
    expect(a.frame.rotation.x).toBeLessThan(-.35);
    expect(a.rider!.position.y).toBeGreaterThan(1.4);
    expect(a.rider!.position.z).toBeLessThan(-.4);
   }
   if(a.rider&&i===48){
    expect(a.rider.position.y).toBeGreaterThan(2.5);
    expect(Math.abs(a.rider.rotation.z)).toBeGreaterThan(.8);
    const limbs=a.airborne(true)!.body.children.filter(o=>o.type==='Group');
    expect(limbs.length).toBe(4);
    expect(limbs[0].rotation.z).toBeLessThan(-.7);
    expect(limbs[2].rotation.z).toBeGreaterThan(.7);
   }
   if(a.frame&&i===84)expect(Math.abs(a.frame.rotation.z)).toBeGreaterThan(1);
   min=Math.min(min,d.m.speed);
   maxShift=Math.max(maxShift,Math.abs(a.x-x));
   correction=Math.max(correction,Math.abs(d.m.heading));
  }
  console.log(kind,JSON.stringify({first,min,after:d.m.speed,progress:d.s-5100,events:d.impacts,maxShift,correction,traffic:a.speed}));
  expect(first).toBeLessThan(65);
  expect(min).toBeGreaterThan(65*(a.halfX<.5?.88:.70));
  expect(d.impacts).toBe(1);
  expect(d.impact?.civilian).toBe(kind!=='scooter'&&kind!=='bike');
  expect(correction).toBeGreaterThan(.005);
  expect(d.s-5100).toBeGreaterThan(85);
  if(kind==='scooter'||kind==='bike'){
   expect(a.fall).not.toBeNull();
   traffic.reset();
   expect(a.fall).toBeNull();
   expect(a.rider!.position.toArray()).toEqual([0,1.05,0]);
   expect(a.frame!.rotation.z).toBe(0);
  }else{
   expect(maxShift).toBeGreaterThan(.3);
   expect(a.crashedAt).toBeUndefined();
   expect(a.speed).toBeGreaterThan(0);
  }
 });
}
