import * as T from 'three';
import {brakeSkid} from '../arcade/motion';
import {ArcadeChaseFeel} from '../arcade/chase-feel';
import {DynamicChase} from '../arcade/dynamic-chase';
import {arcadeChase,arcadeSurfaceRide,followArcadeFov,poseArcadeChase} from '../arcade/chase-rig';
import {levelChaseCamera} from '../arcade/tilt-camera';
import type {mountDrivingViews} from '../arcade/driving-views';
import type {CameraOrbit} from '../camera-orbit';
import type {InputController} from '../input';
import type {Drive} from './drive';
import {point,road,sample,surface} from './route';

const {sin,cos}=Math;
export function ridgeChase(camera:T.PerspectiveCamera,car:T.Group,shadow:T.Mesh,input:InputController,
 views?:ReturnType<typeof mountDrivingViews>,orbit?:CameraOrbit){
 const chase=new ArcadeChaseFeel(),aim=new T.Vector3(),right=new T.Vector3(),normal=new T.Vector3();
 const dynamic=new DynamicChase(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const left=new T.Vector3(),front=new T.Vector3(),basis=new T.Matrix4();
 function pose(d:Drive,dt:number,ds:number,brake:number,playing:boolean){
  views?.prepare();
  const {s,m}=d,p=sample(s),ground=surface(s,m.lateral);
  const yaw=m.heading+m.rotation,h=p.h,lock=brakeSkid(m.speed,brake);
  normal.set(-p.bank*cos(h)-p.g*sin(h),1,-p.bank*sin(h)+p.g*cos(h)).normalize();
  front.set(sin(h+yaw),p.g*cos(yaw)+p.bank*sin(yaw),-cos(h+yaw)).normalize();
  left.crossVectors(normal,front);basis.makeBasis(left,normal,front);
  point(s,m.lateral,.024,car.position);
  car.quaternion.setFromRotationMatrix(basis);
  shadow.position.copy(car.position);shadow.quaternion.copy(car.quaternion);shadow.rotateX(-Math.PI/2);
  car.rotateZ(-.027*m.steering);
  car.userData.motion.advance(ds,m.steering,dt,0,0,lock);car.userData.motion.render();
  car.userData.brakeLights?.set(brake>.22);
  chase.begin(s,m.lateral);
  const body=chase.step(m.speed,input.arcadeAxis,dt,playing);
  const ride=arcadeSurfaceRide(s,m.speed,ground.loose*.63+ground.edge*.35,0);
  car.userData.applyChassisMotion(body.bodyY+ride.heave,body.bodyPitch+ride.pitch);
  const rig=arcadeChase(m.speed,m.lateral,m.heading,m.rotation,innerHeight<540||camera.aspect<1);
  camera.fov=dt?followArcadeFov(camera.fov,rig.fov,dt):rig.fov;
  camera.updateProjectionMatrix();
  // Use the mountain adapter's existing safe-frame range on banked switchbacks.
  const tight=T.MathUtils.smoothstep(Math.abs(p.k),.008,.013);
  const safe=T.MathUtils.lerp(.78,.59,tight);
  poseArcadeChase(rig,s,road,camera.position,aim,car.position,camera.fov,camera.aspect,safe);
  if(views)views.adapt(dt,s,m.speed,brake,road,camera.position,aim,rig.phone);
  else if(!reduced.matches)dynamic.adjust(dt,s,m.speed,brake,road,camera.position,aim,car,camera.fov,rig.phone,0);
  orbit?.apply({eye:camera.position,look:aim},car.position);
  camera.lookAt(aim);
  if(playing&&Math.abs(orbit?.angle??0)<.025){
   chase.apply(camera,aim,null,right.set(cos(h),0,sin(h)));
   camera.rotateZ(.2*Math.atan(p.bank));
  }
  views?.frame(dt,m.speed,chase.motion,rig.phone);
  levelChaseCamera(camera,car,playing?input.cameraRoll:0,views?.protectTail);
  return {s,m,p,ground,lock,yaw};
 }
 return {pose,chase,aim,reduced,reset(){chase.reset();dynamic.reset();orbit?.reset();car.userData.motion.reset();}};
}
