import {describe,expect,it} from 'vitest';
import {meetVehicle} from '../src/homeward/vehicle-contact';
import {newDrive as homeward} from '../src/homeward/drive';
import {newDrive} from '../src/wild-ridge-h1/drive';
import {newDriver} from '../src/wild-ridge-h1/traffic';
import {resolveTraffic} from '../src/wild-ridge-h1/contact';
import {playerHalf} from '../src/player-footprint';
import {newVerge,vergeContact} from '../src/wild-ridge-h1/shoulder';
import {rolling,shoulderState} from '../src/homeward/shoulder';
import {lanes} from '../src/homeward/network';
import {width,surface} from '../src/wild-ridge-h1/route';
import {newRace,saveRace,restoreRace} from '../src/wild-ridge-h1/race-session';
import {Group,Mesh,MeshStandardMaterial,PerspectiveCamera,Scene} from 'three';
import {fogBeam,daybreak} from '../src/wild-ridge-h1/daybreak';
import {fogLamps,sockets} from '../src/wild-ridge-h1/fog-lamps';

const dt=1/120;
describe('Wild Ridge fog',()=>{
 it('follows the immersion keys through jumps and returns to daylight',()=>{
  const sky=daybreak();
  for(const s of [0,5850,5900,5950,5960,6100,6280,6372,8150,6200,0]){
   sky.at(s);
   const t=Math.min(1,Math.max(0,(sky.weather.z-.16)/.34));
   expect(fogBeam(s)).toBeCloseTo(t*t*(3-2*t),9);
  }
 });
 it('lights a vehicle in the cloud while the player is clear, for either direction and every rig',()=>{
  const scene=new Scene(),car=new Group(),player=new Group(),eye=new PerspectiveCamera();
  const front=new MeshStandardMaterial({emissiveIntensity:.6});
  player.userData.optionBLights={front};
  const lamps=fogLamps(scene,player,2),mesh=scene.getObjectByName('ridge-fog-lamps') as Mesh;
  for(const kind of ['rival','car','bus','motorcycle','bicycle'] as const)for(const dir of [-1,1]){
   lamps.begin(5840,0,0,eye);
   eye.position.z=dir*35;car.rotation.y=dir===1?0:Math.PI;
   lamps.add(car,sockets(kind,1),6080,1,dir,0,eye);lamps.finish();
   expect(front.emissiveIntensity).toBe(.6);
   expect(mesh.visible).toBe(true);
   const g=mesh.geometry,count=g.drawRange.count;
   expect(count).toBeGreaterThan(0);
   const values=g.index!.array.slice(0,count);
   expect(Math.max(...values)).toBeLessThan(g.attributes.position.count);
   expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
   lamps.begin(6100,0,0,eye);lamps.finish();
   expect(front.emissiveIntensity).toBeGreaterThan(3);
   expect(mesh.visible).toBe(true);
   lamps.reset();expect(front.emissiveIntensity).toBe(.6);
   expect(mesh.visible).toBe(false);expect(g.drawRange.count).toBe(0);
  }
 });
});

describe('Wild Ridge runoffs',()=>{
 for(const [s,side,other,label] of [[1520,-1,6200,'草地'],[2430,1,7550,'碎石'],[2760,-1,20200,'砂土']] as const){
  it('uses Homeward tyre loading and return steering on '+label,()=>{
   const v=newVerge(),h=shoulderState();
   expect(surface(s,side*13).material).toBe(label);
   for(const [offset,axis] of [[-1.05,0],[-.92,0],[.3,-.1],[1.52,0],[1.5,.8],[-2,0]]){
    const a=vergeContact(v,s,side*(width(s)+offset),0,0,-side*axis,dt);
    const b=rolling(h,other,-lanes(other).edge-offset,0,0,60,axis,dt);
    expect(a.drag).toBeCloseTo(b,8);
    expect(a.steering?.authority??1).toBeCloseTo(h.authority,8);
    if(offset>0)expect(a.drag).toBeGreaterThan(0);
   }
  });
 }
 it('keeps the dry shelf, bridge and opposite paved side free of extra drag',()=>{
  for(const [s,x] of [[4430,-9],[9000,7],[1520,11]])expect(vergeContact(newVerge(),s,x,0,0,0,dt).drag).toBe(0);
 });
 it('resumes earlier saves with grip and rejects invalid recovery values',()=>{
  const r=newRace();r.drive.elapsed=1;
  const slot=saveRace(r);
  slot.player.verge.loss=5;
  expect(restoreRace(slot,1)).toBeUndefined();
  Reflect.deleteProperty(slot.player,'verge');
  expect(restoreRace(slot,1)?.drive.verge).toEqual(newVerge());
 });
});

describe('Wild Ridge civilian contacts',()=>{
 for(const [id,name] of [[1,'sedan'],[2,'oncoming car'],[13,'bus'],[6,'oncoming bus'],[7,'bicycle'],[3,'motorcycle']] as const){
  for(const rear of [false,true])it('matches Homeward on a '+(rear?'rear':'side')+' impact with '+name,()=>{
   // Both road frames are straight here. Keep the same speed, side slip
   // and body dimensions, including the sign of the other car's motion.
   const a=newDriver(id),d=newDrive(120),h=homeward(120);
   for(const m of [d.m,h.m])Object.assign(m,{speed:42,sideSpeed:rear?0:2.1,heading:rear?0:.05,lateral:1});
   a.x=a.fromX=1+(rear?.2:playerHalf.x+a.halfX-.045);
   a.s=d.s+(rear?playerHalf.z+a.halfZ-.06:0);a.from=a.s-a.dir*a.speed*dt;
   const oldS=d.s-42*dt,oldX=d.m.lateral-d.m.sideSpeed*dt;
   h.previous.s=oldS;h.previous.dt=dt;
   const target={s:a.s,x:a.x,speed:a.dir*a.speed,steer:0,touchingPlayer:false};
   const type=a.kind==='bicycle'?'bike':a.kind==='motorcycle'?'scooter':a.kind;
   expect(meetVehicle(h,target,type,a.halfX,a.halfZ,a.from,0)).toBe(rear?'rear':'side');
   const hit=resolveTraffic(d,oldS,oldX,{cars:[a],next:id+1,decision:0},dt,1);
   expect(hit?.rear).toBe(rear);
   expect(d.m.speed).toBeCloseTo(h.m.speed,9);
   expect(d.m.heading).toBeCloseTo(h.m.heading,9);
   expect(d.m.sideSpeed).toBeCloseTo(h.m.sideSpeed,9);
   expect(hit?.force).toBeCloseTo(h.impact!.force,9);
   if(a.dir>0&&!a.crash)expect(a.speed).toBeCloseTo(target.speed,9);
  });
 }
});
