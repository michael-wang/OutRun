import * as T from 'three';

export const lowerFordName='WP04 | Ford dry benches and cedar entry';
export const lowerFordShelf='WP04 | Shingle shelves, exposed risers and back benches';

export interface LowerFordBatch {
 name:string; matrix:number[]; instances:number[]|null; colors:number[]|null; count:number;
 geometry:unknown; material:Record<string,unknown>; map:{key:string; file:string; anisotropy:number}|null;
 castShadow:boolean; receiveShadow:boolean; renderOrder:number; bounds:number[][];
}
export interface LowerFordPacket { version:2; name:string; matrix:number[]; batches:LowerFordBatch[]; stats:LowerFordStats }
export interface LowerFordStats { triangles:number; batches:number; groundFaces:number; sources:string[]; oaks:number; pines:number }

const names=[lowerFordShelf,'WP04 | Exposed roots','WP04 | Shingle lenses','WP04 | Shelf sedges',
 'WP04 | RoadOak 0','WP04 | RoadOak 1','WP04 | RoadPine 0','WP04 | RoadPine 1'];
const finite=(values:unknown,size:number):values is number[]=>Array.isArray(values)&&values.length===size&&values.every(Number.isFinite);

export type LowerFordSlice='all'|'shelf'|'decor';

export async function mountBakedLowerFord(root:T.Group,signal:AbortSignal,slice:LowerFordSlice='all',beforeAttach?:(layer:T.Group,maps:Iterable<T.Texture>)=>Promise<void>){
 const expected=slice==='all'?names:slice==='shelf'?names.slice(0,1):names.slice(1);
 const objectName=slice==='decor'?lowerFordName+' | decoration':lowerFordName;
 const file=slice==='all'?'lower-ford-v2.json':'lower-ford-v2-'+slice+'.json';
 const url=import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/'+file;
 const resp=await fetch(url,{signal});
 if(!resp.ok)throw Error('Prepared lower Ford unavailable: '+resp.status);
 const p:LowerFordPacket=await resp.json();
 if(p.version!==2||p.name!==lowerFordName||!finite(p.matrix,16)||p.batches?.length!==expected.length||
    p.batches.some((b,i)=>!b||b.name!==expected[i])||root.getObjectByName(objectName))throw Error('Invalid lower Ford packet header');
 root.updateWorldMatrix(true,false);
 const inv=root.matrixWorld.clone().invert().toArray();
 if(!inv.every((v,i)=>Math.abs(v-p.matrix[i])<1e-7))throw Error('Prepared lower Ford origin mismatch');
 const layer=new T.Group(), geos=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),maps=new Map<string,T.Texture>(),instanced=new Set<T.InstancedMesh>();
 layer.name=objectName;layer.matrixAutoUpdate=false;layer.matrix.fromArray(p.matrix);
 const dispose=()=>{
  layer.removeFromParent();
  instanced.forEach(o=>o.dispose());geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());maps.forEach(m=>m.dispose());
  instanced.clear();geos.clear();materials.clear();maps.clear();
 };
 const loader=new T.BufferGeometryLoader(), matLoader=new T.MaterialLoader(), images=new T.TextureLoader();
 try{
  for(const b of p.batches){
   if(slice==='decor')await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
   signal.throwIfAborted();
   if(!finite(b.matrix,16)||!Number.isInteger(b.count)||b.count<1||b.count>256||
      (b.instances===null?b.count!==1:!finite(b.instances,b.count*16))||
      (b.colors!==null&&(!b.instances||!finite(b.colors,b.count*3)))||
      b.material?.type!=='MeshLambertMaterial'||(b.map?.key??undefined)!==b.material.map)
    throw Error('Invalid lower Ford batch '+b.name);
   if(b.map&&!maps.has(b.map.key)){
    if(!/^[a-z0-9_.-]+\.(?:png|webp|jpe?g)$/i.test(b.map.file)||!Number.isFinite(b.map.anisotropy))
      throw Error('Invalid lower Ford texture');
    const map=await images.loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/'+b.map.file);
    maps.set(b.map.key,map);map.colorSpace=T.SRGBColorSpace;map.anisotropy=b.map.anisotropy;
    signal.throwIfAborted();
   }
   matLoader.setTextures(Object.fromEntries(maps));
   const material=matLoader.parse(b.material);materials.add(material);
   const g=loader.parse(b.geometry);geos.add(g);
   const o=b.instances?new T.InstancedMesh(g,material,b.count):new T.Mesh(g,material);
   if(o instanceof T.InstancedMesh){
    instanced.add(o);
    o.instanceMatrix.array.set(b.instances!);
    if(b.colors)o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b.colors),3);
    o.computeBoundingSphere();
   }
   o.name=b.name;o.matrixAutoUpdate=false;o.matrix.fromArray(b.matrix);
   o.castShadow=b.castShadow;o.receiveShadow=b.receiveShadow;o.renderOrder=b.renderOrder;
   if(slice==='decor'){
    o.onAfterRender=()=>{
     if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-lower-ford-decor-draw-'+expected.indexOf(o.name));
     o.onAfterRender=()=>{};
    };
   }
   layer.add(o);
  }
  signal.throwIfAborted();
  const triangles=layer.children.reduce((sum,o)=>{const g=(o as T.Mesh).geometry;
   return sum+(g.index?.count??g.attributes.position.count)/3*(o instanceof T.InstancedMesh?o.count:1);},0);
  if(triangles!==p.stats?.triangles||p.stats?.batches!==layer.children.length)throw Error('Prepared lower Ford counts changed');
  if(beforeAttach)await beforeAttach(layer,maps.values());
  signal.throwIfAborted();
  root.add(layer);layer.updateMatrixWorld(true);
  signal.addEventListener('abort',dispose,{once:true});
  return {...p.stats,dispose};
 }catch(error){dispose();throw error;}
}

