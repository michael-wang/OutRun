import {describe,expect,it} from 'vitest';
import {Group,PerspectiveCamera,Vector3} from 'three';
import {ViewChoice,isViewKey} from '../src/arcade/view-selector';
import {DynamicChase} from '../src/arcade/dynamic-chase';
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
  for(const i of [1,2,3,4,3,4]){
   frame(i);
   expect(driver.visible).toBe(i!==4);
   expect(car.visible).toBe(i!==3);
   expect(passenger.visible).toBe(true);
   expect(rig.protectTail).toBe(i<2);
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
  frame(4);rig.dispose();
  expect(driver.visible).toBe(true);
  expect(camera.near).toBe(1);
 });
 it('keeps the seat in the chassis frame over a banked crest; glancing never rotates the vehicle',()=>{
  const {car,camera,rig,frame,motion}=scene();
  car.position.set(104,87,-1119);car.rotation.set(.145,3.12,-.17,'YXZ');
  const q=car.quaternion.clone();
  frame(4);
  const point=car.worldToLocal(camera.position.clone());
  expect(point.x).toBeCloseTo(.38,2);expect(point.z).toBeCloseTo(-.275,2);
  const right=new Vector3(-1,0,0).applyQuaternion(q);
  for(let i=0;i<55;i++){
   rig.prepare();camera.lookAt(car.position);
   rig.frame(4,1/60,80,motion,0,true,false,1);
  }
  expect(camera.getWorldDirection(new Vector3()).dot(right)).toBeGreaterThan(.92);
  expect(car.quaternion.toArray()).toEqual(q.toArray());
 });
 it('keeps mounts stable under reduced motion and delivers four distinct sightlines',()=>{
  const {rig,camera,pose,motion}=scene();
  const positions=new Set<string>();
  for(let i=1;i<=4;i++){
   pose();rig.frame(i,.01,14,motion,0,false,true);
   const before=camera.clone();positions.add(camera.position.toArray().join(','));
   pose();rig.frame(i,.1,85,{...motion,up:.2,side:.5,roll:.1},0,false,true);
   expect(camera.position).toEqual(before.position);
   expect(camera.fov).toBe(before.fov);
   expect(camera.getWorldDirection(new Vector3()).z).toBeGreaterThan(.9);
  }
  expect(positions.size).toBe(4);
 });
 it('keeps the boom above an incline when orbiting all the way to the front',()=>{
  const {car,rig,camera,pose,motion}=scene();
  car.rotation.x=-Math.atan(.08);
  for(const i of [1]){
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
   rig.frame(1,.016,70,motion,angle,true,true,0,3.1);
   expect(Math.abs(camera.position.x)).toBeLessThanOrEqual(3.1);
   expect(camera.position.y).toBeGreaterThan(2);
  }
 });
});

describe('camera preferences and temporary shots',()=>{
 it('recalls the preferred view by name and ignores obsolete numbers',()=>{
  expect(new ViewChoice('5').index).toBe(0);
  const choice=new ViewChoice(null);
  expect(choice.select(-1)).toBe('seat');
  expect(choice.select(5)).toBe('chase');
  expect(isViewKey('Digit5')).toBe(true);
  expect(isViewKey('Digit6')).toBe(false);
 });
 it('restores the original choice after nested seat overrides, even if released out of order',()=>{
  const choice=new ViewChoice('companion');
  const first=choice.takeDriverSeat(),last=choice.takeDriverSeat();
  expect(choice.index).toBe(4);
  expect(choice.select(1)).toBeUndefined();
  first();first();expect(choice.index).toBe(4);
  last();expect(choice.index).toBe(2);
 });
});

describe('dynamic chase',()=>{
 function drive(elevation:(s:number)=>number,hz=60){
  const dynamic=new DynamicChase(),car=new Group(),eye=new Vector3(),aim=new Vector3();
  const road=(s:number,x:number,out:Vector3)=>out.set(x,elevation(s),s);
  return (s:number,brake=0,speed=70,orbit=0)=>{
   road(s,0,car.position);road(s-6.57,0,eye);eye.y+=2.39;
   road(s+40,1,aim);aim.y+=1.18;
   dynamic.adjust(1/hz,s,speed,brake,road,eye,aim,car,57,false,orbit);
   return {...dynamic.status,height:eye.y-elevation(s),behind:s-eye.z,look:aim.clone()};
  };
 }
 it('preserves flat roads, minor ripples, downhills and low speed manoeuvres',()=>{
  const frame=drive(s=>.02*Math.cos(s/2)-.08*s);
  for(let s=0;s<120;s++){
   const a=frame(s);
   expect(a.lift).toBe(0);expect(a.approach).toBe(0);
   expect(a.behind).toBeCloseTo(6.57,6);
  }
  expect(drive(s=>s*.21)(0,1,2).approach).toBe(0);
 });
 it('anticipates a climb, holds at the crest and settles once on the descent',()=>{
  const frame=drive(s=>Math.max(0,Math.min(s-140,460-s))*.19);
  const path=Array.from({length:501},(_,s)=>frame(s).lift);
  expect(path[130]).toBeGreaterThan(.28);
  expect(path[236]).toBeGreaterThan(1.05);
  expect(path[300]).toBeGreaterThan(.95);
  expect(path[435]).toBeLessThan(.04);
  for(let i=301;i<path.length;i++)expect(path[i]).toBeLessThanOrEqual(path[i-1]+1e-6);
 });
 it('adds a bounded dolly on sustained braking and protects the uphill sightline',()=>{
  const flat=drive(()=>0),hill=drive(s=>.18*s);
  for(let i=0;i<130;i++)hill(i);
  const first=flat(0,1);
  expect(first.approach).toBeLessThan(.05);
  for(let i=1;i<30;i++){flat(i,1);hill(129+i,1);}
  const final=flat(30,1),both=hill(159,1);
  expect(final.behind).toBeCloseTo(5.88,2);
  expect(final.look.x).toBe(1);expect(final.look.z).toBe(70);
  expect(both.approach).toBeLessThan(final.approach*.55);
  expect(flat(31).approach).toBeGreaterThan(.64);
  expect(flat(32,1,70,Math.PI).approach).toBe(0);
  expect(flat(600).approach).toBe(0);
 });
 it('uses seconds for both phases at 30, 60 and 120 Hz',()=>{
  const samples=[30,60,120].map(hz=>{
   const frame=drive(()=>0,hz);
   for(let i=0;i<hz/2;i++)frame(i,1);
   let value=0;
   for(let i=0;i<hz/5;i++)value=frame(hz/2+i).approach;
   return value;
  });
  expect(Math.max(...samples)-Math.min(...samples)).toBeLessThan(.0001);
 });
 it('does not pop when a continuous orbit wraps through straight ahead',()=>{
  const frame=drive(s=>s*.14);
  const forward=frame(0).lift;
  expect(forward).toBeGreaterThan(1);
  for(const sign of [-1,1]){
   expect(frame(0,0,70,sign*(Math.PI*2-.01)).lift).toBeCloseTo(forward,5);
  }
 });
});
