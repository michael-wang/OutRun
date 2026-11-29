import * as THREE from 'three';
import {expect,it} from 'vitest';
import {coastCrowdSlots,coastFinishCrowd} from '../src/coast-finish-crowd';
import {coastBeachHeight} from '../src/scenery-cross-section';
import {COAST_DRAIN_X} from '../src/coast-roadside-layout';

const finish=10150,half=()=>8.75;
const sample=(d:number)=>({position:new THREE.Vector3(0,3,d),right:new THREE.Vector3(1,.01,0),tangent:new THREE.Vector3(0,0,1)});
it('places the inland cheering figures on the far bank, not in the concrete drain',()=>{
 const slots=coastCrowdSlots(finish,sample,half);
 expect(slots).toHaveLength(47);
 for(const slot of slots){
  expect(slot.side>0?slot.x:Math.abs(slot.x)).toBeGreaterThan(slot.side>0?COAST_DRAIN_X.rightLip+1:half()+2);
  expect(slot.p.y).toBeCloseTo(coastBeachHeight(slot.x,3,.01,slot.distance)+.035,8);
 }
});
it('draws the rounded crowd in three batches and animates distinct elbows only near the finish',()=>{
 const stage=new THREE.Scene(),update=coastFinishCrowd(stage,finish,sample,half);
 const crowd=stage.getObjectByName('finish-supporters')!;
 const arms=crowd.getObjectByName('coast-spectator-jointed-arms') as THREE.InstancedMesh;
 const bodies=crowd.getObjectByName('coast-spectator-figures-and-rails') as THREE.Mesh;
 const triangles=bodies.geometry.index!.count/3+arms.geometry.index!.count/3*arms.count;
 expect(triangles).toBeLessThan(150000);
 expect(crowd.children.length).toBe(3);
 expect(crowd.visible).toBe(false);
 update(finish-20,0);
 expect(crowd.visible).toBe(true);
 const pose=(i:number)=>{const m=new THREE.Matrix4();arms.getMatrixAt(i,m);return m.elements.slice();};
 const before=pose(2),neighbour=pose(10);
 update(finish,1/100);expect(pose(2)).toEqual(before);
 update(finish+25,.29);expect(pose(2)).not.toEqual(before);
 expect(pose(10).map((v,i)=>v-neighbour[i])).not.toEqual(pose(2).map((v,i)=>v-before[i]));
 update(finish-650,1);expect(crowd.visible).toBe(false);
});
