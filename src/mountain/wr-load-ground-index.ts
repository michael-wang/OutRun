type WorkSlice=()=>Promise<void>|undefined;
import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';

const cell=16;
const key=(x:number,z:number)=>x*1048576+z;
type Triangle={a:number;b:number;c:number;material:number};
type Grid={lookup:Map<number,Triangle[]>;large:Triangle[]};
const grids=new WeakMap<T.BufferGeometry,Map<boolean,Grid>>();
function makeGrid(g:T.BufferGeometry,grouped:boolean){
 const index=g.index,p=g.attributes.position,count=index?.count??p.count;
 const lookup=new Map<number,Triangle[]>(),large:Triangle[]=[];
 const push=(start:number,end:number,material:number)=>{
  for(let i=start;i+2<end;i+=3){
   const a=index?.getX(i)??i,b=index?.getX(i+1)??i+1,c=index?.getX(i+2)??i+2;
   const x0=p.getX(a),x1=p.getX(b),x2=p.getX(c),z0=p.getZ(a),z1=p.getZ(b),z2=p.getZ(c);
   const xl=Math.floor((Math.min(x0,x1,x2)-1e-5)/cell),xh=Math.floor((Math.max(x0,x1,x2)+1e-5)/cell);
   const zl=Math.floor((Math.min(z0,z1,z2)-1e-5)/cell),zh=Math.floor((Math.max(z0,z1,z2)+1e-5)/cell);
   const t={a,b,c,material};
   if((xh-xl+1)*(zh-zl+1)>48){large.push(t);continue;}
   for(let x=xl;x<=xh;x++)for(let z=zl;z<=zh;z++){
    const k=key(x,z),old=lookup.get(k);
    if(old)old.push(t);else lookup.set(k,[t]);
   }
  }
 };
 const {start,count:len}=g.drawRange;
 if(grouped){for(const r of g.groups)push(Math.max(r.start,start),Math.min(count,start+len,r.start+r.count),r.materialIndex??0);}
 else push(Math.max(0,start),Math.min(count,start+len),0);
 return {lookup,large};
}
/** Nearest vertical ground hit for immutable post-art mesh positions.
 * Per-geometry spatial bins are built only on first matching bounds. No
 * global raycast hook, asset edits, or collision code. General rays fall back. */
let lastSearch:string|undefined,groundEnabled=false,groundVerify=false;
function flags(){
 const search=location.search;
 if(search!==lastSearch){
  lastSearch=search;
  const q=wildRidgeLocalQuery(search);
  groundEnabled=q.get('wrLoadGround')==='1';
  groundVerify=q.get('wrGroundVerify')==='1';
 }
}
export function loadGroundHeight(ray:T.Raycaster,meshes:T.Mesh[]){
 if(!(import.meta.env.DEV||import.meta.env.PROD)||typeof location==='undefined')return ray.intersectObjects(meshes,false)[0]?.point.y;
 flags();
 if(!groundEnabled)
  return ray.intersectObjects(meshes,false)[0]?.point.y;
 let best=Infinity,bestY:number|undefined;
 const mtx=new T.Matrix4(),local=new T.Ray(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3();
 const take=(p:T.Vector3)=>{const d=ray.ray.origin.distanceTo(p);if(d>=ray.near&&d<=ray.far&&d<best){best=d;bestY=p.y;}};
 for(const mesh of meshes){
  if(!mesh.layers.test(ray.layers))continue;
  const g=mesh.geometry;
  const p=g.attributes.position;
  mtx.copy(mesh.matrixWorld).invert();local.copy(ray.ray).applyMatrix4(mtx);
  if(!p||mesh.type!=='Mesh'||mesh.morphTargetInfluences?.length||Math.abs(local.direction.x)+Math.abs(local.direction.z)>1e-8){
   const exact=ray.intersectObject(mesh,false)[0];if(exact)take(exact.point);continue;
  }
  if(!g.boundingBox)g.computeBoundingBox();
  if(g.boundingBox&&!local.intersectsBox(g.boundingBox))continue;
  const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material],grouped=Array.isArray(mesh.material);
  let variants=grids.get(g);if(!variants)grids.set(g,variants=new Map());
  let grid=variants.get(grouped);if(!grid)variants.set(grouped,grid=makeGrid(g,grouped));
  const run=(ts:Triangle[]|undefined)=>{if(!ts)return;for(const t of ts){
   const m=materials[t.material];if(!m)continue;
   a.fromBufferAttribute(p,t.a);b.fromBufferAttribute(p,t.b);c.fromBufferAttribute(p,t.c);
   const q=m.side===T.BackSide?local.intersectTriangle(c,b,a,true,hit):local.intersectTriangle(a,b,c,m.side===T.FrontSide,hit);
   if(q)take(q.applyMatrix4(mesh.matrixWorld));
  }};
  run(grid.lookup.get(key(Math.floor(local.origin.x/cell),Math.floor(local.origin.z/cell))));
  run(grid.large);
 }
 if(groundVerify){
  const expected=ray.intersectObjects(meshes,false)[0]?.point.y;
  if((bestY===undefined)!==(expected===undefined)||(expected!==undefined&&bestY!==undefined&&Math.abs(bestY-expected)>1e-6))
   throw Error('WR ground index changed a placement height: '+bestY+' vs '+expected);
 }
 return bestY;
}

/** Use after the source has been locally dressed and before read-only queries. */
export function invalidateGroundIndex(meshes: readonly T.Mesh[]){
 for(const m of meshes)grids.delete(m.geometry);
}async function makeGridSliced(g:T.BufferGeometry,grouped:boolean,slice:WorkSlice){
 const index=g.index,p=g.attributes.position,count=index?.count??p.count;
 const lookup=new Map<number,Triangle[]>(),large:Triangle[]=[];
 const push=async(start:number,end:number,material:number)=>{
  for(let i=start;i+2<end;i+=3){if((i-start)%768===0){const budget=slice?.();if(budget)await budget;}
   const a=index?.getX(i)??i,b=index?.getX(i+1)??i+1,c=index?.getX(i+2)??i+2;
   const x0=p.getX(a),x1=p.getX(b),x2=p.getX(c),z0=p.getZ(a),z1=p.getZ(b),z2=p.getZ(c);
   const xl=Math.floor((Math.min(x0,x1,x2)-1e-5)/cell),xh=Math.floor((Math.max(x0,x1,x2)+1e-5)/cell);
   const zl=Math.floor((Math.min(z0,z1,z2)-1e-5)/cell),zh=Math.floor((Math.max(z0,z1,z2)+1e-5)/cell);
   const t={a,b,c,material};
   if((xh-xl+1)*(zh-zl+1)>48){large.push(t);continue;}
   for(let x=xl;x<=xh;x++)for(let z=zl;z<=zh;z++){
    const k=key(x,z),old=lookup.get(k);
    if(old)old.push(t);else lookup.set(k,[t]);
   }
  }
 };
 const {start,count:len}=g.drawRange;
 if(grouped){for(const r of g.groups)await push(Math.max(r.start,start),Math.min(count,start+len,r.start+r.count),r.materialIndex??0);}
 else await push(Math.max(0,start),Math.min(count,start+len),0);
 return {lookup,large};
}
export async function prepareGroundRay(ray:T.Raycaster,meshes:T.Mesh[],slice:WorkSlice){
 if(typeof location==="undefined")return;flags();if(!groundEnabled)return;
 const mtx=new T.Matrix4(),local=new T.Ray();
 for(const mesh of meshes){
  if(!mesh.layers.test(ray.layers))continue;
  const g=mesh.geometry;if(!g.attributes.position||mesh.type!=="Mesh"||mesh.morphTargetInfluences?.length)continue;
  mtx.copy(mesh.matrixWorld).invert();local.copy(ray.ray).applyMatrix4(mtx);
  if(Math.abs(local.direction.x)+Math.abs(local.direction.z)>1e-8)continue;
  if(!g.boundingBox)g.computeBoundingBox();if(g.boundingBox&&!local.intersectsBox(g.boundingBox))continue;
  const grouped=Array.isArray(mesh.material);let variants=grids.get(g);if(!variants)grids.set(g,variants=new Map());
  if(!variants.has(grouped))variants.set(grouped,await makeGridSliced(g,grouped,slice));
 }
}