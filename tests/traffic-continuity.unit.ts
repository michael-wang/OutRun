import {it,expect} from 'vitest';
import * as THREE from 'three';
import {Traffic,trafficRecipe,TRAFFIC_LIMIT} from '../src/traffic';
import {createState} from '../src/handling';
import {straightRoad} from './fixtures/straight-road';

const sample=straightRoad(0,-1);

it('signals a visible moving car clearing the rear bumper exactly once, excluding jumps and contact',()=>{
 const traffic=new Traffic(new THREE.Scene(),sample,()=>7,3500,1);
 try{
  for(const collide of [false,true]){
   traffic.reset();traffic.update(0,350);
   const first=traffic.inspect().actors.find(a=>a.id===0)!;
   const lane=first.lateral>=0?-5:5,dt=1/60,speed=95;
   let d=first.distance-24,t=0,events=0,hit=false;
   traffic.reset();expect(traffic.update(0,d,lane,speed)).toBe(false);
   while(traffic.inspect().actors.some(a=>a.id===0)&&t<2){
    const before=d;d+=speed*dt;t+=dt;
    const actor=traffic.inspect().actors.find(a=>a.id===0)!;
    const x:number=collide&&!hit?actor.lateral:lane;
    if(traffic.update(t,d,x,speed))events++;
    if(collide&&!hit)hit=!!traffic.hit(t,{...createState(),distance:d,lateral:x,speed},{distance:before,lateral:x},dt);
    expect(traffic.update(t,d,x,speed)).toBe(false); // render pass at the same clock
   }
   expect(hit).toBe(collide);expect(events).toBe(collide?0:1);
  }
  traffic.reset();traffic.update(0,350);
  expect(traffic.update(1/60,2100,5,95)).toBe(false);
 }finally{traffic.dispose();}
});
it('keeps identities and a bounded pool through traffic changes and streaming re-entry',()=>{
 const traffic=new Traffic(new THREE.Scene(),sample,()=>7,70000,1);
 const capacity=trafficRecipe(1,70000).length;
 const last=new Map<number,{distance:number;speed:number;frame:number}>();
 let reentries=0,slow=false,fast=false,left=false,right=false,silent=false;
 try{
  // Let the opening traffic leave the forward window, then catch it again.
  // Cars already passed are retired, so a constant sprint never tests re-entry.
  const wait=45;
  for(let i=0;i<(600+wait)*10;i++){
   const time=i/10;
   const distance=350+Math.max(0,time-wait)*110;
   traffic.update(time,distance,1.75,time<wait?0:110);
   const now=traffic.inspect();
   expect(now.actors.length).toBeLessThanOrEqual(TRAFFIC_LIMIT);
   expect(now.laneChanges.length).toBeLessThanOrEqual(TRAFFIC_LIMIT);
   for(const change of now.laneChanges)if(change.active){
    if(change.silent)silent=true;
    else if(change.to>change.from)right=true;
    else if(change.to<change.from)left=true;
   }
   expect(now.historySize).toBeLessThanOrEqual(capacity);
   for(const actor of now.actors){
    if(actor.distance<distance+100){
     slow ||= actor.speed*3.6<70;
     fast ||= actor.speed*3.6>250;
    }
    const old=last.get(actor.id);
    if(old){
     const elapsed=(i-old.frame)/10;
     if(i>old.frame+1){
      // Offscreen traffic should continue from its last observed motion.
      const predicted=old.distance+old.speed*elapsed;
      expect(Math.abs(actor.distance-predicted),`re-entering actor ${actor.id}`).toBeLessThan(3);
      expect(actor.distance).toBeGreaterThan(old.distance);
      reentries++;
     }
     const jump=Math.abs(actor.distance-old.distance);
     if(jump>110*elapsed+3)throw new Error(`Actor ${actor.id} jumped ${jump} m in ${elapsed} s at ${time} s`);
    }
    last.set(actor.id,{distance:actor.distance,speed:actor.speed,frame:i});
   }
  }
  expect(reentries).toBeGreaterThan(0);
  expect({slow,fast,left,right,silent}).toEqual({slow:true,fast:true,left:true,right:true,silent:true});
 }finally{traffic.dispose();}
},20000);
it('collision sweeps use actual endpoints and require previously visible traffic',()=>{
 const traffic=new Traffic(new THREE.Scene(),sample,()=>7,70000,1);traffic.update(0,350);let a=traffic.inspect().actors.find(a=>a.id===0)!;
 const state={...createState(),distance:a.distance,lateral:a.lateral,speed:70};expect(traffic.hit(0,state,{distance:a.distance-20,lateral:a.lateral},.1)).toBeUndefined();
 traffic.update(.1,350);const next=traffic.inspect().actors.find(a=>a.id===0)!;expect(next.previousDistance).toBe(a.distance);expect(next.previousLateral).toBe(a.lateral);expect(next.previousVisible).toBe(true);
 state.distance=next.distance;const event=traffic.hit(.1,state,{distance:a.distance-20,lateral:a.lateral},.1);expect(event?.actorId).toBe(0);
 traffic.reset();expect(traffic.inspect().historySize).toBe(0);traffic.dispose();
});
it('fully overtaken traffic retires permanently and cannot reappear from behind when the player stops',()=>{
 const traffic=new Traffic(new THREE.Scene(),sample,()=>7,70000,1),seen=new Map<number,{distance:number;type:number}>(),retired=new Set<number>();
 let previous=new Set<number>();
 for(let i=0;i<1300;i++){
  const time=i/10,player=350+Math.min(time,80)*110;
  traffic.update(time,player,1.75,time<80?110:0);
  const actors=traffic.inspect().actors,next=new Set(actors.map(a=>a.id));
  for(const id of retired)expect(next.has(id),`retired car ${id} must not chase the player`).toBe(false);
  for(const a of actors){
   expect(a.distance+a.speed*.2).toBeGreaterThan(player-250);
   seen.set(a.id,{distance:a.distance,type:a.type});
  }
  for(const id of previous)if(!next.has(id)){
   const old=seen.get(id);
   if(old&&old.distance+5<player)retired.add(id);
  }
  previous=next;
 }
 expect(retired.size).toBeGreaterThan(0);
 // Long stationary wait: no previously passed car can return from the rear.
 for(let t=130;t<155;t+=.1){
  traffic.update(t,350+80*110,1.75,0);
  expect(traffic.inspect().actors.some(a=>retired.has(a.id))).toBe(false);
 }
 traffic.reset();expect(traffic.inspect().passedCount).toBe(0);
 traffic.dispose();
},20000);
it('streaming readiness cannot reveal a collidable actor inside the player envelope',()=>{
 let ready=false;const traffic=new Traffic(new THREE.Scene(),sample,()=>7,70000,1,()=>ready);traffic.update(0,350);const first=traffic.inspect().actors.find(a=>a.id===0)!;expect(first.visible).toBe(false);
 ready=true;traffic.update(.1,first.distance);const near=traffic.inspect().actors.find(a=>a.id===0)!;expect(near.visible).toBe(false);const state={...createState(),distance:near.distance,lateral:near.lateral,speed:60};expect(traffic.hit(.1,state,{distance:state.distance-20,lateral:state.lateral},.1)).toBeUndefined();
 traffic.update(.2,first.distance-200);const far=traffic.inspect().actors.find(a=>a.id===0)!;expect(far.visible).toBe(true);expect(far.previousVisible).toBe(false);traffic.dispose();
});
