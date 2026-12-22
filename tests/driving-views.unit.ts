import {describe,expect,it} from 'vitest';
import {Group,PerspectiveCamera,Vector3} from 'three';
import {DrivingViews} from '../src/arcade/driving-views';
import {levelChaseCamera} from '../src/arcade/tilt-camera';

function scene(){
 const car=new Group(),driver=new Group(),passenger=new Group();
 driver.name='R7 • Last light';car.add(driver,passenger);
 const camera=new PerspectiveCamera(49,2.08,1,2200);
 const motion={up:.01,side:.12,roll:.01,shock:0,bodyY:.02,bodyPitch:.004};
 const rig=new DrivingViews(camera,car);
 function pose(){
  rig.prepare();
  camera.position.set(0,3.01,-8.19);
  camera.lookAt(1.1,.4,41);
 }
 function frame(i:number){
  pose();rig.frame(i,.016,80,motion,0,true,false);
 }
 return {car,driver,passenger,camera,rig,frame,pose,motion};
}

describe('alternate driving views',()=>{
 it('preserves the original pose and restores optics, occupants and tilt after every cut',()=>{
  const {car,driver,passenger,camera,rig,frame,pose}=scene();
  pose();const initial=camera.clone();
  for(const i of [1,2,3,4,5,4,5]){
   frame(i);
   expect(driver.visible).toBe(i!==5);
   expect(passenger.visible).toBe(true);
   expect(rig.protectTail).toBe(i<3);
   levelChaseCamera(camera,car,.32,rig.protectTail);
   frame(0);
   levelChaseCamera(camera,car,0,rig.protectTail);
   expect(driver.visible).toBe(true);
   expect(camera.near).toBe(initial.near);
   expect(camera.fov).toBe(initial.fov);
   expect(camera.position).toEqual(initial.position);
   expect(camera.quaternion.toArray()).toEqual(initial.quaternion.toArray());
   expect(camera.projectionMatrix).toEqual(initial.projectionMatrix);
  }
  frame(5);rig.dispose();
  expect(driver.visible).toBe(true);
  expect(camera.near).toBe(1);
 });
 it('keeps the seat in the chassis frame over a banked crest; glancing never rotates the vehicle',()=>{
  const {car,camera,rig,frame,motion}=scene();
  car.position.set(104,87,-1119);car.rotation.set(.145,3.12,-.17,'YXZ');
  const q=car.quaternion.clone();
  frame(5);
  const point=car.worldToLocal(camera.position.clone());
  expect(point.x).toBeCloseTo(.39,2);expect(point.z).toBeCloseTo(-.416,2);
  const right=new Vector3(-1,0,0).applyQuaternion(q);
  for(let i=0;i<55;i++){
   rig.prepare();camera.lookAt(car.position);
   rig.frame(5,1/60,80,motion,0,true,false,true);
  }
  expect(camera.getWorldDirection(new Vector3()).dot(right)).toBeGreaterThan(.92);
  expect(car.quaternion.toArray()).toEqual(q.toArray());
 });
 it('keeps mounts stable under reduced motion and delivers five distinct sightlines',()=>{
  const {rig,camera,pose,motion}=scene();
  const positions=new Set<string>();
  for(let i=1;i<=5;i++){
   pose();rig.frame(i,.01,14,motion,0,false,true);
   const before=camera.clone();positions.add(camera.position.toArray().join(','));
   pose();rig.frame(i,.1,85,{...motion,up:.2,side:.5,roll:.1},0,false,true);
   expect(camera.position).toEqual(before.position);
   expect(camera.fov).toBe(before.fov);
   expect(camera.getWorldDirection(new Vector3()).z).toBeGreaterThan(.9);
  }
  expect(positions.size).toBe(5);
 });
 it('keeps the boom above an incline when orbiting all the way to the front',()=>{
  const {car,rig,camera,pose,motion}=scene();
  car.rotation.x=-Math.atan(.08);
  for(const i of [1,2]){
   const clearances=[0,Math.PI].map(angle=>{
    pose();camera.rotateY(angle);
    rig.frame(i,.016,30,motion,angle,true,true);
    return camera.position.y-.08*camera.position.z;
   });
   expect(clearances[0]).toBeCloseTo(clearances[1],5);
  }
 });
 it('limits the side of a high orbit to the available corridor',()=>{
  const {rig,camera,pose,motion}=scene();
  for(const angle of [Math.PI/2,-Math.PI/2]){
   pose();camera.rotateY(angle);
   rig.frame(1,.016,70,motion,angle,true,true,false,3.1);
   expect(Math.abs(camera.position.x)).toBeLessThanOrEqual(3.1);
   expect(camera.position.y).toBeGreaterThan(2);
  }
 });
});
