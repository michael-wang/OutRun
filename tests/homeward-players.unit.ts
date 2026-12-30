import {describe,expect,it} from 'vitest';
import {drop,dropX,pickupX} from '../src/homeward/practice-road';
import {stop} from '../src/homeward/town-road';
import {fileGap,interval,schedule,team} from '../src/homeward/practice-trip';
import {boardPlayer,fieldSpot,parkPlayer,toss} from '../src/homeward/practice-players';

describe('R1 team blocking',()=>{
 it.each([[-14,5.6,-.19],[2,pickupX,0],[14,8.3,.2]])('keeps the queue apart until each child steps inside at z=%s',(z,x,angle)=>{
  const car={x,z,angle},c=schedule(stop-z,x);
  let gap=Infinity,jump=0;
  for(let t=0;t<c.board;t+=1/30){
   const row=Array.from({length:team},(_,i)=>boardPlayer(i,t,c,car));
   row.forEach((a,i)=>{
    if(!a)return;
    const b=row[i+1],prev=boardPlayer(i,t-1/30,c,car)!;
    if(b)gap=Math.min(gap,Math.hypot(a.x-b.x,a.z-b.z));
    jump=Math.max(jump,Math.hypot(a.x-prev.x,a.y-prev.y,a.z-prev.z));
   });
  }
  expect(gap).toBeGreaterThan(.53);expect(jump).toBeLessThan(.2);
  expect(boardPlayer(team-1,c.board,c,car)).toBeUndefined();
 });

 it.each([[-16,1.1,-.19],[0,dropX,0],[16,4.7,.18]])('forms a line facing the driver, then crosses the opening in order at z=%s',(z,x,angle)=>{
  const car={x,z,angle},c=schedule(stop,pickupX,drop-z,x);
  const queue=new Set<number>();
  let minGap=Infinity;
  for(let i=0;i<team;i++){
   const at=(t:number)=>parkPlayer(i,t,c,car)!;
   expect(at(c.stepOff+i*interval-.02)).toBeUndefined();
   const pose=at(c.salute+.57);queue.add(pose.z);
   expect(pose.salute).toBe(1);expect(Math.sin(pose.yaw)).toBeCloseTo(-1);
   const post=at(c.gate+i*fileGap);
   expect(post.x).toBeCloseTo(16);expect(post.z).toBeCloseTo(0);
   const spot=fieldSpot(i);
   expect(at(c.practice)).toMatchObject({...spot,stride:0});
   for(let t=c.stepOff+i*interval+.01;t<c.practice;t+=.04){
    const p=at(t),next=parkPlayer(i+1,t,c,car);
    if(i+1<team&&next)minGap=Math.min(minGap,Math.hypot(p.x-next.x,p.z-next.z));
   }
  }
  expect(queue.size).toBe(team);expect(minGap).toBeGreaterThan(.53);
 });

 it('trades ends, with a visible arc and a catch before the next wind-up',()=>{
  const release=toss(0,.47),apex=toss(0,.92),catcher=toss(0,1.37);
  expect(apex.y).toBeGreaterThan(Math.max(release.y,catcher.y));
  expect(catcher.catchBall).toBeGreaterThan(.8);
  expect(toss(0,1.5).air).toBe(false);
  expect(toss(0,2.17).forward).toBe(!release.forward);
  expect(Math.abs(toss(0,2.17).z-catcher.z)).toBeLessThan(.08);
  expect(toss(3,.47).air).toBe(false);
 });
});
