import {artGroundProbe} from './wr-r9-art-ground';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { halfForSide, integration, sample, stationAtZ } from './canyon-road';
import layout from '../../content/stages/mountain/R05-bridge-yard.layout.json';
// Julia's pure glTF fitting helper is kept byte-for-byte from the handoff.
// @ts-expect-error the handed-off module is untyped
import { fitBridgeYard } from './wr-ap07-fit-bridge-yard.mjs';

export async function mountBridgeYard(crest:T.Object3D,signal:AbortSignal){
 const soil=crest.getObjectByName('Terrain'), offset=integration?.bridge;
 if(!soil||!offset)return;
 crest.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0)),q=new T.Vector3();
 const probe=artGroundProbe('yard',[soil],true);
 function ground(x:number,z:number){
  ray.ray.origin.copy(crest.localToWorld(q.set(x,530,z)));
  const h=probe(ray);return h?crest.worldToLocal(h).y:null;
 }
 const asset=await fetch(import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/R05-bridge-yard.glb',{signal});
 if(!asset.ok)return;
 const raw=(await new GLTFLoader().parseAsync(await asset.arrayBuffer(),'')).scene;
 const inputs=new Set<T.BufferGeometry>(), materials=new Set<T.Material>(),maps=new Set<T.Texture>();
 raw.traverse(o=>{if(o instanceof T.Mesh){inputs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v instanceof T.Texture)maps.add(v);}}});
 let mounted=false,cleanup:(()=>void)|undefined;
 try{
  signal.throwIfAborted();
  const fit=fitBridgeYard(raw,layout,ground) as {group:T.Group;dispose:()=>void};
  cleanup=fit.dispose;
  const road:{x:number;z:number;r:number}[]=[];
  for(let s=stationAtZ(offset.z+1090);s<stationAtZ(offset.z+1230);s+=.6){
   const p=sample(s);road.push({x:p.x,z:p.z,r:Math.max(halfForSide(p,1),halfForSide(p,-1))+p.shoulder});
  }
  let minRoad=Infinity, vertices=0;
  const used=new Set<T.BufferGeometry>();
  fit.group.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   used.add(o.geometry);const p=o.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); crest.localToWorld(q);
    for(const r of road)minRoad=Math.min(minRoad,Math.hypot(q.x-r.x,q.z-r.z)-r.r);
    vertices++;
   }
  });
  const passed=vertices>0&&minRoad>=layout.minRoadEdgeClearanceM+.30;
  if(import.meta.env.DEV)console.info('AP07_JULIA_YARD '+JSON.stringify({vertices,minRoad,mounted:passed}));
  if(!passed)return;
  crest.add(fit.group);mounted=true;
  for(const g of inputs)if(!used.has(g))g.dispose();
 }finally{
  if(!mounted){cleanup?.();for(const g of inputs)g.dispose();for(const m of materials)m.dispose();for(const t of maps)t.dispose();}
 }
}