import {describe,expect,it} from 'vitest';
import {Box3,Mesh,Scene,type BufferGeometry,type MeshStandardMaterial,type MeshBasicMaterial} from 'three';
import {actors} from '../src/homeward/traffic';
import {newDrive,tick} from '../src/homeward/drive';
import {HomewardPursuit,PursuitCar,encounters,rivalHalf,pursuitStation} from '../src/homeward/rival';
import {playerHalf} from '../src/player-footprint';
import {lanes} from '../src/homeward/network';
import {falcon,falconPaints} from '../src/homeward/falcon';
import {finish} from '../src/homeward/route';

const dt=1/120;
describe('Homeward rolling encounters',()=>{
 it('holds at the grid, waits for a clear approach, resets passes and skips earlier encounters',()=>{
  const d=newDrive(),blocked={active:true,s:592,x:0,halfX:20,halfZ:1,speed:0,d:0,at:592,contactAt:-Infinity,vx:0,steer:0,nextPlan:0,type:'car' as const};
  const ai=new HomewardPursuit([blocked],'red');
  d.s=460;ai.step(d,0);expect(ai.active).toBeUndefined();
  ai.step(d,dt);expect(ai.active).toBeUndefined();
  blocked.active=false;ai.step(d,dt);
  expect(ai.active?.paint).toBe('red');
  expect(ai.active!.s-d.s).toBeGreaterThan(125);
  d.s=ai.active!.s+9;
  expect(ai.step(d,dt)?.id).toBe(0);
  expect(ai.step(d,dt)).toBeUndefined();
  expect(ai.passes).toBe(1);
  ai.reset(8400);
  expect(ai.passes).toBe(0);expect(ai.active).toBeUndefined();
  d.start=d.s=8400;ai.step(d,dt);expect(ai.active).toBeUndefined();
  d.s=9240;ai.step(d,dt);expect(ai.active?.index).toBe(3);
  ai.choice='off';ai.reset(0);d.start=0;d.s=460;ai.step(d,dt);
  expect(ai.active).toBeUndefined();
 });
 it('brakes before a closed road, then finds the opening without a contact impulse',()=>{
  const car=new PursuitCar(2,5000,2,'silver');
  car.speed=78;
  const block={s:5160,x:0,speed:0,halfX:12,halfZ:2};
  const drive=(seconds:number)=>{
   for(let i=0;i<seconds*120;i++){
    if(i%12===0)car.plan([block]);
    car.advance(dt);
    if(Math.abs(car.s-block.s)<rivalHalf.z+block.halfZ&&Math.abs(car.x-block.x)<car.width+block.halfX)throw Error('overlap');
   }
  };
  drive(6);expect(car.s).toBeLessThan(block.s-4);expect(car.speed).toBeLessThan(.5);
  block.halfX=1.5;drive(6);expect(car.s).toBeGreaterThan(block.s+10);
 });
 it('does not pull out across an overtaking car',()=>{
  const r=new PursuitCar(0,565,0,'red');r.speed=65;
  r.plan([{s:657,x:0,halfX:1,halfZ:2,speed:18},{s:556,x:-4,halfX:1,halfZ:2,speed:79}]);
  expect(r.targetX).toBeGreaterThan(0);
 });
 it('keeps bodies apart on player contact even during cooldown',()=>{
  const d=newDrive();d.s=460;
  const ai=new HomewardPursuit([]);ai.step(d,dt);
  const r=ai.active!;d.s=r.s-4.1;d.m.speed=78;d.m.lateral=r.x;
  ai.step(d,dt);expect(d.impacts).toBe(1);
  d.s=r.s-4.1;ai.step(d,dt);expect(d.impacts).toBe(1);
  expect(r.s-d.s).toBeGreaterThan(4.6);
 });
 it.each([-1,1])('resolves a side squeeze at the island edge without jumping forward (%i)',side=>{
  const r=new PursuitCar(6,19100,4.95*side,'silver'),d=newDrive(19100);
  d.m.lateral=2.82*side;d.m.speed=r.speed=40;
  r.separate({s:d.s,x:d.m.lateral,speed:40,halfX:playerHalf.x,halfZ:playerHalf.z},r.x,d);
  expect(r.s).toBe(19100);
  expect(Math.abs(r.x-d.m.lateral)).toBeGreaterThan(r.width+playerHalf.x);
  expect(Math.abs(r.x)+r.width).toBeLessThan(lanes(r.s).edge);
 });
 it('keeps the finish gap during the five second celebration',()=>{
  const r=new PursuitCar(6,finish+9,0,'silver');
  expect(pursuitStation(r,finish-15,-1)).toBe(r.s);
  expect(pursuitStation(r,finish+49,2)).toBe(finish+58);
  expect(r.s).toBe(finish+9);
 });
 it.each([[50,0],[12,1]])('clears a stopped player %i m ahead without repeated impacts',(gap,hits)=>{
  const d=newDrive(17000),ai=new HomewardPursuit([]);
  d.m.lateral=2;
  const r=ai.active=new PursuitCar(5,d.s-gap,2,'red');
  r.speed=70;
  for(let i=0;i<12*120;i++){
   tick(d,dt,0,0,1);ai.step(d,dt);
  }
  expect(d.impacts).toBe(hits);
  expect(r.s).toBeGreaterThan(d.s+10);
 });
 it.each([52,83])('negotiates the live civilian pool at %i m/s',speed=>{
  const traffic=actors(new Scene()),d=newDrive(),ai=new HomewardPursuit(traffic.pool);
  // A long duel can legitimately outlast the next entry window. Approach each
  // one separately to exercise all seven, including the narrow island road.
  for(const [index,leg] of encounters.entries()){
   d.start=d.s=Math.max(0,leg.at-600);d.elapsed=0;
   traffic.reset();ai.reset(d.s);
   let seen=false;
   while(d.s<Math.min(finish,leg.at+2450)){
    d.m.speed=speed;d.m.lateral=-.4;d.s+=speed*dt;d.elapsed+=dt;
    traffic.update(d,dt,ai.active);ai.step(d,dt);
    if(seen&&!ai.active)break;
    if(!ai.active)continue;
    const r=ai.active;seen=true;
    if(r.index!==index)throw Error('wrong encounter');
    if(Math.abs(r.x)+r.width>lanes(r.s).edge)throw Error('off road at '+r.s);
    if(r.trafficContacts)throw Error('traffic contact at '+r.s);
   }
   expect(seen).toBe(true);
  }
 },20000);
 it('retains the wheels, glass and lights across paint changes',()=>{
  type Part=Mesh<BufferGeometry,MeshStandardMaterial|MeshBasicMaterial>;
  const car=falcon(),body=car.root.getObjectByName('Body') as Part;
  const bounds=new Box3().setFromObject(body);
  expect(bounds.max.z).toBeCloseTo(rivalHalf.z+.1,1);
  expect(bounds.max.x).toBeLessThan(rivalHalf.x+.25);
  const colours=()=>car.root.children.filter(c=>c!==body).map(c=>(c as Part).material.color.getHex());
  const baseline=colours();
  for(const color of ['red','silver'] as const){
   car.finish(color);
   expect(body.material.color.getHex()).toBe(falconPaints[color]);
   expect(colours()).toEqual(baseline);
  }
 });
});
