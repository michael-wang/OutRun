import * as THREE from 'three';
import {expect,it} from 'vitest';
import {coastArrivalGlance,coastFinishFestival,coastFinishFireworks} from '../src/coast-finish-festival';

const finish=10150;
const sample=(d:number)=>({position:new THREE.Vector3(0,1,d),right:new THREE.Vector3(1,0,0),tangent:new THREE.Vector3(0,0,1)});
it('keeps the event scenery in one drawing batch and away from the race lanes',()=>{
 const scene=new THREE.Scene(),update=coastFinishFestival(scene,finish,sample);
 const mesh=scene.children[0] as THREE.Mesh;
 const p=mesh.geometry.getAttribute('position');
 expect(scene.children.length).toBe(1);
 expect(mesh.geometry.index!.count/3).toBeLessThan(5300);
 expect(Array.from({length:p.count},(_,i)=>Math.abs(p.getX(i))).every(x=>x>13)).toBe(true);
 update(finish-500);expect(mesh.visible).toBe(false);
 update(finish);expect(mesh.visible).toBe(true);
 update(finish+145);expect(mesh.visible).toBe(false);
});
it('uses one repeatable, bounded fireworks batch during the arrival and resets for replay',()=>{
 const scene=new THREE.Scene(),update=coastFinishFireworks(scene,finish,sample);
 const mesh=scene.children[0] as THREE.Points,attributes=mesh.geometry.attributes;
 update(0);expect(mesh.visible).toBe(false);
 update(1.89);expect(mesh.visible).toBe(true);
 expect(attributes.position.count).toBeLessThan(320);
 expect(Array.from(attributes.color.array).some(n=>n>.1)).toBe(true);
 expect(Array.from(attributes.position.array).every(Number.isFinite)).toBe(true);
 const state=Array.from(attributes.position.array);
 update(3.6);expect(Array.from(attributes.position.array)).not.toEqual(state);
 update(6);expect(mesh.visible).toBe(false);
 update(0);expect(mesh.visible).toBe(false);
 update(1.89);expect(Array.from(attributes.position.array)).toEqual(state);
});
it('turns the arrival view slowly, only at the end of the runout',()=>{
 expect(coastArrivalGlance(0,0)).toBe(0);
 expect(coastArrivalGlance(3.1,45)).toBe(0);
 expect(coastArrivalGlance(1.8,14)).toBeGreaterThan(0);
 expect(coastArrivalGlance(1.8,14)).toBeLessThan(.5);
 expect(coastArrivalGlance(3.1,0)).toBe(1);
});
