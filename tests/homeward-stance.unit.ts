import {it,expect} from 'vitest';
import {Group,InstancedBufferGeometry,Mesh,Scene,Vector3} from 'three';
import {sample,roadGrade} from '../src/homeward/route';
import {roadStance} from '../src/homeward/stance';
import {tireWake} from '../src/homeward/tire-wake';

function runWake(hz:number,lock:number,slide:number,wet=0){
 const scene=new Scene(),wake=tireWake(scene),up=new Vector3(-.08,1,.04).normalize();
 const feet=[-1,1].flatMap(side=>[true,false].map(rear=>({side,rear,surface:[side,0,0],onRoad:true})));
 function step(frame:number){
  for(const c of feet){
   const z=(c.rear?1:-1)-60*frame/hz;
   c.surface=[c.side,.08*c.side-.04*z,z];
  }
  wake.update(frame/hz,60,lock,slide,feet,up,wet);
 }
 for(let i=0;i<=hz/2;i++)step(i);
 const smoke=scene.getObjectByName('tire-smoke') as Mesh<InstancedBufferGeometry>;
 const marks=scene.getObjectByName('tire-marks') as Mesh<InstancedBufferGeometry>;
 return {wake,smoke,marks,step,feet,geo:smoke.geometry};
}

it('spaces smoke by distance along banked skid marks regardless of display rate',()=>{
 const {geo,marks}=runWake(60,1,0),slow=runWake(30,1,0).geo;
 const ends=(g:InstancedBufferGeometry)=>Array.from({length:g.instanceCount},(_,i)=>{
  const a=g.attributes.endAt;
  expect(a.getY(i)).toBeCloseTo(.08*a.getX(i)-.04*a.getZ(i),5);
  return a.getZ(i).toFixed(3);
 }).sort();
 expect(geo.attributes.startAt).toBe(marks.geometry.attributes.startAt);
 expect(ends(geo)).toEqual(ends(slow));
 expect(new Set(ends(geo)).size).toBeGreaterThan(90);
});

it('uses both axles under lock, rear only under slide, and leaves room for wet spray',()=>{
 const {geo}=runWake(60,0,1),wet=runWake(60,0,1,1).geo;
 expect(runWake(60,0,0).smoke.visible).toBe(false);
 expect(geo.instanceCount).toBeGreaterThan(45);
 expect(runWake(60,1,0).geo.instanceCount).toBeGreaterThan(1.8*geo.instanceCount);
 for(let i=0;i<geo.instanceCount;i++){
  expect(Math.abs(geo.attributes.slip.getZ(i))).toBe(2);
  expect(wet.attributes.slip.getY(i)).toBeLessThan(.2*geo.attributes.slip.getY(i));
 }
});

it('recycles the wake, drops off-road links and clears both layers on restart',()=>{
 const {geo,step,feet,marks,smoke,wake}=runWake(60,1,0);
 for(let i=31;i<=300;i++)step(i);
 expect(geo.instanceCount).toBe(768);
 for(const c of feet)c.onRoad=false;
 for(let i=301;i<=360;i++)step(i);
 expect(smoke.visible).toBe(false);
 expect(marks.visible).toBe(true);
 for(const c of feet)c.onRoad=true;
 step(361);
 expect(smoke.visible).toBe(false);
 step(362);
 expect(smoke.visible).toBe(true);
 wake.clear();
 expect(geo.instanceCount).toBe(0);
 expect(marks.visible||smoke.visible).toBe(false);
});

it.each([.46,.38])('keeps all four %s m wheels on the hill through yaw, dive, roll and reset',radius=>{
 const car=new Group(),shadow=new Mesh();
 new Scene().add(car,shadow);
 const pivots=[-1,1].flatMap(x=>[-1,1].map(z=>{
  const wheel=new Group();wheel.position.set(1.05*x,radius,1.4*z);car.add(wheel);return wheel;
 }));
 car.userData.wheelPivots=pivots;
 const stance=roadStance(car,shadow);
 for(const [s,dir] of [[7590,1],[7200,-1],[7650,1],[7900,-1],[10910,1],[18830,-1]]){
  const p=sample(s),d=dir*4,grade=roadGrade(s,d,p);
  const sn=Math.sin(p.h),cs=Math.cos(p.h);
  const up=new Vector3(-p.bank*cs-grade*sn,1,-p.bank*sn+grade*cs).normalize();
  for(let i=0;i<15;i++){
   stance.set(s,d,.33*dir,dir,68,1,1/60,p);
   for(const w of pivots)w.rotation.y=w.position.z>0?-.3*dir:0;
   car.position.y+=.013;car.rotateX(.012);
   stance.settle(s,p);
  }
  for(const wheel of pivots){
   const v=wheel.getWorldPosition(new Vector3()).addScaledVector(up,-radius);
   const along=(v.x-p.x)*sn-(v.z-p.z)*cs;
   const q=sample(s+along/(1-p.k*d));
   const off=(v.x-q.x)*Math.cos(q.h)+(v.z-q.z)*Math.sin(q.h);
   expect(v.y-q.y-q.bank*off).toBeCloseTo(-.006,2);
   expect(new Vector3(0,1,0).transformDirection(wheel.matrixWorld).dot(up)).toBeCloseTo(1,6);
  }
  expect(new Vector3(1,0,0).applyQuaternion(car.quaternion).dot(up)*dir).toBeLessThan(-.02);
  stance.reset();
  stance.set(s,d,0,0,0,0,0,p);
  expect(new Vector3(0,1,0).applyQuaternion(car.quaternion).dot(up)).toBeCloseTo(1,6);
 }
});
