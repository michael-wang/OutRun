import {describe,it,expect,vi,afterAll} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import * as THREE from 'three';
import {coastHillHeight} from '../src/coast-terrain';
import {COAST_DRAIN_X} from '../src/coast-roadside-layout';
import {lawnWeight,meadowCover} from '../src/coast-meadow-layout';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {COAST_SEA_LEVEL} from '../src/scenery-cross-section';
import {coconutPalm} from '../src/coast-coconut-palms';
import {addCoastNature,loadCoastNature} from '../src/coast-nature';
import {TREE_DRAW_DISTANCE} from '../src/tree-models';
import {prepareRoadChunk} from '../src/road-chunk';
import {shoulderProfile} from '../src/road-profile';

const runtime=coastWorkerRoad(),track=runtime.track,stage=runtime.stage,assets=JSON.parse(readFileSync('public/assets/coast-nature/models.json','utf8'));
const woods=JSON.parse(readFileSync('public/assets/coast-nature/headland-grove.json','utf8'));
afterAll(()=>vi.unstubAllGlobals());
describe('sunset coast nature',()=>{
 it('carries the turf mask across chunk seams and over the last hill strip',()=>{
  const boundary=2000,seen:number[][]=[];
  for(const [start,end] of [[1000,boundary],[boundary,3000]]){
   const terrain=prepareRoadChunk(track.sample,()=>7,()=>[1,0,0],start,end,track.length,false,true,[],d=>shoulderProfile(d,804),undefined,true,undefined,stage.scenerySections).find(m=>m.kind==='grass')!;
   const edge=[];
   const frame=track.sample(boundary);
   for(let i=0;i<terrain.positions.length;i+=3){
    const dx=terrain.positions[i]-frame.position.x,dz=terrain.positions[i+2]-frame.position.z;
    if(Math.abs(dx*frame.right.z-dz*frame.right.x)<.003)edge.push(terrain.uvs[2*i/3]);
   }
   expect(edge.length).toBeGreaterThan(0);expect(edge.at(-1)).toBe(1);seen.push(edge);
  }
  expect(seen[0]).toEqual(seen[1]);
  expect(meadowCover(450,2530)).toBe(1);
  const heights=Array.from({length:25},(_,i)=>coastHillHeight(48,1774+i*8));
  expect(Math.max(...heights)-Math.min(...heights)).toBeGreaterThan(.7);
  for(const d of [537,1270,9350])expect(meadowCover(45,d)).toBe(0);
  expect(meadowCover(45,3700)).toBe(1);
  expect(lawnWeight(45,3700)).toBe(1);
  expect(lawnWeight(260,3700)).toBe(0);
  for(const d of [537,1270,1774,3700,9350])expect(meadowCover(365,d)).toBe(1);
  expect(meadowCover(COAST_DRAIN_X.rightLip,1774)).toBe(0);
 });
 it('roots batched source models on the rendered hill mesh, with bounded far geometry',async()=>{
  const fetchModels=vi.fn(async(url:string)=>({ok:true,json:async()=>url.endsWith('headland-grove.json')?woods:assets}));
  vi.stubGlobal('fetch',fetchModels);
  await Promise.all([loadCoastNature(),loadCoastNature()]);
  expect(fetchModels).toHaveBeenCalledTimes(2);
  // Chapter II intentionally has scattered scrub, unlike the former densely
  // wooded 1–2km stretch; use the new quiet-beach chapter for this ground check.
  const start=2000,end=3000,scene=new THREE.Scene();
  addCoastNature(scene,track.sample,start,end);
  const crowns=scene.children.filter(o=>o.userData.nature?.leafCutout&&o.userData.nature.center===2900) as THREE.InstancedMesh[];
  expect(crowns).toHaveLength(2);
  const size=new THREE.Vector3(),transform=new THREE.Matrix4();
  let mature=0;
  for(const mesh of crowns)for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,transform);
   if(size.setFromMatrixScale(transform).y>=7)mature++;
  }
  expect(mature).toBeGreaterThanOrEqual(16);expect(mature).toBeLessThanOrEqual(48);
  expect(crowns.every(mesh=>mesh.userData.nature.center===2900&&mesh.geometry.index)).toBe(true);
  const terrain=prepareRoadChunk(track.sample,()=>7,()=>[1,0,0],start,end,track.length,false,true,[],d=>shoulderProfile(d,804),undefined,true,undefined,stage.scenerySections).find(m=>m.kind==='grass')!;
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(terrain.positions,3));geometry.setIndex(new THREE.BufferAttribute(terrain.indices,1));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));mesh.updateMatrixWorld(true);
  const matrix=new THREE.Matrix4(),base=new THREE.Vector3();let checked=0;
  for(const child of scene.children){const o=child as THREE.InstancedMesh,n=o.userData.nature;
   if(n.near)expect(o.geometry.attributes.position.count/3).toBeLessThan(200);
   if(n.texture)expect(existsSync('public/assets/coast-nature/'+n.texture)).toBe(true);
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,matrix);base.setFromMatrixPosition(matrix);
    const hits=new THREE.Raycaster(base.clone().add(new THREE.Vector3(0,100,0)),new THREE.Vector3(0,-1,0)).intersectObject(mesh);
    if(!hits.length&&o.geometry.attributes.position.count===coconutPalm.parts[0].position.length/3){
     // New shoreline palms root on the seaward beach, not this inland grass chunk.
     expect(base.y).toBeGreaterThan(COAST_SEA_LEVEL+1.3);checked++;continue;
    }
    expect(hits.length).toBeGreaterThan(0);
    expect(Math.abs(hits[0].point.y-base.y)).toBeLessThan(.08);checked++;
   }
  }
  expect(checked).toBeGreaterThan(15);
  // Trees and rocks remain in bounded 200 m instance batches.
  expect(checked).toBeLessThan(450);expect(scene.children.length).toBeLessThan(90);
  expect(scene.children.some(o=>o.name==='coast-instanced-grass')).toBe(false);
  expect(TREE_DRAW_DISTANCE).toBeGreaterThan(1200);
  const again=new THREE.Scene();addCoastNature(again,track.sample,start,end);
  expect(again.children.map(o=>Array.from((o as THREE.InstancedMesh).instanceMatrix.array))).toEqual(scene.children.map(o=>Array.from((o as THREE.InstancedMesh).instanceMatrix.array)));
  geometry.dispose();(mesh.material as THREE.Material).dispose();
 });
});
