import {it,expect} from 'vitest';
import * as THREE from 'three';
import {createCar,type CarPaintController} from '../src/car';
import {createRivieraBody,createRivieraTailLamps} from '../src/hero-classic-geometry';

it('keeps the Riviera 62 fallback shell within its collision envelope with four lamps',()=>{
 const body=createRivieraBody(),lamps=createRivieraTailLamps();
 expect(body.name).toBe('hero-riviera-62-body');
 expect(lamps.name).toBe('hero-riviera-62-rear-lights');
 const bounds=new THREE.Box3().setFromBufferAttribute(body.getAttribute('position') as THREE.BufferAttribute);
 expect(bounds.min.x).toBeGreaterThan(-1.22);
 expect(bounds.max.x).toBeLessThan(1.22);
 expect(bounds.min.z).toBeGreaterThanOrEqual(-2.36);
 expect(bounds.max.z).toBeLessThanOrEqual(2.35);
 expect(bounds.max.y).toBeLessThan(1.18); // painted headrest fairings
 expect(body.index!.count).toBeGreaterThan(180);
 // Four small rounded jewel lamps, matching the approved Riviera.
 expect(lamps.index!.count).toBe(4*16*3);
 body.dispose();lamps.dispose();
});

it('keeps the fallback chassis, wheels and occupants stable across paint changes',()=>{
 const car=createCar(true);
 const paint=car.userData.paintController as CarPaintController;
 const shell=car.getObjectByName('hero-classic-body-shell') as THREE.Mesh;
 const lamps=car.getObjectByName('hero-classic-tail-lamps') as THREE.Mesh;
 const trim=car.getObjectByName('riviera-rear-trim')!;
 expect(car.userData.modelController).toBeUndefined();
 expect(shell.geometry.name).toBe('hero-riviera-62-body');
 expect(lamps.geometry.name).toBe('hero-riviera-62-rear-lights');
 expect(trim.visible).toBe(true);
 expect(car.getObjectByName('driver')).toBeDefined();
 expect(car.getObjectByName('passenger')).toBeDefined();
 expect(car.userData.licensePlate).toBe('FZR-123');
 const firstBody=shell.geometry,firstLamps=lamps.geometry;
 const before=new THREE.Box3().setFromObject(car),wheels=car.userData.motion.inspect().map((w:{center:number[]})=>w.center);
 for(const color of ['ferrari-red','pure-white','seafoam-green'] as const){
  paint.set(color);
  expect(paint.inspect().color).toBe(color);
  expect(shell.geometry).toBe(firstBody);
  expect(lamps.geometry).toBe(firstLamps);
  expect(new THREE.Box3().setFromObject(car).equals(before)).toBe(true);
  expect(car.userData.motion.inspect().map((w:{center:number[]})=>w.center)).toEqual(wheels);
 }
});
