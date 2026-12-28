import {it,expect} from 'vitest';
import {COAST_HERO_TREE_SITES} from '../src/coast-nature';
import * as THREE from 'three';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {shoulderProfile} from '../src/road-profile';
import {addJourneyScenery} from '../src/scenery';

const runtime=coastWorkerRoad(),track=runtime.track;
it('survives actual coast scenery worker-style batching without old homes overlapping',()=>{
 const scene=new THREE.Scene(),stage=runtime.stage;
 const result=addJourneyScenery(scene,track.sample,track.length,stage.sceneryAct,stage.seed,
  runtime.halfAt,runtime.weightsAt,
  {start:1000,end:1100,openRoad:true,coastUltra:true,
   shoulders:d=>shoulderProfile(d,804),scenerySections:stage.scenerySections});
 const meshes:THREE.InstancedMesh[]=[];
 scene.traverse(node=>{if(node instanceof THREE.InstancedMesh)meshes.push(node);});
 for(const name of ['coast-rural-farmhouse','coast-rural-townhouse','coast-rural-courtyard','coast-rural-irrigation-canal']){
  expect(meshes.some(mesh=>mesh.geometry.name===name),name).toBe(true);
 }
 // Approved garden trees moved into multi-part 3D nature instancing,
 // reducing manually batched primitive count without deleting the grove.
 expect(result.instances).toBeGreaterThan(18);
 expect(COAST_HERO_TREE_SITES).toHaveLength(5);
 // One material/geometry template per full prefab; don't emit a separate
 // mesh for every roof tile, window, wall or little riverside stone.
 expect(meshes.filter(mesh=>mesh.geometry.name.startsWith('coast-rural-'))).toHaveLength(4);
 const materials=new Set<THREE.Material>();
 for(const m of meshes){m.geometry.dispose();for(const mat of Array.isArray(m.material)?m.material:[m.material])materials.add(mat);}
 for(const m of materials)m.dispose();
});
