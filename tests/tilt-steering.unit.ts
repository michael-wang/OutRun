import {levelChaseCamera} from '../src/arcade/tilt-camera';
import {Object3D,PerspectiveCamera,Vector3} from 'three';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {easyAxisForDemand,easyDemand,createFlowMotion,stepEasyArcade} from '../src/arcade/flow-driving';
import {createPowertrain} from '../src/powertrain';
import {TiltSteering,filterTilt,gravityConfirms,initialAngles,parseTiltSettings,screenRoll,setAngle,tiltDemand} from '../src/tilt-steering';

describe('tilt subscription lifecycle',()=>{
 afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
 function browser(){
  vi.useFakeTimers();
  const store=new Map<string,string>();
  vi.stubGlobal('innerWidth',732);vi.stubGlobal('innerHeight',329);
  vi.stubGlobal('screen',{orientation:Object.assign(new EventTarget(),{angle:90})});
  vi.stubGlobal('document',Object.assign(new EventTarget(),{hidden:false}));
  vi.stubGlobal('window',Object.assign(new EventTarget(),{isSecureContext:true,DeviceOrientationEvent:{}}));
  vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k),setItem:(k:string,v:string)=>store.set(k,v)});
  const sample=(beta:number|null)=>window.dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma:-90}));
  return {sample,store};
 }
 it('does not collect by default, confirms a steady grip, drops a stale lock and gates foreground or route changes',async()=>{
  const {sample}=browser(),life=new AbortController();
  const tilt=new TiltSteering(life.signal);
  sample(7);expect(tilt.angle).toBeNull();
  await tilt.select(true);sample(2);expect(tilt.settings.center).toBe(2);
  sample(12);vi.advanceTimersByTime(350);expect(tilt.drive(null,false)).toBeCloseTo(.5);
  expect(tilt.drive(null,true)).toBeNull();
  const gravity={x:9.81*Math.cos(12*Math.PI/180),y:9.81*Math.sin(12*Math.PI/180)};
  for(let i=0;i<4;i++){
   window.dispatchEvent(Object.assign(new Event('devicemotion'),{accelerationIncludingGravity:gravity}));
   vi.advanceTimersByTime(400);expect(tilt.drive(null,false)).toBeCloseTo(.5);
  }
  vi.advanceTimersByTime(800);expect(tilt.drive(null,false)).toBeNull();
  sample(35);expect(tilt.status).toBe('center');sample(2);expect(tilt.demand).toBe(0);
  sample(null);expect(tilt.drive(null,false)).toBeNull();
  sample(2);Object.assign(document,{hidden:true});document.dispatchEvent(new Event('visibilitychange'));
  sample(32);expect(tilt.angle).toBeNull();
  Object.assign(document,{hidden:false});document.dispatchEvent(new Event('visibilitychange'));
  sample(20);expect(tilt.drive(null,false)).toBeNull();sample(2);expect(tilt.status).toBe('ready');
  for(let i=0;i<5;i++)tilt.adjust(i,i*.5);
  life.abort();sample(30);expect(tilt.status).toBe('touch');
  const next=new TiltSteering();sample(4);expect(next.drive(null,false)).toBeNull();
  sample(2);expect(next.drive(null,false)).toBe(0);
  expect(next.settings.angles).toEqual([0,.5,1,1.5,2]);
  await next.select(false);sample(12);expect(next.status).toBe('touch');
 });
 it('levels the rendered image in player space without changing steering, projection or the banked chase pose',async()=>{
  const {sample,store}=browser(),tilt=new TiltSteering();
  const camera=new PerspectiveCamera(57,732/329,.1,10000),car=new Object3D();
  car.position.set(8,2,14);
  camera.position.set(1,4,-8);
  const projection=camera.projectionMatrix.clone(),eye=camera.position.clone();
  const aim=new Vector3(8,2,14);
  const basePose=()=>{camera.lookAt(aim);camera.rotateZ(.14);};
  basePose();
  const reference=new Vector3(1,0,-6).applyQuaternion(camera.quaternion).add(eye);
  const axis=camera.getWorldDirection(new Vector3());
  const screenAngle=(manual=false)=>{
   basePose();
   levelChaseCamera(camera,car,tilt.drive(null,manual)===null?0:tilt.cameraRoll);
   camera.updateMatrixWorld();
   const p=reference.clone().project(camera);
   return Math.atan2(-p.y,p.x*camera.aspect)*180/Math.PI; // display Y increases downwards
  };
  await tilt.select(true);sample(4);
  for(const [angle,demand] of [[2,0],[20,.75+1/9],[-15,-.5-5/24],[25,1],[42,1],[-42,-1],[0,0]]){
   sample(4+angle);vi.advanceTimersByTime(350);
   for(const strength of [100,0,25,50,75,63]){
    tilt.setLeveling(strength);
    expect(screenAngle()).toBeCloseTo(-angle*strength/100,7);
    expect(tilt.demand).toBeCloseTo(demand,5);
    expect(screenAngle(true)).toBeCloseTo(0,7);
   }
  }
  expect(camera.position.equals(eye)).toBe(true);
  expect(camera.getWorldDirection(new Vector3()).distanceTo(axis)).toBeLessThan(1e-10);
  expect(camera.projectionMatrix.equals(projection)).toBe(true);
  expect(parseTiltSettings(store.get('outrun.tilt.T1')!)).toEqual({...tilt.settings,leveling:63});
  tilt.reset();expect(tilt.settings.leveling).toBe(100);
  for(let i=0;i<3600;i++){
   vi.advanceTimersByTime(17);sample(24);
   expect(screenAngle()).toBeCloseTo(-20,7);
  }
  sample(24.1);vi.advanceTimersByTime(10);
  expect(screenAngle()).toBeGreaterThan(-20.05);
  for(const a of [-15,20,-15,20,0]){sample(4+a);expect(screenAngle()).toBeCloseTo(-a,7);}
  sample(24);vi.advanceTimersByTime(710);expect(screenAngle()).toBeCloseTo(0,7);
  sample(4);sample(24);tilt.center();expect(screenAngle()).toBeCloseTo(0,7);
  sample(9);await tilt.select(false);expect(screenAngle()).toBeCloseTo(0,7);
 });
 it('protects low corners without zooming or carrying the offset into the next pose',()=>{
  const camera=new PerspectiveCamera(53,2.2,.1,10000),car=new Object3D();
  camera.position.set(0,2.39,-6.57);
  const aim=new Vector3(0,1.18,34),projection=camera.projectionMatrix.clone();
  camera.lookAt(aim);camera.updateMatrixWorld();
  const bottom=new Vector3(.85,.16,-2.39).project(camera).y;
  for(const roll of [.35,.35,-.35,0]){
   camera.lookAt(aim);
   levelChaseCamera(camera,car,roll);
   camera.updateMatrixWorld();
   expect(camera.projectionMatrix.elements[5]).toBe(projection.elements[5]);
   if(roll){
    expect(camera.view?.offsetY).toBeGreaterThan(0);
    for(const side of [-1,1])expect(new Vector3(side*.85,.16,-2.39).project(camera).y).toBeGreaterThanOrEqual(bottom-1e-9);
   }else expect(camera.projectionMatrix.equals(projection)).toBe(true);
  }
 });
 it('rejects an unavailable or insecure API and ignores a late permission grant after exit',async()=>{
  browser();
  const life=new AbortController(),tilt=new TiltSteering(life.signal);
  Object.assign(window,{isSecureContext:false});await tilt.select(true);expect(tilt.status).toBe('secure');
  Object.assign(window,{isSecureContext:true,DeviceOrientationEvent:undefined});await tilt.select(true);expect(tilt.status).toBe('unsupported');
  Object.assign(window,{DeviceOrientationEvent:{requestPermission:async()=>'granted'}});
  const pending=tilt.select(true);life.abort();await pending;
  expect(tilt.status).toBe('touch');expect(tilt.settings.enabled).toBe(false);
 });
});

describe('T1 landscape wheel',()=>{
 it('is clockwise-positive on either side, including a reclined grip and Euler wrap',()=>{
  for(const side of [1,-1])for(const angle of [-42,-10,0,6,24]){
   const rad=Math.PI/180,roll=angle*rad,up=.72;
   const beta=Math.asin(side*up*Math.sin(roll));
   const gamma=Math.asin(-side*up*Math.cos(roll)/Math.cos(beta));
   expect(screenRoll(beta/rad,gamma/rad,side*90)).toBeCloseTo(angle,7);
   expect(gravityConfirms(angle,side*90,-9.81*Math.cos(beta)*Math.sin(gamma),9.81*Math.sin(beta))).toBe(true);
   expect(screenRoll((180-beta/rad)%360,-gamma/rad,side*90)).toBeCloseTo(angle,7);
  }
  expect(screenRoll(0,0,90)).toBeNull();
  expect(gravityConfirms(2,90,8.1,.3)).toBe(true);
  expect(gravityConfirms(25,90,8.1,.3)).toBe(false);
  expect(gravityConfirms(0,90,0,0)).toBe(false);
 });
 it('interpolates in effective demand space, including corrections smaller than the Easy dead zone',()=>{
  for(const sign of [-1,1])for(const [angle,demand] of [[0,0],[3,0],[3.3,.025],[4.5,.125],[6,.25],[8,.375],[10,.5],[13,.625],[16,.75],[25,1],[65,1]]){
   const request=tiltDemand(sign*angle,initialAngles);
   expect(request).toBeCloseTo(sign*demand,10);
   expect(easyDemand(easyAxisForDemand(request))).toBeCloseTo(sign*demand,10);
  }
 });
 it('enforces half degrees, strictly ordered neighbors and safe storage',()=>{
  const angles=[...initialAngles];
  setAngle(angles,0,-12);setAngle(angles,4,100);setAngle(angles,2,20);setAngle(angles,3,5);setAngle(angles,1,5.74);
  expect(angles).toEqual([0,5.5,15.5,16,45]);
  const preset={enabled:true,angles,smoothing:0,center:-2.5};
  for(const leveling of [undefined,NaN,-1,101,'50',1.5]){
   expect(parseTiltSettings(JSON.stringify({...preset,leveling}))).toEqual({...preset,leveling:100});
  }
  for(const data of [null,'{',...[[1,2,2,3,4],[0,1,1.25,2,3],[1,2,3],[0,1,2,3,46]].map(angles=>JSON.stringify({...preset,angles}))]){
   expect(parseTiltSettings(data)).toEqual({enabled:false,angles:initialAngles,smoothing:25,center:null,leveling:100});
  }
 });
 it('filters hand tremor symmetrically and releases or reverses without an old lock',()=>{
  expect(filterTilt(20,2,16,25,3)).toBe(0);
  expect(filterTilt(20,-10,16,25,3)).toBe(-10);
  expect(filterTilt(0,8,16,0,3)).toBe(8);
  const sample=filterTilt(0,10,16,25,3);
  expect(sample).toBeCloseTo(-filterTilt(0,-10,16,25,3));
  expect(sample).toBeGreaterThan(0);expect(sample).toBeLessThan(10);
  expect(filterTilt(sample,10,16,25,3)).toBeCloseTo(filterTilt(0,10,32,25,3));
 });
 it('keeps the same high speed Easy response, corner slide, countersteer, return and braking',()=>{
  const m=createFlowMotion(),gear=createPowertrain();m.speed=300/3.6;
  function drive(angle:number,frames:number,curve=0,brake=0){
   const axis=easyAxisForDemand(tiltDemand(angle,initialAngles));
   for(let i=0;i<frames;i++)stepEasyArcade(m,gear,axis,1-brake,brake,1/120,curve,curve,0,0);
  }
  drive(2.9,120);expect(m.steering).toBe(0);expect(m.speed*3.6).toBeCloseTo(300,0);
  drive(3.3,70);expect(m.steering).toBeCloseTo(.025,3);expect(m.slideBlend).toBe(0);
  drive(25,70,.0065);expect(m.rotation).toBeGreaterThan(.18);expect(m.powerCut).toBe(0);
  for(const dir of [-1,1,-1,1]){
   drive(dir*35,24,dir*.0065);expect(m.steering*dir).toBeGreaterThan(.8);
  }
  drive(0,160);expect(Math.abs(m.steering)).toBeLessThan(.001);expect(Math.abs(m.rotation)).toBeLessThan(.01);
  const before=m.speed;drive(0,120,0,1);expect(before-m.speed).toBeGreaterThan(20);expect(m.slideBlend).toBeLessThan(.01);
 });
});
