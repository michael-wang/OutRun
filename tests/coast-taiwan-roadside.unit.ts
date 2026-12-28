import {it,expect} from 'vitest';
import * as THREE from 'three';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastBeachHeight} from '../src/scenery-cross-section';
import {coastDrainCovered,coastDrainBridgeAt,COAST_DRAIN_X} from '../src/coast-roadside-layout';
import {buildCoastRoadsideDrain,buildCoastRoadsideWater} from '../src/coast-roadside-geometry';

const runtime=coastWorkerRoad(),track=runtime.track,sample=track.sample;
const ground=(d:number,x:number)=>{
 const p=sample(d);
 return coastBeachHeight(x,p.position.y,p.right.y,d);
};

it('replaces the left highway rail with one batched timber fence without moving the collision line',async()=>{
 const {coastVisibleBarrierStyle,coastBarrierStyle,coastBarrierClearance,coastDriveBounds}=await import('../src/coast-layout');
 const {addCoastResort}=await import('../src/coast-resort');
 const d=9240,half=8.75,scene=new THREE.Scene();
 expect(coastVisibleBarrierStyle(9080,-1)).toBe('rail');
 expect(coastVisibleBarrierStyle(d,-1)).toBe('farm-fence');
 expect(coastBarrierStyle(d,-1)).toBe('rail');
 expect(coastDriveBounds(d,half).left).toBeCloseTo(-half-coastBarrierClearance(d,-1)+.05);
 addCoastResort(scene,sample,()=>half,9200,9270);
 const meshes=scene.children as THREE.InstancedMesh[];
 expect(meshes.map(m=>m.geometry.name)).toEqual(['coast-farm-timber-fence']);
 expect(meshes[0].count).toBeGreaterThan(24);
 meshes.forEach(m=>{m.geometry.dispose();(m.material as THREE.Material).dispose();});
});

it('removes the 2.73 km driveway slab without removing the hillside drain',()=>{
 const d=2730,x=(COAST_DRAIN_X.innerLeft+COAST_DRAIN_X.innerRight)/2;
 expect(coastDrainBridgeAt(d)).toBeUndefined();
 expect(coastDrainCovered(d)).toBe(false);
 const p=sample(d),above=p.position.clone().addScaledVector(p.right,x);above.y+=3;
 const geometry=buildCoastRoadsideDrain(sample,d-12,d+12)!;
 const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),mesh=new THREE.Mesh(geometry,mat);
 const hit=new THREE.Raycaster(above,new THREE.Vector3(0,-1,0)).intersectObject(mesh)[0];
 const flush=ground(d,COAST_DRAIN_X.leftLip)+.055+p.right.y*(x-COAST_DRAIN_X.leftLip);
 expect(hit?.point.y).toBeLessThan(flush+.065);
 const water=buildCoastRoadsideWater(sample,d-12,d+12);expect(water).not.toBeNull();water?.dispose();
 geometry.dispose();mat.dispose();
});
