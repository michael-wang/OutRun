
import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {arcadeChase,arcadeSurfaceRide,poseArcadeChase} from '../src/arcade/chase-rig';
import {ArcadeChaseFeel} from '../src/arcade/chase-feel';
describe('shared road chase and chassis',()=>{
 it('treats different course coordinate systems identically for identical geometry and input',()=>{
  const setup=(origin:Vector3,theta:number)=>{
   const axis=new Vector3(0,1,0),out=new Vector3(),aim=new Vector3();
   const road=(s:number,x:number,target:Vector3)=>target.set(x,0,s).applyAxisAngle(axis,theta).add(origin);
   const subject=road(500,1,new Vector3());
   const rig=arcadeChase(80,1,.04,.11);
   poseArcadeChase(rig,500,road,out,aim,subject,rig.fov,1.8);
   return [out,aim].map(v=>v.sub(origin).applyAxisAngle(axis,-theta));
  };
  const a=setup(new Vector3(),0);
  for(const [i,b] of setup(new Vector3(385,52,-20),1.4).entries())expect(b.distanceTo(a[i])).toBeLessThan(1e-10);
 });
 it('keeps the car in frame when the look-ahead loops back over a tight corner',()=>{
  const eye=new Vector3(),aim=new Vector3(),car=new Vector3(0,0,0);
  const rig=arcadeChase(70,0,0,0);
  poseArcadeChase(rig,0,(s,_x,t)=>t.set(s>0?12:0,0,s>0?-5:s),eye,aim,car,rig.fov,915/412);
  const cam=new PerspectiveCamera(rig.fov,915/412,.1,500);cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld();
  expect(Math.abs(car.clone().project(cam).x)).toBeLessThan(.85);
  expect(Math.abs(car.clone().project(cam).y)).toBeLessThan(.98);
 });
 it('adds a material response without replacing the asphalt high-speed body wave',()=>{
  const feel=new ArcadeChaseFeel();
  feel.begin(801,0);
  const base={...feel.step(81,.25,1/60)};
  expect(Math.abs(base.bodyY)).toBeGreaterThan(.0001);
  expect(Math.abs(base.up)).toBeGreaterThan(.0001);
  expect(arcadeSurfaceRide(801,81,0,0)).toEqual({heave:0,pitch:0});
  const rough=arcadeSurfaceRide(801,81,.9,0);
  expect(Math.abs(rough.heave)+Math.abs(rough.pitch)).toBeGreaterThan(.003);
  expect(feel.motion).toEqual(base);
 });
});
