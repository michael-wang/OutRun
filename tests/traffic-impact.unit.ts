import {it,expect} from 'vitest';
import * as THREE from 'three';
import {Traffic,TRAFFIC_TYPES,trafficRecipe} from '../src/traffic';
import {TrafficImpact,sweptContact,sweptVehicleContact} from '../src/traffic-impact';
import {createState} from '../src/handling';
import {SkidFeedback} from '../src/skid-feedback';
const sample=(d:number)=>({position:new THREE.Vector3(0,0,d),right:new THREE.Vector3(1,0,0),tangent:new THREE.Vector3(0,0,1),roadHeading:0,curvature:0});
it('sweeps fast crossings and rejects clean overtakes',()=>{
 expect(sweptContact(0,-20,0,20,3,6)?.kind).toBe('rear');expect(sweptContact(4,0,2,0,3,6)?.kind).toBe('side');expect(sweptContact(4,-20,4,20,3,6)).toBeUndefined();
});
it('all four vehicle types separate once, stop on impact and reset',()=>{
 for(let type=0;type<4;type++)for(const kind of ['side','rear']){
  const scene=new THREE.Scene(),traffic=new Traffic(scene,sample,()=>7,69000,1),motion=new TrafficImpact();
  traffic.update(0,trafficRecipe(1,69000).find(a=>a.type===type)!.distance-100);traffic.update(.001,trafficRecipe(1,69000).find(a=>a.type===type)!.distance-100);const a=traffic.inspect().actors.find(a=>a.type===type)!;expect(a).toBeDefined();
  const spec=TRAFFIC_TYPES[type],s={...createState(),speed:75,lateral:a.lateral+(kind==='side'?2:0),distance:a.distance-(kind==='side'?0:spec.length/2+2)};
  const event=traffic.hit(0,s,{distance:s.distance-(kind==='rear'?8:0),lateral:s.lateral+(kind==='side'?2:0)},.05)!;expect(event.kind).toBe(kind);motion.kick(s,event);const initialSpeed=s.speed;let peakSlide=0;
  const events=[event];let maxOffset=0,maxYaw=0,skid=false;const feedback=new SkidFeedback();
  for(let i=1;i<=120;i++){
   const previous={distance:s.distance,lateral:s.lateral};s.distance+=s.speed/60;motion.update(s,1/60,7);traffic.update(i/60,s.distance);const next=traffic.hit(i/60,s,previous,1/60,1.55,2.8,motion.yaw);if(next){events.push(next);motion.kick(s,next);}
   const r=traffic.inspect().reactions.find(r=>r.id===a.id);if(r){maxOffset=Math.max(maxOffset,Math.abs(r.offset));maxYaw=Math.max(maxYaw,Math.abs(r.yaw));}
   peakSlide=Math.max(peakSlide,motion.slide);
   skid ||= feedback.update(s.speed,0,1/60,0,0,motion.slide)>0;
  }
  expect(initialSpeed).toBeLessThan(75);expect(maxOffset).toBeGreaterThan(.2);expect(maxYaw).toBeGreaterThan(.02);expect(events.filter(e=>e.actorId===a.id).length,JSON.stringify(events)).toBe(1);if(kind==='rear'){
   // The impulse still loads the tyres. Once the bumpers lock, the driver
   // cannot build launch speed or leave a high-speed skid at a standstill.
   expect(peakSlide).toBeGreaterThan(1.2);
   expect(s.speed).toBe(0);expect(skid).toBe(false);
  }
  for(let i=121;i<900;i++)traffic.update(i/60,s.distance);
  expect(traffic.inspect().reactions.every(r=>Math.abs(r.offset)<.01)).toBe(true);
  traffic.update(20,12000);expect(traffic.inspect().reactions).toHaveLength(0);traffic.reset();motion.reset();expect(motion.velocity).toBe(0);expect(traffic.inspect().impacts).toBe(0);traffic.dispose();expect(scene.children).toHaveLength(0);
 }
});
it('a rear strike reduces the front moving vehicle more than the follower',()=>{
 const traffic=new Traffic(new THREE.Scene(),sample,()=>8.75,10000,804);
 const first=trafficRecipe(804,10000)[0];
 traffic.update(0,first.distance-70,0,0);
 traffic.update(.001,first.distance-70,0,0);
 const car=traffic.inspect().actors.find(r=>r.id===first.id)!;
 expect(car).toBeDefined();
 const frontBefore=car.speed;
 const player={...createState(),distance:car.distance-4.5,lateral:car.lateral,speed:76};
 const event=traffic.hit(.001,player,{distance:car.distance-15,lateral:car.lateral},.05);
 expect(event?.kind).toBe('rear');
 expect(event?.playerIsTrailing).toBe(true);
 const frontAfter=traffic.inspectWorld().rows.find(row=>row.id===car.id)!.speed;
 expect(frontAfter).toBeLessThan(frontBefore);
 const impact=new TrafficImpact();impact.kick(player,event!);
 const frontLoss=1-frontAfter/frontBefore;
 const rearLoss=1-player.speed/76;
 expect(frontLoss).toBeGreaterThan(rearLoss);
 expect(impact.velocity).not.toBe(0);
 traffic.dispose();
});
it('shared feedback requires sustained actual slide, including a straight road',()=>{
 const s=new SkidFeedback();for(let i=0;i<120;i++)expect(s.update(70,1,1/60,0,1,0)).toBe(0);
 for(let i=0;i<5;i++)expect(s.update(45,0,1/60,0,0,5)).toBe(0);
 for(let i=0;i<10;i++)s.update(45,0,1/60,0,0,5);expect(s.intensity).toBeGreaterThan(.5);
 for(let i=0;i<30;i++)s.update(45,0,1/60,0,0,0);expect(s.intensity).toBe(0);
});

it('tiny integration remainders do not interrupt collision skid persistence',()=>{const m=new TrafficImpact(),s={...createState(),speed:60},skid=new SkidFeedback();m.kick(s,{actorId:0,type:0,kind:'rear',side:1,distance:0,lateral:0,severity:1});for(let i=0;i<12;i++)for(const dt of [1/120,0.00003]){m.update(s,dt,7);skid.update(60,0,dt,0,0,m.slide);}expect(skid.intensity).toBeGreaterThan(.5);});

it('rejects an empty rotated corner that the former padded coast box hit',()=>{
 const scene=new THREE.Scene(),traffic=new Traffic(scene,sample,()=>7,69000,1);
 const target=trafficRecipe(1,69000).find(a=>a.type===0)!;
 traffic.update(0,target.distance-50);traffic.update(.001,target.distance-50);
 const a=traffic.inspect().actors.find(a=>a.id===target.id)!;
 const spec=TRAFFIC_TYPES[0],heading=-.45,w=1.1,l=2.42;
 const px=a.lateral+2.5,pz=a.distance-3.8;
 const player={...createState(),speed:75,lateral:px,distance:pz};
 const oldWidth=w*Math.cos(heading)+l*Math.abs(Math.sin(heading))+spec.width/2+.12;
 const oldLength=l*Math.cos(heading)+w*Math.abs(Math.sin(heading))+spec.length/2+.12;
 expect(sweptContact(2.5,-3.8,2.5,-3.8,oldWidth,oldLength)).toBeDefined();
 expect(traffic.hit(.001,player,{distance:pz,lateral:px},.01,w,l,heading)).toBeUndefined();
 expect([player.distance,player.lateral,traffic.inspect().impacts]).toEqual([pz,px,0]);
 expect(sweptVehicleContact(0,-22,0,12,w,l,.45,spec.width/2,spec.length/2,0)?.kind).toBe('rear');
 traffic.dispose();
});
