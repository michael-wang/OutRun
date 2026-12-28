import {describe,it,expect,vi} from 'vitest';
import * as THREE from 'three';
import {createCar,type CarPaintController} from '../src/car';
import {CAR_COLORS,CAR_PAINT_PRESETS} from '../src/car-appearance';

describe('hero spider focal-point art',()=>{
 it('changes only paint uniforms; model silhouette and geometry stay identical',()=>{
  const car=createCar(),paint=car.userData.paintController as CarPaintController;
  const beforeGeometry:string[]=[];
  car.traverse(o=>{if(o instanceof THREE.Mesh)beforeGeometry.push(o.geometry.uuid);});
  const beforeBox=new THREE.Box3().setFromObject(car);
  for(const color of CAR_COLORS){
   paint.set(color);
   expect(paint.inspect()).toEqual({color,hex:CAR_PAINT_PRESETS[color].hex});
   expect(new THREE.Box3().setFromObject(car).equals(beforeBox)).toBe(true);
   const currentGeometry:string[]=[];
   car.traverse(o=>{if(o instanceof THREE.Mesh)currentGeometry.push(o.geometry.uuid);});
   expect(currentGeometry).toEqual(beforeGeometry);
  }
 });
});

it('keeps the wrist on the rotating rim and the other hand planted through opposite steering locks',()=>{
 const car=createCar(),motion=car.userData.motion;
 const wheel=car.getObjectByName('left-hand-drive-steering-wheel')!;
 const grip=car.getObjectByName('driver-right-hand-steering')!,fore=car.getObjectByName('driver-right-forearm')!;
 const door=car.getObjectByName('driver-left-arm-resting-on-door')!;
 const at=(o:THREE.Object3D)=>o.getWorldPosition(new THREE.Vector3());
 const rest=at(grip),fixed=at(door);
 for(const input of [1,-1,0]){
  for(let i=0;i<140;i++)motion.advance(65/60,input,1/60,input*12);
  car.updateMatrixWorld(true);
  expect(wheel.rotation.z).toBeCloseTo(input*.98,4);
  expect(fore.localToWorld(new THREE.Vector3(0,1,0)).distanceTo(at(grip))).toBeLessThan(.0001);
  expect(at(door).distanceTo(fixed)).toBeLessThan(.0001);
  if(input>0)expect(at(grip).y).toBeLessThan(rest.y-.1);
  if(input<0)expect(at(grip).y).toBeGreaterThan(rest.y+.05);
 }
 motion.reset();expect(at(grip).distanceTo(rest)).toBeLessThan(.0001);
});

it('waves the outboard hand twice, keeps the other in her lap and saves clap sounds for applause',()=>{
 const car=createCar(),motion=car.userData.motion;
 const outer=car.getObjectByName('passenger-palm--1')!,inner=car.getObjectByName('passenger-palm-1')!;
 const rest=outer.position.clone(),lap=inner.position.clone(),sweeps:number[]=[];
 const roll=vi.spyOn(Math,'random').mockReturnValue(.8);
 try{
  expect(motion.onRivalPass()).toBe('wave');
  for(let i=0;i<200;i++){
   expect(motion.advance(0,0,.01)).toBe(false);
   expect(inner.position.distanceTo(lap)).toBeLessThan(.0001);
   if(i>=48&&i<110)sweeps.push(outer.position.x);
  }
  expect(Math.max(...sweeps)-Math.min(...sweeps)).toBeGreaterThan(.17);
  expect(outer.position.distanceTo(rest)).toBeLessThan(.0001);
  roll.mockReturnValue(.2);
  expect(motion.onRivalPass()).toBe('applause');
  motion.reset();expect(motion.occupants().cheerTime).toBe(-1);
 }finally{roll.mockRestore();}
});
