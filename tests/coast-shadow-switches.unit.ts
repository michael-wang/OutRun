import {it,expect} from 'vitest';
import * as THREE from 'three';
import {COAST_STATIC_SHADOW_LAYER,COAST_DYNAMIC_SHADOW_LAYER,markCoastShadowCaster} from '../src/coast-shadow-layers';
import {coastShadowTechniqueSnapshot,setCoastShadowTechniqueEnabled} from '../src/coast-shadow-techniques';
import {configureCoastShadowLights,CoastShadowCache} from '../src/coast-shadow-coverage';

const sample=(d:number)=>({position:new THREE.Vector3(0,4,d)});
const mesh=()=>new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial());

it('turning a technique off does not hide meshes or disable individual casters',()=>{
 const tree=markCoastShadowCaster(mesh(),'static','vegetation');
 const truck=markCoastShadowCaster(mesh(),'dynamic','traffic');
 const treeMaterial=tree.material;
 try{
  expect(tree.layers.isEnabled(COAST_STATIC_SHADOW_LAYER)).toBe(true);
  expect(truck.layers.isEnabled(COAST_DYNAMIC_SHADOW_LAYER)).toBe(true);
  expect(setCoastShadowTechniqueEnabled('staticMap',false)).toBe(true);
  expect(setCoastShadowTechniqueEnabled('staticMap',false)).toBe(false);
  expect(coastShadowTechniqueSnapshot().staticMap).toBe(false);
  // The renderer bypasses the light/depth pass; instances remain visible.
  expect(tree.visible).toBe(true);
  expect(tree.castShadow).toBe(true);
  expect(tree.material).toBe(treeMaterial);
  expect(truck.visible).toBe(true);
  expect(truck.castShadow).toBe(true);
  const lateTree=markCoastShadowCaster(mesh(),'static','vegetation');
  expect(lateTree.castShadow).toBe(true);
  lateTree.geometry.dispose();(lateTree.material as THREE.Material).dispose();
 }finally{
  setCoastShadowTechniqueEnabled('staticMap',true);
  tree.geometry.dispose();(tree.material as THREE.Material).dispose();
  truck.geometry.dispose();(truck.material as THREE.Material).dispose();
 }
});

it('a disabled live shadow map stops its depth pass without altering cached static shading',()=>{
 const near=new THREE.DirectionalLight(),far=new THREE.DirectionalLight(),scene=new THREE.Scene();
 const cache=new CoastShadowCache(near,far,sample,10000);
 configureCoastShadowLights(near,far,true);
 try{
  expect(cache.near.castShadow).toBe(true);
  expect(cache.far.castShadow).toBe(true);
  expect(setCoastShadowTechniqueEnabled('dynamicMap',false)).toBe(true);
  cache.refreshLightCasting();
  expect(cache.near.castShadow).toBe(false);
  expect(cache.far.castShadow).toBe(true);
  expect(cache.update(sample(500).position,500,1)).toBe(true);
 }finally{
  setCoastShadowTechniqueEnabled('dynamicMap',true);
  cache.refreshLightCasting();
 }
 expect(cache.near.castShadow).toBe(true);
 expect(scene.children).toHaveLength(0);
});

it('static cache fully skips its camera/depth updates when off, and rebuilds on re-enable',()=>{
 const near=new THREE.DirectionalLight(),far=new THREE.DirectionalLight(),cache=new CoastShadowCache(near,far,sample,10000);
 configureCoastShadowLights(near,far,true);
 expect(cache.update(sample(500).position,500,1)).toBe(true);
 const oldCount=cache.stats.staticRefreshRequests;
 try{
  expect(setCoastShadowTechniqueEnabled('staticMap',false)).toBe(true);
  cache.refreshLightCasting();
  expect(far.castShadow).toBe(false);
  expect(near.castShadow).toBe(true);
  expect(cache.update(sample(1500).position,1500,5)).toBe(false);
  expect(cache.stats.staticRefreshRequests).toBe(oldCount);
 }finally{
  setCoastShadowTechniqueEnabled('staticMap',true);
  cache.refreshLightCasting();
 }
 cache.invalidate();
 expect(cache.update(sample(500).position,500,1)).toBe(true);
 expect(far.castShadow).toBe(true);
 expect(far.shadow.needsUpdate).toBe(true);
 expect(cache.stats.staticRefreshRequests).toBe(oldCount+1);
});
