import {it,expect} from 'vitest';
import * as THREE from 'three';
import {Traffic} from '../src/traffic';
import {configureCoastShadowLights} from '../src/coast-shadow-coverage';
import {markCoastShadowCaster} from '../src/coast-shadow-layers';
import {straightRoad} from './fixtures/straight-road';

const sample=straightRoad(4);

it('static casters are separated from dynamic depth passes without hiding main-camera geometry',()=>{
 const house=markCoastShadowCaster(new THREE.Mesh(new THREE.BoxGeometry(3,5,4)), 'static');
 const truck=markCoastShadowCaster(new THREE.Mesh(new THREE.BoxGeometry(3,3,7)), 'dynamic');
 const camera=new THREE.PerspectiveCamera();
 const sun=new THREE.DirectionalLight(),far=new THREE.DirectionalLight();
 configureCoastShadowLights(sun,far,true);
 expect(camera.layers.test(house.layers)).toBe(true);
 expect(camera.layers.test(truck.layers)).toBe(true);
 expect(sun.shadow.camera.layers.test(house.layers)).toBe(false);
 expect(sun.shadow.camera.layers.test(truck.layers)).toBe(true);
 expect(far.shadow.camera.layers.test(house.layers)).toBe(true);
 expect(far.shadow.camera.layers.test(truck.layers)).toBe(false);
 house.geometry.dispose();truck.geometry.dispose();
});

it('substeps can defer the traffic mesh uploads while retaining race state and final poses',()=>{
 function setup(){
  const scene=new THREE.Scene();
  const traffic=new Traffic(scene,sample,()=>8.75,5000,804,()=>true,[],undefined,true,true);
  traffic.enableRaceMode();traffic.update(0,350,0,55);
  return {scene,traffic};
 }
 const full=setup(),deferred=setup(),camera=new THREE.PerspectiveCamera(55,2,.1,1400);
 camera.position.set(0,8,330);camera.lookAt(0,4,550);camera.updateMatrixWorld();
 const meshes=(s:THREE.Scene)=>s.getObjectByName('traffic-sunset-shadows') as THREE.InstancedMesh;
 const before=meshes(deferred.scene).instanceMatrix.version;
 try{
  for(let n=1;n<=12;n++){
   const time=n/120,player=350+55*time;
   expect(deferred.traffic.update(time,player,0,55,undefined,412,false))
    .toBe(full.traffic.update(time,player,0,55));
  }
  expect(meshes(deferred.scene).instanceMatrix.version).toBe(before);
  expect(deferred.traffic.snapshot()).toEqual(full.traffic.snapshot());
  for(const {traffic} of [full,deferred])traffic.update(.1,355.5,0,55,camera);
  expect(meshes(deferred.scene).count).toBeGreaterThan(0);
  expect(meshes(deferred.scene).count).toBe(meshes(full.scene).count);
  expect(meshes(deferred.scene).instanceMatrix.array).toEqual(meshes(full.scene).instanceMatrix.array);
 }finally{full.traffic.dispose();deferred.traffic.dispose();}
});
