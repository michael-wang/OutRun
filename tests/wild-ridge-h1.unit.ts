import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {arcadeChase,poseArcadeChase} from '../src/arcade/chase-rig';
import {playerEdgeReach} from '../src/player-footprint';
import {bridge,finish,point,retryAt,rim,road,sample,sections,starts,surface,width} from '../src/wild-ridge-h1/route';
import {makeLand} from '../src/wild-ridge-h1/land';
import {breach,oldRoadPoint} from '../src/wild-ridge-h1/old-road';
import {wallPoint} from '../src/wild-ridge-h1/relief';
import {marked} from '../src/wild-ridge-h1/world';
import {newDrive,tick} from '../src/wild-ridge-h1/drive';
import {pilot} from './wild-ridge-h1.pilot.mjs';

const K=Array.from({length:finish+200},(_,i)=>sample(i).k);
const sharp=marked.filter(b=>b.sharp);

// Isolate the authored line of sight. The Chrome drive covers movement, props and HUD.
function chaseView(s:number,land:ReturnType<typeof makeLand>){
 const rig=arcadeChase(80,0,0,0),camera=new PerspectiveCamera(rig.fov,16/9,.1,8000),aim=new Vector3();
 poseArcadeChase(rig,s,road,camera.position,aim,point(s),camera.fov,camera.aspect);
 camera.lookAt(aim);camera.updateMatrixWorld();
 return (target:Vector3)=>{
  let gap=Infinity;
  const v=new Vector3();
  for(let i=1;i<=400;i++){
   v.lerpVectors(camera.position,target,i/400);
   gap=Math.min(gap,v.y-land.at(v.x,v.z));
  }
  expect(gap).toBeGreaterThan(0);
  const projected=target.clone().project(camera);
  expect(Math.abs(projected.z)).toBeLessThan(1);
  expect(Math.abs(projected.y)).toBeLessThan(.8);
  return projected;
 };
}
function run(start:number,flat=false){
 const d=newDrive(start),apex:number[]=[],braking=new Set<number>(),impacts=new Set<number>();
 let clearance=Infinity,approachBraking=false,approachSpeed=Infinity;
 while(d.s<finish&&d.elapsed<250){
  const {axis,gas,brake}=pilot(d.s,d.m,K,flat);
  tick(d,1/120,axis,gas,brake);
  if(d.s>=7900&&d.s<=bridge[1]&&brake)approachBraking=true;
  if(d.s>=8100&&d.s<=bridge[1])approachSpeed=Math.min(approachSpeed,d.m.speed*3.6);
  const zone=sharp.find(b=>d.s>b.entry-150&&d.s<b.entry+b.length+25);
  if(zone){
   const center=zone.entry+zone.length/2;
   if(brake)braking.add(center);
   if(d.impact)impacts.add(center);
  }
  const {lateral,heading,rotation}=d.m;
  clearance=Math.min(clearance,rim(d.s,Math.sign(lateral))-Math.abs(lateral)-playerEdgeReach(heading+rotation));
  if(d.s>=[5740,6760,7740][apex.length])apex.push(d.m.speed*3.6);
 }
 return {d,apex,clearance,braking,impacts,approachBraking,approachSpeed};
}

describe('Wild Ridge H1',()=>{
 it('keeps the route, both recoverable edges and the deck above the same valley',()=>{
  const land=makeLand();
  let clear=Infinity,span=Infinity,grade=0,step=0;
  for(let s=0;s<=finish;s++){
   const p=sample(s);
   grade=Math.max(grade,Math.abs(p.g));
   step=Math.max(step,point(s).distanceTo(point(s-1)));
   for(const sign of [-1,1])for(const r of [0,.5,.9,1]){
    const v=point(s,sign*rim(s,sign)*r);
    clear=Math.min(clear,v.y-land.at(v.x,v.z));
    if(s>bridge[0]+35&&s<bridge[1]-35)span=Math.min(span,v.y-land.at(v.x,v.z));
   }
  }
  expect(clear).toBeGreaterThan(1.5);
  expect(span).toBeGreaterThan(20);
  const middle=point((bridge[0]+bridge[1])/2);
  expect(middle.y-land.at(middle.x,middle.z)).toBeGreaterThan(300);
  expect(grade).toBeLessThan(.12);
  expect(step).toBeLessThan(1.01);
  expect(width(9000)).toBeLessThan(width(8400));
  expect(sections.map(([s])=>sample(s).y)).toEqual([850,760,600,620,870,900]);
  expect(sample(finish).y).toBe(1020);
 });
 it('frames both ends and towers across the valley before the turn onto the deck',()=>{
  const land=makeLand(),[a,b]=bridge;
  for(let s=7920;s<=8260;s+=20){
   const view=chaseView(s,land);
   const targets=[point(a),point(a+28,0,30),point((a+b)/2),point(b-28,0,30),point(b)];
   const x=targets.map(p=>view(p).x);
   expect(x).toEqual([...x].sort((u,v)=>u-v));
   expect(x[0]).toBeGreaterThan(0);
   expect(x[4]).toBeLessThan(.95);
   expect(x[4]-x[0]).toBeGreaterThan(.39);
  }
  for(let s=a;s<=b;s++)expect(Math.abs(sample(s).bank)).toBe(0);
 });
 it('leaves the two broken road ends visible below and left of the crossing',()=>{
  const land=makeLand(),[a,b]=bridge;
  const ends=breach.map(u=>oldRoadPoint(u));
  for(const p of ends){
   const drop=point(a).y-p.y;
   expect(drop).toBeGreaterThan(50);
   expect(drop).toBeLessThan(70);
  }
  for(const s of [a,a+80,(a+b)/2,b-100]){
   const [left,right]=ends.map(chaseView(s,land));
   expect(left.x).toBeGreaterThan(-.95);
   expect(right.x).toBeLessThan(-.3);
   expect(right.x-left.x).toBeGreaterThan(.065);
   expect(Math.max(left.y,right.y)).toBeLessThan(-.1);
  }
 });
 it('keeps cut faces beyond the uphill rail and overhead rock above the chase camera',()=>{
  const land=makeLand();
  let headroom=Infinity,margin=Infinity;
  for(let s=1528;s<=3624;s+=4){
   const road=sample(s);
   for(let j=0;j<15;j++){
    const v=wallPoint(land,s,j);
    const x=(v.x-road.x)*Math.cos(road.h)+(v.z-road.z)*Math.sin(road.h);
    const clearance=v.y-road.y-x*road.bank;
    if(x<rim(s,1))headroom=Math.min(headroom,clearance);
    if(clearance<4)margin=Math.min(margin,x-rim(s,1));
   }
  }
  expect(headroom).toBeGreaterThan(6);
  expect(headroom).toBeLessThan(15);
  expect(margin).toBeGreaterThan(1);
 });
 it('keeps both dry shelves wide enough for the entire car and models a wet crossing',()=>{
  for(let s=4200;s<=5000;s++){
   const t=Math.max(0,Math.min(1,(s-4200)/140,(4980-s)/140));
   expect(width(s)).toBeCloseTo(5.3+5.6*t*t*(3-2*t),8);
  }
  for(const [s,side] of [[4430,-1],[4730,1]]){
   expect(surface(s,0).wet).toBe(1);
   for(let i=-40;i<=40;i++){
    expect(surface(s+i,side*6.9).wet).toBe(0);
    expect(rim(s+i,side)).toBeGreaterThan(9.5);
   }
   const runAt=(x:number)=>{
    const d=newDrive(s-9);d.m.speed=55;d.m.lateral=x;
    for(let i=0;i<36;i++)tick(d,1/120,0,0,0);
    return d;
   };
   expect(runAt(0).m.speed).toBeLessThan(runAt(side*8.1).m.speed-1);
  }
 });
 it('rewards controlled braking and provides acceleration between the hairpins',()=>{
  const {d,apex,clearance,braking,approachBraking,approachSpeed}=run(0),pinned=run(0,true);
  const targets=[1520,2430,3200,5740,6760,7740,9780,10250,11220];
  expect([...braking]).toEqual(targets);
  expect(approachBraking).toBe(false);
  expect(approachSpeed).toBeGreaterThan(270);
  expect([...pinned.impacts]).toEqual(targets);
  expect(d.clock.outcome).toBe('finish');
  expect(d.clock.events.map(e=>e.at)).toEqual([2200,4200,5000,8400,9600,finish]);
  expect(d.hits).toBe(0);
  expect(clearance).toBeGreaterThan(.25);
  expect(d.peak*3.6).toBeGreaterThan(295);
  expect(apex[1]).toBeLessThan(apex[0]);expect(apex[0]).toBeLessThan(apex[2]);
  expect(pinned.d.hits).toBeGreaterThan(0);
  expect(pinned.d.elapsed).toBeGreaterThan(d.elapsed);
  expect(pinned.clearance).toBeGreaterThanOrEqual(-1e-5);
 });
 it('does not advance a retry past the last visited start',()=>{
  expect(retryAt(5010)).toBe(3810);
  expect(retryAt(5180)).toBe(5180);
  for(const [s] of starts){
   expect(retryAt(s)).toBe(s);
   const {d}=run(s);
   expect(d.clock.outcome).toBe('finish');
   expect(d.hits).toBe(0);expect(d.start).toBe(s);
  }
 });
 it('does not bounce repeatedly or pass through the wall under sustained steering',()=>{
  const d=newDrive(5180);
  let clearance=Infinity;
  for(let i=0;i<120*50;i++){
   tick(d,1/120,1,1,0);
   const m=d.m;
   clearance=Math.min(clearance,rim(d.s,Math.sign(m.lateral))-Math.abs(m.lateral)-playerEdgeReach(m.heading+m.rotation));
  }
  expect(clearance).toBeGreaterThanOrEqual(-1e-5);
  expect(d.s).toBeGreaterThan(5900);
  expect(d.hits).toBeGreaterThan(0);
  expect(d.hits).toBeLessThan(30);
 });
});
