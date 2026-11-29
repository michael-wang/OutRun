import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** A recognizable working fishing craft, not a luxury yacht painted grey.
 * A compact low-poly hull, sheltered wheelhouse, outriggers, crates and mast.
 * One shared source geometry set is cloned across the fishing fleet.
 */
export function fishingBoatSource(paint={hull:'#446d75',trim:'#b47c4e'}){
 const root=new THREE.Group();root.name='fishing-boat';
 const hull=new THREE.MeshStandardMaterial({color:paint.hull,roughness:.88});
 const trim=new THREE.MeshStandardMaterial({color:paint.trim,roughness:.90});
 const cabin=new THREE.MeshStandardMaterial({color:'#e0d1ae',roughness:.9});
 const glass=new THREE.MeshStandardMaterial({color:'#5c8792',roughness:.55});
 const metal=new THREE.MeshStandardMaterial({color:'#666e70',roughness:.80});
 const rope=new THREE.MeshStandardMaterial({color:'#bc9e77',roughness:1});
 function box(w:number,h:number,l:number,x:number,y:number,z:number,m:THREE.Material){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),m);
  mesh.position.set(x,y,z);root.add(mesh);return mesh;
 }
 function pole(r:number,h:number,x:number,y:number,z:number,m:THREE.Material,angle=0){
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,6),m);
  mesh.position.set(x,y,z);mesh.rotation.z=angle;root.add(mesh);
 }
 box(3.8,1.05,8.5,0,.66,0,hull);
 // Narrow bows and stern caps with no translucent or custom shader passes.
 const bow=new THREE.Mesh(new THREE.ConeGeometry(1.9,2.5,4),hull);
 bow.rotation.x=Math.PI/2;bow.position.set(0,.66,5.0);root.add(bow);
 box(3.9,.16,8.4,0,1.25,0,trim);
 box(2.5,2.2,2.65,0,2.4,-.9,cabin);
 box(2.62,.2,2.84,0,3.55,-.9,trim);
 box(2.57,.87,.08,0,2.75,.49,glass);
 for(const side of [-1,1]){
  box(.08,.78,1.1,side*1.31,2.72,-.9,glass);
  pole(.065,3.0,side*1.55,3.52,-1.6,metal,side*.35);
  box(.25,.2,1.6,side*2.1,3.5,-1.6,metal);
  box(.62,.58,.68,side*.95,1.65,-3.0,rope);
 }
 pole(.09,3.5,0,4.62,-1.35,metal);
 box(2.6,.18,1.0,0,1.55,-3.45,rope);
 for(const z of [-3.1,-2.25])box(.8,.45,.75,0,1.78,z,trim);
 // Merge the complete hull/deck/rigging by the six shared paint materials.
 // Working boats must not become hundreds of tiny WebGL draw calls.
 const buckets=new Map<THREE.Material,THREE.BufferGeometry[]>();
 for(const child of root.children){
  if(!(child instanceof THREE.Mesh))continue;
  child.updateMatrix();
  const geometry=child.geometry.clone().applyMatrix4(child.matrix);
  const arr=buckets.get(child.material as THREE.Material)??[];
  arr.push(geometry);buckets.set(child.material as THREE.Material,arr);
  child.geometry.dispose();
 }
 const batched=new THREE.Group();batched.name='fishing-boat';
 for(const [material,geometries] of buckets){
  const geometry=mergeGeometries(geometries);
  if(!geometry)throw Error('Cannot batch coastal fishing craft');
  geometries.forEach(g=>g.dispose());
  batched.add(new THREE.Mesh(geometry,material));
 }
 return batched;
}
