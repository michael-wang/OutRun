import * as T from 'three';
import {artGroundKey} from './wr-r9-art-ground';

type Circles={x:number;z:number;r:number}[];
export type UpperFordMounted={group:T.Group;reports:Record<string,unknown>[];dispose():void};
type Batch={name:string;material:Record<string,unknown>;positions:string;normals:string;colors:string;
 count:number;min:number[];max:number[];center:number[];r:number;castShadow:boolean;receiveShadow:boolean;renderOrder:number};
type Site={root:string;site:string;origin:number[];batches:Batch[];report:Record<string,unknown>};
type Wire={schema:number;keys:string[];layout:unknown;clearance:string;modules:Site[];skipped:string[]};
const finite=(a:unknown,n:number):a is number[]=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
const ids=['ApproachToe','LeftScourPocket','RightWetBench','PreFordBar'];
function fingerprint(value:unknown){
 let h=2166136261;const s=JSON.stringify(value);
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 return (h>>>0).toString(16);
}
function raw(input:string,bytes:number){
 if(typeof input!=='string'||input.length!==4*Math.ceil(bytes/3))throw Error('Upper Ford attribute length');
 const fast=(Uint8Array as typeof Uint8Array & {fromBase64?:(input:string)=>Uint8Array}).fromBase64;
 const out=fast?fast.call(Uint8Array,input):(()=>{
  const decoded=atob(input),a=new Uint8Array(decoded.length);
  for(let i=0;i<decoded.length;i++)a[i]=decoded.charCodeAt(i);
  return a;
 })();
 if(out.byteLength!==bytes||out.byteOffset!==0)throw Error('Upper Ford decoded width mismatch');
 return out;
}
export async function loadBakedUpperFord(sets:[T.Mesh[],T.Mesh[]],road:Circles,props:Circles,layout:unknown,signal:AbortSignal){
 const keys=sets.map(set=>artGroundKey(set,false));
 if(keys.some(k=>!k))throw Error('Upper Ford source has no geometry signature');
 const stamp=(n:string)=>{if(import.meta.env.VITE_WR_UPPER_FORD_PHASE_TIMING==='1')performance.mark('wr-upper-ford-detail-prebuilt-'+n);};
 const response=await fetch(import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/upper-ford-mesh-v1-'+keys.join('_')+'.packet.gz',{signal});
 if(!response.ok)throw Error('Upper Ford prebuilt asset unavailable: '+response.status);
 const bytes=new Uint8Array(await response.arrayBuffer());stamp('bytes');
 const gzip=bytes[0]===31&&bytes[1]===139;
 if(bytes.length>(gzip?900000:2000000)||bytes.length<32)throw Error('Upper Ford prebuilt packet size');
 const decoded=gzip
  ? new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))) : new Response(bytes);
 const p=await decoded.json() as Wire;stamp('decoded');
 signal.throwIfAborted();
 if(p.schema!==1||JSON.stringify(p.keys)!==JSON.stringify(keys)||JSON.stringify(p.layout)!==JSON.stringify(layout)||
    p.clearance!==fingerprint({road,props})||p.skipped?.length!==0||p.modules?.length!==ids.length||
    p.modules.some((m,i)=>m?.site!==ids[i]||m.root!=='WP04_UpperFordBanks'||m.report?.id!==m.site))
  throw Error('Upper Ford prebuilt source mismatch');
 const mounted:UpperFordMounted[]=[],result:Record<string,unknown>[]=[];
 const materialLoader=new T.MaterialLoader();
 try{
  for(const m of p.modules){
   if(!finite(m.origin,3)||m.batches?.length!==3||!Array.isArray(m.report.hullXZ))throw Error('Upper Ford prebuilt site invalid');
   const group=new T.Group(),site=new T.Group();
   group.name=m.root;site.name=m.site;site.position.fromArray(m.origin);group.add(site);
   const geo:T.BufferGeometry[]=[], mats:T.Material[]=[];
   mounted.push({group,reports:[m.report],dispose(){
    group.removeFromParent();
    for(const g of geo)g.dispose();
    for(const mat of mats)mat.dispose();
   }});
   for(const b of m.batches){
    if(typeof b.name!=='string'||!b.name.startsWith(m.site+'_')||b.material?.type!=='MeshStandardMaterial'||b.material.map||
       !Number.isInteger(b.count)||b.count<3||b.count>36000||b.count%3||!finite(b.min,3)||!finite(b.max,3)||
       !finite(b.center,3)||!Number.isFinite(b.r)||b.r<=0||!Number.isFinite(b.renderOrder))throw Error('Upper Ford prebuilt batch invalid');
    const g=new T.BufferGeometry();geo.push(g);
    const position=new Float32Array(raw(b.positions,b.count*12).buffer);
    const normal=new Float32Array(raw(b.normals,b.count*12).buffer);
    g.setAttribute('position',new T.BufferAttribute(position,3));
    g.setAttribute('normal',new T.BufferAttribute(normal,3));
    g.setAttribute('color',new T.BufferAttribute(raw(b.colors,b.count*3),3,true));
    g.boundingBox=new T.Box3(new T.Vector3().fromArray(b.min),new T.Vector3().fromArray(b.max));
    g.boundingSphere=new T.Sphere(new T.Vector3().fromArray(b.center),b.r);
    const mat=materialLoader.parse(b.material);mats.push(mat);
    const o=new T.Mesh(g,mat);
    o.name=b.name;o.castShadow=b.castShadow;o.receiveShadow=b.receiveShadow;o.renderOrder=b.renderOrder;site.add(o);
   }
   result.push(m.report);
  }
  signal.throwIfAborted();stamp('assembled');return {mounted,result};
 }catch(e){for(const kit of mounted)kit.dispose();throw e;}
}
