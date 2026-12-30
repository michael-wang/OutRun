import {describe,expect,it} from 'vitest';
import {Euler,Vector3} from 'three';
import {drop,dropX,pickupX} from '../src/homeward/practice-road';
import {stop} from '../src/homeward/town-road';
import {fileGap,interval,schedule,team} from '../src/homeward/practice-trip';
import {boardPlayer,parkPlayer} from '../src/homeward/practice-players';
import {contact,elbowAt,exchange,fieldHeight,fieldPose,fieldSpot,playerScale,release,stagger,toss} from '../src/homeward/practice-catch';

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

 it('loads the back leg, steps with the opposite foot and follows through across the body',()=>{
  const wind=fieldPose(0,.30)!,throwing=fieldPose(0,release)!,follow=fieldPose(0,.69)!;
  expect(wind.turn).toBeLessThan(-1);
  expect(wind.arm.y).toBeGreaterThan(.5);
  expect(wind.arm.z).toBeLessThan(0);
  expect(throwing.left).toBeGreaterThan(throwing.right);
  expect(throwing.lift).toBe(0);
  expect(follow.shift).toBeGreaterThan(throwing.shift);
  expect(follow.arm.x).toBeGreaterThan(0);
  expect(follow.arm.y).toBeLessThan(.15);
  const receiver=fieldPose(4,contact)!,give=fieldPose(4,1.535)!;
  expect(receiver.arm.distanceTo(receiver.glove)).toBeLessThan(.23);
  expect(give.glove.z).toBeLessThan(receiver.glove.z);
 });
 it('keeps both elbows on a continuous path while separating the hands and turning',()=>{
  for(const side of [-1,1]){
   let last:Vector3|undefined,peak=0;
   for(let i=0;i<=2*exchange*120;i++){
    const a=fieldPose(0,i/120)!;
    const shoulder=new Vector3(side*.171,.367,0).applyEuler(new Euler(a.lean,a.turn,0,'XYZ'));
    const elbow=elbowAt(shoulder,side<0?a.arm:a.glove,side,side<0?a.elbow:0);
    if(last)peak=Math.max(peak,elbow.distanceTo(last));
    last=elbow;
   }
   expect(peak).toBeLessThan(.08);
  }
 });
 it.each([0,1,2,3])('meets each hand without teleporting on either pass of lane %i',lane=>{
  for(const reverse of [false,true]){
   const t=lane*stagger+(reverse?exchange:0);
   const start=toss(lane,t+release),end=toss(lane,t+contact),apex=toss(lane,t+.92);
   expect(apex.y).toBeGreaterThan(Math.max(start.y,end.y)+.75);
   for(const mitt of [false,true]){
    const i=lane+(mitt===reverse?0:4),scale=playerScale(7-i),dir=i<4?-1:1;
    const spot=fieldSpot(i),pose=fieldPose(i,t+(mitt?contact:release))!;
    const hand=mitt?pose.glove:pose.arm,ball=mitt?end:start;
    expect(ball.x).toBeCloseTo(spot.x+dir*hand.x*scale);
    expect(ball.y).toBeCloseTo(fieldHeight(spot.x,spot.z)+(pose.hips+hand.y+(mitt?.073:.042))*scale);
    expect(ball.z).toBeCloseTo(spot.z+dir*(pose.shift+hand.z+(mitt?.108:.061))*scale);
   }
   for(const boundary of [release,contact,exchange]){
    const a=toss(lane,t+boundary-.0001),b=toss(lane,t+boundary+.0001);
    expect(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)).toBeLessThan(.005);
   }
  }
  expect(toss(0,1.5).air).toBe(false);
  expect(toss(0,2.17).forward).toBe(false);
  expect(toss(3,.47).air).toBe(false);
 });
});
