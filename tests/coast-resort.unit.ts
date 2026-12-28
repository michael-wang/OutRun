import {it,expect} from 'vitest';
import * as THREE from 'three';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastRunoffWidth} from '../src/coast-runoff';
import {COAST_CROSSWALKS,coastBarrierStyle,coastBarrierClearance,coastDriveBounds,COAST_BEACHES} from '../src/coast-layout';
import {addCoastResort} from '../src/coast-resort';
const runtime=coastWorkerRoad(),track=runtime.track,halfAt=runtime.halfAt;
it('keeps concrete and rails outside the driven lanes, bounded in height and batched',()=>{
 const scene=new THREE.Scene(),stats=addCoastResort(scene,track.sample,halfAt,0,1000);
 expect(stats.draws).toBe(2);expect(scene.children).toHaveLength(2); // concrete stones and sparse seaward metal rails, no dark boulders
 const matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
 for(const mesh of scene.children as THREE.InstancedMesh[]){
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);scale.setFromMatrixScale(matrix);expect(scale.y).toBeLessThanOrEqual(mesh.geometry.name==='coast-ungarded-natural-rock'?2.5:.721);
   const p=new THREE.Vector3().setFromMatrixPosition(matrix);
   let distance=Infinity;for(let d=0;d<=1010;d+=1)distance=Math.min(distance,p.clone().sub(track.sample(d).position).setY(0).length());
   expect(distance).toBeGreaterThan(9.35); // concrete stones sit just outside the new 10m paved verge
  }
  mesh.dispose();mesh.geometry.dispose();(mesh.material as THREE.Material).dispose();
 }
});

it('protects the entire sea-side with low visible rails and linked promenade blocks',()=>{
 for(const bay of COAST_BEACHES){
  const half=Math.min(440,bay.radius*.70);
  for(let d=Math.ceil((bay.distance-half+24)/12)*12;d<bay.distance+half-24;d+=12)
   if(!COAST_CROSSWALKS.some(at=>Math.abs(d-at)<14))
    expect(coastBarrierStyle(d,-1)).toBe(coastRunoffWidth(d)>0?'rail':'block');
 }
 for(let d=240;d<=1740;d+=12)
  expect(coastBarrierStyle(d,-1)).toBe('rail');
 expect(coastBarrierStyle(4100,1)).toBe('none'); // covered town drain; no rail
 expect(coastBarrierStyle(850,1)).toBe('block'); // rural concrete stones
 expect(coastBarrierStyle(8700,1)).toBe('none'); // unguarded fishing countryside
 expect(coastBarrierStyle(5500,1)).toBe('none'); // covered town drains have no metal rail
 expect(coastBarrierStyle(3300,1)).toBe('none'); // open visitor-coast drainage
 expect(coastBarrierStyle(2740,1)).toBe('none'); // visitor-coast gutter with no railing
 for(const at of COAST_CROSSWALKS){
  expect(['rail','block']).toContain(coastBarrierStyle(at,-1));
  expect(coastBarrierStyle(at,1)).toBe('opening');
 }
 const styles=Array.from({length:834},(_,i)=>coastBarrierStyle(i*12,-1));
 expect(styles.slice(1).filter((v,i)=>v!==styles[i]).length).toBeLessThan(50); // a few authored open/rail pockets, never 12m alternation
});

it('R5c: the visible seaward guardrail matches the real coast collision bound',()=>{
 for(const d of [350,1200,2560,4100,7500,10500,10800,11710,12930,14550]){
  const style=coastBarrierStyle(d,-1);
  expect(style==='rail'||style==='block').toBe(true);
  const limit=coastDriveBounds(d,8.75).left;
  const visible=-8.75-coastBarrierClearance(d,-1);
  expect(Math.abs(limit-visible)).toBeLessThan(.50);
 }
 const scene=new THREE.Scene(),stats=addCoastResort(scene,track.sample,halfAt,12000,12120);
 expect(stats.draws).toBeGreaterThan(0);
 const mesh=scene.children.find(x=>x instanceof THREE.InstancedMesh&&x.geometry.name==='coast-rail') as THREE.InstancedMesh;
 expect(mesh.count).toBeGreaterThan(15);
 scene.traverse(o=>{if(o instanceof THREE.InstancedMesh){o.geometry.dispose();(o.material as THREE.Material).dispose();}});
});
