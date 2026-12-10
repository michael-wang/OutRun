import * as T from 'three';
import {artGroundKey} from './wr-r9-art-ground';

const types={Float32Array,Float64Array,Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array};
type Format=keyof typeof types;
type Packed={type:Format;itemSize:number;normalized:boolean;offset:number;count:number};
type Description={name:string;attrs:Record<string,Packed>;index:Packed|null;groups:T.BufferGeometry['groups'];userData:Record<string,unknown>};
type Entry={name:string;geometry:Description};
type Header={key:string;entries:Entry[]};

function identity(earth:T.Mesh[],creek:T.Mesh[],dependencies:unknown){
 const surfaces=artGroundKey([...earth,...creek],false);
 if(!surfaces)return null;
 let hash=2166136261;
 const text=JSON.stringify({names:[...earth,...creek].map(o=>o.name), dependencies});
 for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
 return surfaces+'-'+(hash>>>0).toString(16);
}

export function fordReliefCapture(earth:T.Mesh[],creek:T.Mesh[],dependencies:unknown, entries:{source:T.Mesh;geometry:T.BufferGeometry}[]){
 const key=identity(earth,creek,dependencies);
 if(!key)return;
 const data=entries.map(e=>({name:e.source.name,geometry:e.geometry.toJSON()}));
 Object.assign(window,{wrFordReliefCapture:{key,entries:data}});
}

export async function mountBakedFordRelief(earth:T.Mesh[],creek:T.Mesh[],dependencies:unknown,signal:AbortSignal){
 const key=identity(earth,creek,dependencies);
 if(!key)return false;
 const r=await fetch(import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/wp04-upper-relief.v1.bin',{signal});
 if(!r.ok)return false;
 const bytes=await r.arrayBuffer();signal.throwIfAborted();
 const metaLen=new DataView(bytes).getUint32(0,true),base=4+metaLen;
 if(base%8||base>bytes.byteLength)return false;
 const h=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,metaLen))) as Header;
 if(h.key!==key||!h.entries.length)return false;
 const edits:{source:T.Mesh;old:T.BufferGeometry;next:T.BufferGeometry}[]=[];
 const make=(q:Packed)=>{
  if(!Object.hasOwn(types,q.type))throw Error('Invalid Ford bake array');
  const C=types[q.type],len=q.count*C.BYTES_PER_ELEMENT;
  if(!Number.isSafeInteger(q.offset)||q.offset<0||base+q.offset+len>bytes.byteLength)throw Error('Invalid Ford bake range');
  return new T.BufferAttribute(new C(bytes,base+q.offset,q.count),q.itemSize,q.normalized);
 };
 try{
  for(const e of h.entries){
   const eligible=earth.filter(m=>m.name===e.name);
   if(eligible.length!==1)throw Error('Ambiguous Ford bake target '+e.name);
   const source=eligible[0],old=source.geometry,g=new T.BufferGeometry();
   edits.push({source,old,next:g});
   g.name=e.geometry.name;
   // The offline output carries through the existing source metadata.
   g.userData={...old.userData};
   for(const [name,attr] of Object.entries(e.geometry.attrs))g.setAttribute(name,make(attr));
   if(e.geometry.index)g.setIndex(make(e.geometry.index));
   for(const group of e.geometry.groups)g.addGroup(group.start,group.count,group.materialIndex);
   g.computeBoundingBox();g.computeBoundingSphere();
  }
  signal.throwIfAborted();
  for(const e of edits)e.source.geometry=e.next;
  signal.addEventListener('abort',()=>{
   for(const e of edits){if(e.source.geometry===e.next)e.source.geometry=e.old;e.next.dispose();}
  },{once:true});
  if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-ford-relief-bake-'+edits.length);
  return true;
 }catch(error){edits.forEach(e=>e.next.dispose());signal.throwIfAborted();throw error;}
}
