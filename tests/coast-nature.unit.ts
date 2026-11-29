import {describe,it,expect,vi,afterAll} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import * as THREE from 'three';
import {inlandPoint} from '../src/coast-inland-projection';
import {inlandSpur,coastalFold} from '../src/coast-folds';
import {coastHillHeight,coastWildness} from '../src/coast-terrain';
import {COAST_DRAIN_X} from '../src/coast-roadside-layout';
import {lawnWeight,meadowCover} from '../src/coast-meadow-layout';
import {addVergeGrass} from '../src/coast-verge-grass';
import {COAST_DISTRICTS} from '../src/coast-layout';
import {farmPlainMask} from '../src/coast-farm-layout';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastBeachHeight,COAST_SEA_LEVEL} from '../src/scenery-cross-section';
import {coconutPalm} from '../src/coast-coconut-palms';
import {addCoastNature,loadCoastNature,COAST_HERO_TREE_SITES} from '../src/coast-nature';
import {roadsideTrees,TREE_DRAW_DISTANCE} from '../src/tree-models';
import {addJourneyScenery} from '../src/scenery';
import {prepareRoadChunk} from '../src/road-chunk';
import {COAST_STAGE} from '../src/content/coast-stage';
import {shoulderProfile} from '../src/road-profile';

const runtime=coastWorkerRoad(),track=runtime.track,stage=runtime.stage,assets=JSON.parse(readFileSync('public/assets/coast-nature/models.json','utf8'));
const woods=JSON.parse(readFileSync('public/assets/coast-nature/headland-grove.json','utf8'));
afterAll(()=>vi.unstubAllGlobals());
describe('sunset coast nature',()=>{
 it('keeps a fixed sunset and continuous world-space heading on the reauthored opening',()=>{
  // The old test fixed four seaside vistas to 0.3..0.45 rad. R5a explicitly
  // replaces the road before scenic vistas are laid out, so only geometry
  // continuity and bounded cornering are asserted at the whitebox stage.
  const sunAzimuth=Math.atan2(.66,.75);
  let minimum=Infinity,maximum=-Infinity;
  for(let d=350;d<=10350;d+=25){
   const p=track.sample(d),angle=p.roadHeading+sunAzimuth;
   expect(Number.isFinite(angle+p.curvature+p.right.y)).toBe(true);
   const racingApex=COAST_STAGE.road.turns.some(bend=>bend.warnOnApproach&&d>=bend.start&&d<=bend.end);
    expect(Math.abs(p.curvature)).toBeLessThan(racingApex ? 1/94 : .006);
   minimum=Math.min(minimum,angle);maximum=Math.max(maximum,angle);
  }
  // Player orientation relative to the same sun changes significantly.
  expect(maximum-minimum).toBeGreaterThan(.3);
  for(const edge of [1400,2320,3050,3810,3950,4710]){
   const before=track.sample(edge-.05),after=track.sample(edge+.05);
   expect(Math.abs(before.roadHeading-after.roadHeading)).toBeLessThan(.01);
   expect(before.position.distanceTo(after.position)).toBeLessThan(.2);
  }
 });
 it('leaves a broad flat coastal plain and district forecourts, with hills in the middle distance',()=>{
  for(let d=350;d<10350;d+=25)for(const x of [-60,-13,0,13,18,45,70,88])if(x<=13||(!coastalFold(x,d)&&!inlandSpur(x,d)&&!farmPlainMask(x,d)&&!meadowCover(x,d)))expect(coastHillHeight(x,d)).toBe(0);
  for(const zone of COAST_DISTRICTS)for(let d=zone.start;d<zone.end;d+=25){expect(coastWildness(d)).toBe(0);for(const x of [24,40,65])expect(coastHillHeight(x,d)).toBe(0);}
  for(const d of [1250,1750,4650,6150,7600]){
   const heights=Array.from({length:32},(_,i)=>coastHillHeight(140+i*10,d));
   expect(Math.max(...heights)).toBeGreaterThan(14);
   expect(heights.some((h,i)=>i>0&&h<heights[i-1]-.1)).toBe(true);
  }
  for(const zone of COAST_DISTRICTS)for(const d of [zone.start,zone.end]){
   // A sloping face may change by millimetres across a 2 mm sample. A step
   // at a parcel boundary would persist when the sample interval contracts.
   const difference=(delta:number)=>Math.abs(coastHillHeight(155,d-delta)-coastHillHeight(155,d+delta));
   expect(difference(.0001)).toBeLessThan(.00001+.14*difference(.001));
  }
 });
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
 it('plants shorter roadside blades in town using the same bounded batch recipe',()=>{
  const heights=(start:number)=>{
   const scene=new THREE.Scene();
   const stats=addVergeGrass(scene,track.sample,()=>7,d=>shoulderProfile(d,804),start,start+160);
   expect(stats.instances).toBeGreaterThan(25);
   expect(stats.draws).toBeLessThanOrEqual(3);
   return (scene.children as THREE.InstancedMesh[]).flatMap(mesh=>{
    const m=new THREE.Matrix4();
    return Array.from({length:mesh.count},(_,i)=>{mesh.getMatrixAt(i,m);return m.elements[5];});
   });
  };
  expect(Math.min(...heights(2200))).toBeGreaterThan(.7);
  expect(Math.max(...heights(3500))).toBeLessThan(.5);
 });
 it.each([3610,4216])('plants the lawns inland of the frontage but keeps the street clear at %i m',d=>{
  const sample=((z:number)=>({position:new THREE.Vector3(0,0,z),right:new THREE.Vector3(1,0,0)})) as typeof track.sample;
  const scene=new THREE.Scene();
  addVergeGrass(scene,sample,()=>7,undefined,d-30,d+30);
  let inland=0;
  const pose=new THREE.Matrix4();
  for(const mesh of scene.children as THREE.InstancedMesh[])for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,pose);
   const [x,,z]=new THREE.Vector3().setFromMatrixPosition(pose).toArray();
   if(x>40&&x<100)inland++;
   if(x<64)expect(Math.abs(z-d)).toBeGreaterThan(3);
  }
  expect(inland).toBeGreaterThan(15);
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

describe('baked trees throughout the game',()=>{
 it('keeps distinct 3D branches and cutout leaves in both detail budgets',()=>{
  expect(Object.keys(assets)).toEqual(['Rock_Medium_2']);
  for(const species of ['Oak','Pine'] as const){
   const compact=roadsideTrees[('Road'+species) as keyof typeof roadsideTrees],full=woods['Grove'+species];
   expect(compact.parts).toHaveLength(2);
   expect(compact.parts.map(p=>p.texture)).toEqual(['Bark_NormalTree.png',species.toLowerCase()+'_color.png']);
   expect(compact.parts[1].leafCutout).toBe(true);
   for(const part of compact.parts){
    expect(part.normal.length).toBe(part.position.length);
    expect(part.uv.length*3).toBe(part.position.length*2);
    for(const axis of [0,1,2]){
     const values=part.position.filter((_,i)=>i%3===axis);
     expect(Math.max(...values)-Math.min(...values)).toBeGreaterThan(.12);
    }
   }
   const tris=(m:typeof compact)=>m.parts.reduce((n,p)=>n+p.index.length/3,0);
   expect(tris(compact)).toBeLessThan(1000);
   expect(tris(compact)).toBeLessThan(tris(full));
  }
 });
 it.each([[1,0,0,'pine_color.png'],[0,1,0,'oak_color.png'],[0,0,1,'oak_color.png']] as const)(
  'pairs bark and foliage at matching roadside positions for biome %i/%i/%i',(coast,canyon,city,leaf)=>{
   const scene=new THREE.Scene();
   addJourneyScenery(scene,track.sample,track.length,0,1,()=>7,()=>[coast,canyon,city],{start:0,end:1000,openRoad:true});
   const trees:THREE.InstancedMesh[]=[];
   scene.traverse(o=>{if(o instanceof THREE.InstancedMesh&&o.userData.nature)trees.push(o);});
   const foliage=trees.filter(o=>o.userData.nature.texture===leaf&&o.userData.nature.leafCutout);
   expect(foliage.length).toBeGreaterThan(0);
   for(const crown of foliage){
    const trunk=trees.find(o=>o.userData.nature.texture==='Bark_NormalTree.png'&&o.userData.nature.center===crown.userData.nature.center);
    expect(trunk?.instanceMatrix.array).toEqual(crown.instanceMatrix.array);
   }
  });
 it('keeps a bark trunk and textured branching canopy at each authored field-edge site',async()=>{
  vi.stubGlobal('fetch',vi.fn(async(url:string)=>({ok:true,json:async()=>url.endsWith('headland-grove.json')?woods:assets})));
  await loadCoastNature();
  const scene=new THREE.Scene();
  for(const start of [0,1000])addCoastNature(scene,track.sample,start,start+1000);
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3();
  for(const [d,x] of [...COAST_HERO_TREE_SITES.map(t=>[t.d,t.x]),[148,72],[460,267],[760,266],[1310,265],[1660,268]]){
   const frame=track.sample(d),site=inlandPoint(track.sample,d,x,frame);
   const parts:THREE.InstancedMesh[]=[];
   for(const obj of scene.children as THREE.InstancedMesh[])for(let i=0;i<obj.count;i++){
    obj.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);
    if(Math.hypot(position.x-site.x,position.z-site.z)<.01)parts.push(obj);
   }
   expect(parts).toHaveLength(2);
   expect(parts.some(m=>m.userData.nature.texture==='Bark_NormalTree.png')).toBe(true);
   expect(parts.some(m=>m.userData.nature.leafCutout&&m.geometry.hasAttribute('uv'))).toBe(true);
  }
 });
});
