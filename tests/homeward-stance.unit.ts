import {it,expect} from 'vitest';
import {Group,Mesh,Scene,Vector3} from 'three';
import {sample,roadGrade} from '../src/homeward/route';
import {roadStance} from '../src/homeward/stance';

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
