import {describe,expect,it} from 'vitest';
import {Scene} from 'three';
import {approachRisk,laneConflict,overlaps,protest,type DriverSignals,type RoadProp} from '../src/civilian-driving';
import {roadUse} from '../src/road-object-use';
import {actors} from '../src/homeward/traffic';
import {trafficLine} from '../src/homeward/road-users';
import {newDrive} from '../src/homeward/drive';
import {PursuitCar} from '../src/homeward/rival';
import {RaceTrafficWorld} from '../src/race-traffic-world';
import {chooseMountainLine,newPassingState,propOccupancy,type RoadOccupant} from '../src/mountain/road-occupancy';
import {makeRanchRockfallTrack,trafficRockfall,ranchRockfallPose} from '../src/mountain/wr-r13-ranch-rockfall';

const dt=1/120;
const car={s:400,x:2,halfX:1,halfZ:2,speed:20};
const rock={...car,s:440,speed:0,...roadUse.boulder};
describe('shared civilian driving',()=>{
 it('ignores leaves, race markers and warning triangles even at contact',()=>{
  for(const use of [roadUse.leaves,roadUse.triangle,roadUse.raceMarker]){
   const prop={...rock,...use};
   expect(approachRisk(car,20,prop)).toBeUndefined();
   expect(laneConflict(car,prop,2,2)).toBe(false);
   expect(overlaps(car,{...prop,s:400})).toBe(false);
  }
  expect(approachRisk(car,20,rock)?.limit).toBeLessThan(20);
  expect(laneConflict(car,{...car,s:352,x:-2,speed:53},-2,2)).toBe(true);
 });
 it('predicts an animal entering the lane and leaves a clear crossing alone',()=>{
  const deer={...rock,...roadUse.animal,x:-7,vx:5};
  expect(approachRisk(car,20,deer)?.blocked).toBe(true);
  expect(approachRisk(car,20,{...deer,vx:-5})).toBeUndefined();
 });
 it('warns once in a continuous queue, then rearms on a new threat',()=>{
  const a:DriverSignals={};
  for(let t=0;t<14;t+=.1)protest(a,t,12);
  expect(a.hornAt).toBe(0);
  protest(a,17,10);expect(a.hornAt).toBe(17);
 });
 it('keeps the moving rock on the real contact path and retires it after impact',()=>{
  const track=makeRanchRockfallTrack(()=>0),props:RoadProp[]=[];
  trafficRockfall(track,{age:null,contact:false},props);
  trafficRockfall(track,{age:3,contact:true},props);
  expect(props).toHaveLength(0);
  trafficRockfall(track,{age:3,contact:false},props);
  const p=ranchRockfallPose(track,3);
  expect(props[0]).toMatchObject({avoid:true,s:p.station,x:p.u,halfX:.57});
 });
 it('brakes for crossing wildlife on the same road but not under a bridge',()=>{
  const me:RoadOccupant={id:'bus',station:400,x:2,width:2,length:4,speed:20,surface:'race'};
  const prop=propOccupancy({...rock,...roadUse.animal,x:-7,vx:5},'deer');
  const decide=(obstacle:RoadOccupant)=>chooseMountainLine(me,2,20,dt,newPassingState(),[obstacle]);
  const risk=decide(prop);
  expect(risk.warning).toBe(true);expect(risk.speed).toBeLessThan(20);
  expect(decide({...prop,surface:'upper'})).toMatchObject({speed:20,warning:false});
  expect(decide({...prop,avoid:false})).toMatchObject({speed:20,warning:false});
 });
 it('feeds the same authored props to highway traffic without creating phantom collisions',()=>{
  const road=new RaceTrafficWorld([{id:0,type:0,distance:400,speed:20,group:0,startLane:2}],
   1,9000,()=>7,()=>({width:2,length:4}),true,false);
  const c=road.cars[0];
  road.advance(dt,[],undefined,[{...rock,s:400,...roadUse.triangle}]);
  expect(c.speed).toBe(20);
  road.advance(.2,[],undefined,[{...rock,s:430}]);
  expect(c.hornAt).toBeDefined();expect(c.speed).toBeLessThan(20);
  road.advance(.21,[],undefined,[{...rock,s:c.distance}]);
  expect(c.stationary).toBeFalsy();
  expect(c.speed).toBeLessThan(12);
  road.advance(3);
  expect(c.speed).toBeGreaterThan(12);
 });
 it('separates overlapping traffic bodies and restores their cruise after the deflection',()=>{
  const road=new RaceTrafficWorld([0,1].map(id=>({id,type:0,distance:400+id*3,speed:20,group:id,startLane:2})),
   1,9000,()=>7,()=>({width:2,length:4}),true,false);
  road.advance(dt);
  const saved=road.snapshot();
  expect(saved.cars.every(c=>!c.stationary&&c.speed>0&&c.crashedAt===undefined)).toBe(true);
  expect(saved.cars[0].sideVelocity*saved.cars[1].sideVelocity).toBeLessThan(0);
  road.advance(8);
  for(const c of road.snapshot().cars){
   expect(c.distance).toBeGreaterThan(440);
   expect(Math.abs(c.sideVelocity)).toBeLessThan(.2);
  }
 });
});

function delivery(){
 const scene=new Scene(),traffic=actors(scene),d=newDrive(7658);
 const a=traffic.pool.find(c=>c.at===6970)!;
 a.active=true;a.s=7616;a.x=trafficLine(a,a.s);
 d.m.lateral=a.x;
 const step=(speed:number,props:RoadProp[]=[],rival?:PursuitCar)=>{
  d.m.speed=speed;d.previous.s=d.s;d.s+=speed*dt;d.elapsed+=dt;
  traffic.update(d,dt,rival,props);
 };
 return {a,d,scene,traffic,step};
}
describe('Homeward fruit truck approaching a slow driver',()=>{
 it.each(['player','rival','civilian','wreck'])('uses the open lane, clears the %s, then returns',kind=>{
  const {a,d,traffic,step}=delivery();
  const x=a.x;
  const gt=kind==='rival'?new PursuitCar(0,d.s,x,'red'):undefined;
  if(gt)gt.speed=15/3.6;
  const lead=traffic.pool.find(c=>c.at===4100)!;
  if(kind==='civilian'||kind==='wreck'){
   Object.assign(lead,{s:d.s,x,d:a.d,v:15/3.6,speed:15/3.6,active:true});
   if(kind==='wreck'){lead.crashedAt=0;lead.speed=0;}
  }
  if(kind!=='player')d.m.lateral=-5;
  let minX=x,warnings=0;
  for(let i=0;i<14/dt;i++){
   if(gt)gt.s+=gt.speed*dt;
   step(15/3.6,[],gt);
   if(a.hornAt===d.elapsed)warnings++;
   minX=Math.min(minX,a.x);
  }
  expect(warnings).toBe(1);expect(minX).toBeLessThan(x-3);
  expect(d.impacts).toBe(0);expect(a.crashedAt).toBeUndefined();
  expect(a.s).toBeGreaterThan(d.s+10);expect(a.x).toBeCloseTo(trafficLine({...a,offset:0},a.s),1);
 });
 it('queues behind a completely blocked road and moves again once clear',()=>{
  const {a,d,step}=delivery();d.m.lateral=-5;
  const wall={...rock,s:7658,x:0,halfX:16};
  for(let i=0;i<8/dt;i++)step(0,[wall]);
  expect(a.s).toBeLessThan(wall.s-wall.halfZ-a.halfZ);expect(a.speed).toBeCloseTo(0,1);
  expect(a.crashedAt).toBeUndefined();
  for(let i=0;i<6/dt;i++)step(0);
  expect(a.s).toBeGreaterThan(wall.s+15);expect(a.speed).toBeGreaterThan(10);
 });
 it('brakes for a stationary player, then resumes without leaving a wreck',()=>{
  const {a,d,traffic,step}=delivery();
  d.s=a.s+3;step(0);
  expect(d.impacts).toBe(1);expect(a.speed).toBe(0);expect(a.crashedAt).toBeUndefined();
  const at=a.s;
  d.m.lateral=-7;
  for(let i=0;i<4/dt;i++)step(0);
  expect(a.s).toBeGreaterThan(at+10);expect(a.speed).toBeGreaterThan(6);expect(d.impacts).toBe(1);
  traffic.reset();expect(a.crashedAt).toBeUndefined();expect(a.speed).toBe(a.v);
 });
});
