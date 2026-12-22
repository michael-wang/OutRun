import {MathUtils,Vector3,type Object3D,type PerspectiveCamera} from 'three';
import type {ChaseMotion} from './chase-feel';
import type {CameraOrbit} from '../camera-orbit';
import {touring} from '../touring';
import {viewSelector} from './view-selector';

const {clamp,smoothstep}=MathUtils;
const names=['經典追車','高位追車','貼地追車','旅伴','引擎蓋','駕駛座'] as const;
// All dimensions in the chassis frame, +Z forward, +X driver's left.
// Keep the normal chase calculation alive as a road/traffic reference. A hard
// cut avoids travelling through the driver, or through a moving windshield.
const shots=[
 {z:-8.9,y:4.95,pitch:.224,fov:53,zoom:3,lead:.85,sway:.52,bank:.045},
 {z:-4.98,y:1.76,pitch:.111,fov:57,zoom:5,lead:.55,sway:.27,bank:.075},
 {z:-2.03,y:1.97,pitch:.156,fov:62,zoom:2,lead:.32,sway:.075,bank:.11},
 {z:.57,y:1.25,pitch:.095,fov:56,zoom:3,lead:.28,sway:.030,bank:.15},
 {z:-.416,y:1.292,pitch:.070,fov:65,zoom:2,lead:.23,sway:.038,bank:.10},
] as const;
const up=new Vector3(0,1,0);
const ease=(a:number,b:number,rate:number,dt:number)=>a+(b-a)*(1-Math.exp(-rate*clamp(dt,0,.1)));

export class DrivingViews {
 private readonly ray=new Vector3();
 private readonly along=new Vector3();
 private readonly right=new Vector3();
 private readonly target=new Vector3();
 private readonly baseNear:number;
 private baseFov=0;
 private last=0;
 private lead=0;
 private grade=0;
 private zoom=0;
 private glance=0;
 private driver?:Object3D;
 private visible=true;
 get protectTail(){return this.last<3;}
 constructor(private readonly camera:PerspectiveCamera,private readonly car:Object3D){
  this.baseNear=camera.near;
 }
 // Restore the original lens before any of the courses filters the chase FOV.
 // Let the existing rig own ready, finish, diagnostics and rival observation.
 prepare(){
  if(!this.last)return;
  const camera=this.camera;
  camera.near=this.baseNear;camera.fov=this.baseFov;camera.updateProjectionMatrix();
 }
 dispose(){
  this.prepare();
  if(this.driver)this.driver.visible=this.visible;
  this.driver=undefined;this.last=0;
 }
 frame(index:number,dt:number,speed:number,motion:ChaseMotion,angle:number,phone:boolean,reduced:boolean,lookRight=false,sideRoom=5.3){
  const {camera,car,along,ray,right}=this;
  const shot=shots[index-1];
  const seat=index===5,hood=index===4,high=index===1,low=index===2;
  if(!seat&&this.driver){
   this.driver.visible=this.visible;
   this.driver=undefined;
  }
  if(!shot){this.last=0;return;}
  if(seat&&!this.driver){
   // The R7 head is a separate mesh on D_head. Keep the animated arms,
   // steering wheel and passenger intact. No second pass or duplicate car.
   const head=car.getObjectByName('R7 • Last light')??car.getObjectByName('driver-head');
   if(head){this.driver=head;this.visible=head.visible;head.visible=false;}
  }
  this.baseFov=camera.fov;
  const cut=index!==this.last;
  this.last=index;
  const chase=high||low;
  const travel=reduced?0:smoothstep(speed,23,80);
  const movement=reduced?0:shot.sway;
  this.glance=cut||!seat?0:ease(this.glance,lookRight?1:0,lookRight?5.4:8,dt);
  const yaw=chase?angle:-MathUtils.lerp(clamp(angle,-1.76,1.76),1.64,this.glance);
  // The normal pose already contains orbit. Calculate the smallest signed
  // road lead in car space, not a difference of unwrapped world yaw angles.
  camera.getWorldDirection(ray).applyAxisAngle(up,-angle);
  along.set(0,0,1).applyQuaternion(car.quaternion);
  const incline=Math.asin(clamp(along.y,-.38,.38));
  const pitchLead=clamp(Math.asin(clamp(ray.y,-1,1))+(phone ? .07 : .035)-incline,-.065,.065);
  along.y=0;along.normalize();
  right.crossVectors(along,up);
  const lead=clamp(Math.atan2(ray.dot(right),ray.dot(along)),-.32,.32)*shot.lead;
  this.lead=cut?lead:ease(this.lead,lead,chase?10:7,dt);
  this.grade=cut?incline:ease(this.grade,incline,chase?16:22,dt);
  this.zoom=cut?travel:ease(this.zoom,travel,4,dt);
  const forward=shot.z+(touring?(high ? .51 : low ? .39 : 0):0);
  const height=shot.y+(touring?(low ? -.06 : hood ? -.055 : 0):0);
  const bias=seat?-.395:hood?-.07:0;
  const pan=movement*motion.side;
  const bank=ray.set(1,0,0).applyQuaternion(car.quaternion).y;
  let extraPitch=0;
  if(chase){
   const boom=yaw-this.lead*.67;
   // Shorten the arm as it swings across traffic or towards the walls
   // of an open gallery. Straight chase keeps its normal focal distance.
   const clearance=clamp(sideRoom,2.1,high?5.3:4.3);
   const ratio=1/Math.hypot(Math.cos(yaw),forward*Math.sin(yaw)/clearance);
   const arm=forward*ratio;
   const cameraHeight=height*(.42+.58*ratio);
   extraPitch=(1-ratio)*(high ? .29 : .18);
   camera.position.copy(car.position)
    .addScaledVector(along,arm*Math.cos(incline))
    .addScaledVector(right,pan);
   camera.position.y+=cameraHeight+arm*(Math.sin(incline)*Math.cos(boom)+bank*Math.sin(boom));
   // Rotate the boom around the car only a fraction of the preview angle.
   // Keep its centre of mass just below the road vanishing point.
   camera.position.sub(car.position).applyAxisAngle(up,boom).add(car.position);
  }else{
   // Bank and brake dive move the seat together with the chassis. The
   // horizon has its own much smaller roll to keep the road legible.
   camera.position.set(-bias-pan,height,forward).applyQuaternion(car.quaternion).add(car.position);
  }
  camera.position.y+=motion.up*movement;
  const turn=this.lead*(1-this.glance)-(chase?pan/Math.abs(forward)*.55:0);
  // When looking across the seats, the slope along the road is no longer
  // the slope along the sightline. Follow the crossfall instead.
  const pitch=(this.grade+pitchLead*(chase ? .68 : .39))*Math.cos(yaw)+bank*Math.sin(yaw)-shot.pitch-extraPitch;
  this.target.copy(along).applyAxisAngle(up,yaw-turn);
  this.target.y=Math.tan(pitch);
  camera.up.copy(up);
  camera.lookAt(this.target.add(camera.position));
  if(!reduced)camera.rotateZ(-clamp(bank,-.22,.22)*Math.cos(yaw)*shot.bank+motion.roll*shot.sway);
  camera.fov=shot.fov+this.zoom*shot.zoom-(phone?(seat?3:5):0);
  camera.near=Math.min(this.baseNear,seat ? .14 : hood ? .29 : chase ? 1 : .36);
  camera.updateProjectionMatrix();
 }
}

function mount(camera:PerspectiveCamera,car:Object3D,orbit:CameraOrbit,active:()=>boolean,signal:AbortSignal,scope:Document|ShadowRoot=document){
 const rig=new DrivingViews(camera,car);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const selector=viewSelector(names,active,()=>orbit.reset(),signal,scope);
 signal.addEventListener('abort',()=>rig.dispose(),{once:true});
 return {
  get protectTail(){return rig.protectTail;},
  prepare:()=>{rig.prepare();selector.poll();},
  frame(dt:number,speed:number,motion:ChaseMotion,phone:boolean,enabled=true,sideRoom?:number){
   const index=enabled&&active()?selector.index:0;
   if(index>=3)orbit.angle=clamp(orbit.angle,-1.76,1.76);
   rig.frame(index,dt,speed,motion,orbit.angle,phone,reduced.matches,selector.glancing,sideRoom);
  },
 };
}

// The public build has no selector, storage, controller handling or alternate poses.
export const mountDrivingViews=import.meta.env.MODE==='drive-views'?mount:undefined;
