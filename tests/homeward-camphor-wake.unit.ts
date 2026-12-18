import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Scene} from 'three';
import {camphorWake} from '../src/homeward/camphor-wake';
import {point} from '../src/homeward/route';

function setup(){
 const scene=new Scene(),camera=new PerspectiveCamera(),session=new AbortController();
 const wake=camphorWake(scene,()=>{},session.signal);
 function drive(speed:number,x:number,hz:number){
  const car={s:4650,m:{speed,lateral:0}};
  return (s:number,playing=true)=>{
   car.s=s;camera.position.copy(point(s-6.57,x,2.39));
   const wheels=[-1,1].map(side=>({rear:true,surface:point(s-1.415,x+side*.81).toArray()}));
   wake.step(car,wheels,camera,1/hz,playing);
   return wake.stats();
  };
 }
 return {scene,session,wake,drive};
}

describe('Camphor Grove wake',()=>{
 it('keeps the opening clear, then builds, breaks and reprises the windrows',()=>{
  const {drive,session}=setup();
  const run=drive(82,0,60);
  let hits=0;
  for(let s=4650;s<5450;s++){
   const a=run(s);
   if(s<4740)expect(a.visible).toBe(0);
   if(s<4840)expect(a.lifted).toBe(0);
   if(s===4895||s===5000||s===5280)expect(a.piles).toBeGreaterThan(20);
   if(s===4940||s===5085||s===5360){
    expect(a.lifted-hits).toBeGreaterThan(10);
    hits=a.lifted;
   }
   if(s===5185)expect(a.air).toBe(0);
  }
  session.abort();
 });
 it('sweeps the rear axle path independently of frame rate, then clears the visible batch',()=>{
  const {drive,wake,session,scene}=setup();
  const sweep=(speed:number,x:number,hz:number)=>{
   const step=drive(speed,x,hz);
   expect(step(4650).lifted).toBe(0);
   let peak=0;
   for(let s=4650;s<5500;s+=speed/hz)peak=Math.max(peak,step(s).visible);
   const done=step(5680);
   expect(peak).toBeGreaterThan(100);
   expect(peak).toBeLessThan(wake.mesh.instanceMatrix.count);
   expect(done).toMatchObject({air:0,visible:0,missed:0});
   expect(wake.mesh.visible).toBe(false);
   return done.lifted;
  };
  const fast=sweep(82,0,30);
  expect(fast).toBeGreaterThan(100);
  expect(sweep(82,0,60)).toBe(fast);
  expect(sweep(82,0,120)).toBe(fast);
  expect(sweep(82,-7,30)).toBeLessThan(fast);
  expect(sweep(30,0,30)).toBeLessThan(fast);
  session.abort();
  expect(scene.children).toHaveLength(0);
 });
 it('leaves stationary litter at low speed, freezes during pause and restores the same piles on retry',()=>{
  const {drive,wake,session}=setup();
  const slow=drive(5,0,30);
  for(let s=4860;s<5070;s+=.2)slow(s);
  expect(wake.stats().lifted).toBe(0);
  const run=drive(80,0,40),start=run(4650);
  for(let s=4652;s<=5060;s+=2)run(s);
  const airborne=wake.stats(),pose=wake.mesh.instanceMatrix.array.slice();
  expect(airborne.air).toBeGreaterThan(0);
  expect(run(5060,false)).toEqual(airborne);
  expect(wake.mesh.instanceMatrix.array.every((v,i)=>v===pose[i])).toBe(true);
  wake.reset({s:4650,m:{speed:0,lateral:0}});
  expect(wake.stats()).toMatchObject({lifted:0,air:0,visible:0});
  expect(wake.mesh.visible).toBe(false);
  expect(drive(80,0,40)(4650,false)).toEqual(start);
  session.abort();
 });
});
