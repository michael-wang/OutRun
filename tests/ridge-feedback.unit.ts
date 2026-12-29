import {describe,expect,it,vi} from 'vitest';
import {meetVehicle} from '../src/homeward/vehicle-contact';
import {newDrive as homeward} from '../src/homeward/drive';
import {newDrive,advanceDrive} from '../src/wild-ridge-h1/drive';
import type {EngineSound} from '../src/sound';
import {shoulderFeedback} from '../src/wild-ridge-h1/shoulder-feedback';
import {newDriver,newFleet,advanceFleet} from '../src/wild-ridge-h1/traffic';
import {resolveTraffic} from '../src/wild-ridge-h1/contact';
import {playerHalf} from '../src/player-footprint';
import {newVerge,vergeContact,wheelPatches} from '../src/wild-ridge-h1/shoulder';
import {rolling,shoulderState} from '../src/homeward/shoulder';
import {lanes} from '../src/homeward/network';
import {laneEdge,rim,shoulders,shoulderAt,sample,surface} from '../src/wild-ridge-h1/route';
import {newRace,saveRace,restoreRace} from '../src/wild-ridge-h1/race-session';
import {Group,Mesh,MeshStandardMaterial,PerspectiveCamera,Scene,type Material} from 'three';
import {saloonBody,coachBody} from '../src/wild-ridge-h1/ridge-cabin';
import {tailMist,tailSocket} from '../src/wild-ridge-h1/tail-mist';
import {fogBeam,daybreak} from '../src/wild-ridge-h1/daybreak';
import {fogLamps,sockets} from '../src/wild-ridge-h1/fog-lamps';

const dt=1/120;
describe('Wild Ridge fog',()=>{
 it('keeps the tinted glazing separate from the cabin on every road vehicle body',()=>{
  for(const {shell,windows} of [coachBody(),...Array.from({length:8},(_,i)=>saloonBody(i))]){
   expect(windows.attributes.position.count).toBeGreaterThan(8);
   expect(shell.attributes.position.count).toBeGreaterThan(windows.attributes.position.count);
   expect(windows.attributes.position.array.every(Number.isFinite)).toBe(true);
   windows.dispose();shell.dispose();
  }
 });
 it('renders two occludable rear lenses through fog and none from the front or on clear road',()=>{
  const scene=new Scene(),lamps=tailMist(scene,1),cam=new PerspectiveCamera(),car=new Group();
  const mesh=scene.getObjectByName('ridge-tail-lights') as Mesh;
  const frame=(station:number,z:number)=>{
   cam.position.z=z;lamps.begin(station);
   lamps.add(car,tailSocket('bus',1),station+36,cam,1,false);lamps.finish();
   return mesh.geometry.drawRange.count;
  };
  expect(frame(6090,-36)).toBe(12);
  expect((mesh.material as Material).depthTest).toBe(true);
  expect(frame(6090,36)).toBe(0);expect(frame(2000,-36)).toBe(0);
  lamps.reset();expect(mesh.visible).toBe(false);
 });
 it('follows the immersion keys through jumps and returns to daylight',()=>{
  const sky=daybreak();
  for(const s of [0,5850,5900,5950,5960,6100,6280,6372,8150,6200,0]){
   sky.at(s);
   const t=Math.min(1,Math.max(0,(sky.weather.z-.16)/.34));
   expect(fogBeam(s)).toBeCloseTo(t*t*(3-2*t),9);
  }
 });
 it('meets a sedan in the cedar fog and shows two bright cores facing the driver',()=>{
  const d=newDrive(5180),fleet=newFleet(5180,false);
  d.m.speed=272/3.6;
  while(d.s<6260){
   d.s+=d.m.speed*dt;d.elapsed+=dt;advanceFleet(fleet,d,dt,false);
  }
  const sedan=fleet.cars.find(a=>a.dir<0&&a.kind==='car'&&a.s>d.s)!;
  expect(sedan.s-d.s).toBeGreaterThan(90);
  expect(sedan.s-d.s).toBeLessThan(180);
  const scene=new Scene(),player=new Group(),car=new Group(),eye=new PerspectiveCamera();
  player.userData.optionBLights={front:new MeshStandardMaterial()};
  const lamps=fogLamps(scene,player,2);
  const g=(scene.getObjectByName('ridge-fog-lamps') as Mesh).geometry;
  car.position.z=d.s-sedan.s;
  lamps.begin(d.s,0,0,eye);lamps.finish();
  const base=g.drawRange.count;
  lamps.add(car,sockets('car',4),sedan.s,0,-1,0,eye);lamps.finish();
  const bright=new Set<number>();
  for(let i=base;i<g.drawRange.count;i++){
   const j=g.index!.getX(i);
   if(g.attributes.color.getW(j)>1)bright.add(Math.sign(g.attributes.position.getX(j)));
  }
  expect(bright).toEqual(new Set([-1,1]));
  car.rotation.y=Math.PI;lamps.begin(d.s,0,0,eye);
  lamps.add(car,sockets('car',4),sedan.s,0,1,0,eye);lamps.finish();
  expect(g.drawRange.count).toBe(base);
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
 for(const [s,side,other,label] of [[380,-1,6200,'草地'],[3835,-1,7550,'碎石'],[4090,1,20200,'砂土']] as const){
  it('uses Homeward tyre loading and return steering on '+label,()=>{
   const v=newVerge(),h=shoulderState();
   expect(surface(s,side*9.5).material).toBe(label);
   for(const [offset,axis] of [[-1.05,0],[-.92,0],[.3,-.1],[1.52,0],[1.5,.8],[-2,0]]){
    const a=vergeContact(v,s,side*(laneEdge(s)+offset),0,0,-side*axis,dt);
    const b=rolling(h,other,-lanes(other).edge-offset,0,0,60,axis,dt);
    expect(a.drag).toBeCloseTo(b,8);
    expect(a.steering?.authority??1).toBeCloseTo(h.authority,8);
    if(offset>0)expect(a.drag).toBeGreaterThan(0);
   }
  });
 }
 it('replaces the single shoulder from paint to barrier only on the outside of a sweep',()=>{
  expect(shoulders.length).toBeGreaterThan(5);
  for(const {turn:s,side,start,end,kind} of shoulders){
   expect(side*sample(s).k).toBeLessThan(0);
   expect(shoulderAt(s,-side)).toBeUndefined();
   expect(shoulderAt(start-1,side)).toBeUndefined();
   expect(shoulderAt(end,side)).toBeUndefined();
   const edge=laneEdge(s);
   expect(surface(s,side*(edge-.01)).material).toBe('柏油');
   const mat=surface(s,side*(edge+.01)).material;
   expect(mat).not.toBe('柏油');
   for(let x=edge+.1;x<rim(s,side);x+=.2)expect(surface(s,side*x).material).toBe(mat);
   const patches:Parameters<typeof wheelPatches>[4]=[];
   const tyres=wheelPatches(s,side*(edge-.85),0,sample(s).k,patches);
   expect(patches.map(w=>w.kind)).toEqual([kind,kind]);
   expect(tyres.contact).toBeCloseTo(.5);
   expect(wheelPatches(s,-side*(edge+.7),0,0).contact).toBe(0);
  }
 });
 it('plays and emits from the loaded wheels, including when the centre is still on asphalt',()=>{
  const sound={prepareGrassSurface:vi.fn(),grassRoll:vi.fn(),surface:vi.fn()};
  const fx=shoulderFeedback(new Scene(),true,sound as unknown as EngineSound);
  const d=newDrive(895);
  Object.assign(d.m,{speed:71,lateral:laneEdge(d.s)-.65});
  for(let i=0;i<12;i++)fx.update(d,1/60,0,0);
  expect(sound.grassRoll).toHaveBeenLastCalledWith(71,2,0);
  expect(fx.stats().fragments).toBeGreaterThan(0);
  expect(fx.stats().dust).toBe(0);
  fx.clear();
  d.s=4090;
  for(let i=0;i<12;i++)fx.update(d,1/60,0,0);
  expect(sound.grassRoll).toHaveBeenLastCalledWith(71,0,0);
  expect(sound.surface).toHaveBeenLastCalledWith(71,1.52,1/60,.215);
  expect(fx.stats().dust).toBeGreaterThan(0);
  fx.clear();
  d.m.lateral=0;fx.update(d,1/60,0,0);
  expect(fx.stats()).toEqual({fragments:0,dust:0});
  expect(sound.surface).toHaveBeenLastCalledWith(71,0,1/60,0);
 });
 it('releases the rail when the driver holds the stick left at 302 km/h above the ford',()=>{
  for(const s of [4030,4060,4090])for(const hit of [false,true]){
   const d=newDrive(s);
   Object.assign(d.m,{speed:302/3.6,lateral:hit?rim(s,1)-1.09:9.25,heading:.022});
   if(hit)advanceDrive(d,dt,1,1,0);
   for(let i=0;i<180;i++){
    advanceDrive(d,dt,-1,1,0);
    if(i===83)expect(d.m.sideSpeed).toBeLessThan(-.75);
   }
   expect(d.hits).toBe(hit?1:0);
   expect(d.m.lateral).toBeLessThan(laneEdge(d.s)-1);
   expect(d.m.speed*3.6).toBeGreaterThan(210);
  }
 });
 it('keeps the dry shelf, bridge and opposite paved side free of extra drag',()=>{
  for(const [s,x] of [[4430,-9],[9000,7],[1520,11]])expect(vergeContact(newVerge(),s,x,0,0,0,dt).drag).toBe(0);
 });
 it('resumes earlier saves with grip and rejects invalid recovery values',()=>{
  const r=newRace();r.drive.elapsed=1;
  const slot=saveRace(r);
  slot.player.verge.loss=5;
  expect(restoreRace(slot,1)).toBeUndefined();
  slot.route='ridge-12000-v1';
  Reflect.deleteProperty(slot.player,'verge');
  const resumed=restoreRace(slot,1)!;
  expect(resumed.drive.verge).toEqual(newVerge());
  resumed.drive.s=5500;
  advanceFleet(resumed.fleet,resumed.drive,dt,false);
  expect(resumed.fleet.next).toBe(13);
  expect(resumed.fleet.cars.find(a=>a.id===12)?.s).toBeCloseTo(5980,0);
  expect(saveRace(resumed).route).toBe(slot.route);
  expect(newFleet(5500,false).next).toBe(12);
 });
});

describe('Wild Ridge civilian contacts',()=>{
 for(const [id,name,rear] of [[1,'sedan',false],[1,'sedan',true],[2,'oncoming car',true],
  [13,'bus',true],[6,'oncoming bus',false],[7,'bicycle',false],[3,'motorcycle',true]] as const){
  it('matches Homeward on a '+(rear?'rear':'side')+' impact with '+name,()=>{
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
