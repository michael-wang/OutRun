import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { halfForSide, integration, sample, stationAtZ } from './canyon-road';
import layout from '../../content/stages/mountain/R05-facade-markers.layout.json';
// @ts-expect-error Julia's standalone handoff helper has no declarations.
import { mountFacadeMarker } from './wr-ap07-mount-facade.mjs';

export async function mountBridgeFacades(crest:T.Object3D, signal:AbortSignal){
 const anchor=integration?.bridge;
 const shell=crest.getObjectByName('Ridge_village_massing');
 if(!anchor || !(shell instanceof T.Mesh))return;
 const res=await fetch(import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/R05-facade-markers-v2.glb',{signal});
 if(!res.ok)return;
 const raw=(await new GLTFLoader().parseAsync(await res.arrayBuffer(),'')).scene;
 const group=new T.Group();
 group.name='R05_BridgeServiceFacades';
 const checks:{name:string;wallCorners:number;minRoad:number;triangles:number}[]=[];
 let mounted=false;
 try{
  signal.throwIfAborted();
  const road:{x:number;z:number;r:number}[]=[];
  for(let s=stationAtZ(anchor.z+1220);s<stationAtZ(anchor.z+1390);s+=.6){
   const p=sample(s);road.push({x:p.x,z:p.z,r:Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder});
  }
  const q=new T.Vector3(), source=shell.geometry.attributes.position;
  crest.updateWorldMatrix(true,true);
  for(const location of layout.placements){
   const [lo,hi]=location.candidateBodyBoundsCrest;
   const bounds=[lo,hi]; const vertexBits=new Set<number>();
   for(let i=0;i<source.count;i++){
    q.fromBufferAttribute(source,i).applyMatrix4(shell.matrixWorld);crest.worldToLocal(q);
    const a=[q.x,q.y,q.z]; let corner=0;
    if(a.every((val,k)=>{
     if(Math.abs(val-lo[k])<.012)return true;
     if(Math.abs(val-hi[k])<.012){corner|=1<<k;return true;}
     return false;
    }))vertexBits.add(corner);
   }
   if(vertexBits.size!==8)return;
   const prop=mountFacadeMarker(raw,location,bounds) as T.Mesh;
   const p=prop.geometry.attributes.position;let minRoad=Infinity;
   for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i).applyMatrix4(prop.matrix);crest.localToWorld(q);
    for(const r of road)minRoad=Math.min(minRoad,Math.hypot(q.x-r.x,q.z-r.z)-r.r);
   }
   if(minRoad<7.3 || !Number.isFinite(minRoad))return;
   checks.push({name:location.node,wallCorners:vertexBits.size,minRoad,triangles:(prop.geometry.index?.count??p.count)/3});
   group.add(prop);
  }
  signal.throwIfAborted();
  crest.add(group);mounted=true;return true;
 }finally{
  if(import.meta.env.DEV)console.info('AP07_JULIA_FACADE '+JSON.stringify({mounted,checks}));
  if(!mounted)raw.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
 }
}
