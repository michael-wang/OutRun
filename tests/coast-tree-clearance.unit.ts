import {expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {CoastTreeClearance,coastTreeClearance,coastTreeModelRadius} from '../src/coast-tree-clearance';
import {addCoastNature,loadCoastNature} from '../src/coast-nature';
import {addJourneyScenery} from '../src/scenery';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {shoulderProfile} from '../src/road-profile';

it('rejects canopies at a rotated roof corner without clearing nearby high terrain',()=>{
 const angle=Math.PI/4;
 const roof={key:'test roof',x:48,y:3,z:47,sin:Math.sin(angle),cos:Math.cos(angle),scale:1,
  bounds:new THREE.Box3(new THREE.Vector3(-2,0,-7),new THREE.Vector3(2,6,7))};
 const index=new CoastTreeClearance([roof]),position=new THREE.Vector3(48,3,47);
 const local=(x:number,z:number)=>position.clone().add(new THREE.Vector3(x,0,z).applyAxisAngle(new THREE.Vector3(0,1,0),angle));
 const near=local(2.9,6.8);
 expect(index.hit(near,9,1.2)?.key).toBe('test roof');
 expect(index.hit(local(5,6.8),9,1.2)).toBeUndefined();
 expect(index.hit(near.clone().add(new THREE.Vector3(0,9,0)),9,1.2)).toBeUndefined();
 expect(index.hit(local(0,0),10,.1)?.key).toBe('test roof');
 expect(coastTreeModelRadius([{position:[-2,100,0,0,0,3]}])).toBe(3);
});

it('keeps actual Coast grove and streamed tree canopies clear of buildings across chunk edges',async()=>{
 vi.stubGlobal('fetch',async(url:string)=>({ok:true,json:async()=>JSON.parse(readFileSync('public/'+String(url).replace(/^\//,''),'utf8'))}));
 try{
  await loadCoastNature();
  const {track,stage,halfAt,weightsAt}=coastWorkerRoad(),index=coastTreeClearance(track.sample);
  expect(coastTreeClearance(track.sample)).toBe(index);
  expect(index.buildings.map(b=>b.key)).toEqual(expect.arrayContaining(['farm@1750','mill@1737','shed@572','hamlet-farmhouse@1085']));
  let groves=0,nature=0;
  for(const [start,end] of [[300,1000],[1000,1742],[1742,2020],[3200,3700],[3700,4110],[5720,6380],[6900,7100]]){
   for(const mode of ['grove','stream'] as const){
    const scene=new THREE.Scene();
    if(mode==='grove')addJourneyScenery(scene,track.sample,track.length,stage.sceneryAct,stage.seed,halfAt,weightsAt,
     {start,end,coastUltra:true,openRoad:true,scenerySections:stage.scenerySections,shoulders:d=>shoulderProfile(d,stage.seed)});
    else addCoastNature(scene,track.sample,start,end);
    scene.traverse(node=>{
     if(!(node instanceof THREE.InstancedMesh))return;
     if(node.userData.coastShadowGroup==='vegetation'){
      const xyz=node.geometry.getAttribute('position'),matrix=new THREE.Matrix4(),root=new THREE.Vector3(),scale=new THREE.Vector3();
      let radius=0;
      for(let i=0;i<xyz.count;i++)radius=Math.max(radius,Math.hypot(xyz.getX(i),xyz.getZ(i)));
      for(let i=0;i<node.count;i++){
       node.getMatrixAt(i,matrix);root.setFromMatrixPosition(matrix);scale.setFromMatrixScale(matrix);
       expect(index.hit(root,scale.y,radius*Math.max(scale.x,scale.z))?.key).toBeUndefined();
      }
      if(mode==='grove')groves+=node.count;else nature+=node.count;
     }
     node.geometry.dispose(); (node.material as THREE.Material).dispose();
    });
   }
  }
  expect(groves).toBeGreaterThan(50);
  expect(nature).toBeGreaterThan(200);
 }finally{vi.unstubAllGlobals();}
});
