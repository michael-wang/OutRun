import {fordReliefCapture,mountBakedFordRelief} from './wr-ford-relief-bake';
import {wildRidgeLocalQuery} from './wr-local-query';
// @ts-ignore Local producer module follows the existing WP04 .mjs convention.
import {isBank,mountThirdFord,mountThirdFordToe,triangleBox} from './wp04-upper-valley/thirdFord.mjs';
import * as T from 'three';
import {bypassAt,FINISH,halfForSide,point,sample} from './canyon-road';
import {loadGroundHeight} from './wr-load-ground-index';
// @ts-expect-error unchanged producer asset; this adapter supplies typed game data
import {buildValleyPatch} from './wp04-upper-valley/buildValleyPatch.mjs';
// @ts-expect-error unchanged producer asset
import {keepOutFromEdges} from './wp04-upper-valley/reliefField.mjs';
import layout from '../../content/stages/mountain/wp04-upper-valley.json';

type P=[number,number];
type Guard={id:string;polygonXZ:P[];marginM:number};
type Report={id:string;hullXZ:readonly (readonly[number,number])[]};
type Entry={source:T.Mesh;geometry:T.BufferGeometry;report:{moved:number;cutM:number;fillM:number;offSurface:number}};
const rectangle=(a:number,b:number,c:number,d:number):P[]=>[[a,b],[c,b],[c,d],[a,d]];
const maxZBin=14;
function waterGuards(meshes:T.Mesh[],lo:number,hi:number):Guard[]{
 const slices=new Map<number,{low:number;high:number}>();
 for(const m of meshes){
  const g=m.geometry,p=g.getAttribute('position'),ix=g.index;
  const vs=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  for(let i=0,n=ix?.count??p.count;i<n;i+=3){
   for(let j=0;j<3;j++)vs[j].fromBufferAttribute(p,ix?.getX(i+j)??i+j).applyMatrix4(m.matrixWorld);
   const zs=vs.map(v=>v.z),xs=vs.map(v=>v.x);
   const mn=Math.min(...zs),mx=Math.max(...zs);
   if(mx<lo||mn>hi)continue;
   for(let k=Math.floor(mn/maxZBin);k<=Math.floor(mx/maxZBin);k++){
    const z0=k*maxZBin,z1=z0+maxZBin;
    if(z1<lo||z0>hi)continue;
    const s=slices.get(k)??{low:Infinity,high:-Infinity};
    // Conservatively protect the full lateral extent of every intersecting face.
    s.low=Math.min(s.low,...xs);s.high=Math.max(s.high,...xs);slices.set(k,s);
   }
  }
 }
 return [...slices].flatMap(([k,s])=>s.high>s.low?[{id:'water_'+k,
  polygonXZ:rectangle(s.low,k*maxZBin,s.high,(k+1)*maxZBin),marginM:1.3}]:[]);
}
export async function mountUpperValleyRelief(earth:T.Mesh[],creek:T.Mesh[],props:{x:number;z:number;r:number}[],
 bankReports:Report[], bankFrame:(s:number,side:'left'|'right')=>{edgeXZ:number[];outwardXZ:number[]},signal:AbortSignal){
 signal.throwIfAborted();
 if(bankReports.length!==4 || earth.length!==14 || creek.length!==1)throw Error('Unexpected Ford mesh or anchor inventory');
 const before=performance.now();
 const dependencies={layout,props,bankReports};
 if(import.meta.env.PROD&&import.meta.env.VITE_WR_FORD_RELIEF_BAKE==='1'){
  try{if(await mountBakedFordRelief(earth,creek,dependencies,signal))return;}
  catch(error){signal.throwIfAborted();console.warn('WR Ford offline relief unavailable',error);}
 }

 const left:P[]=[],right:P[]=[],civilL:P[]=[],civilR:P[]=[];
 const a=sample(4890).z,b=sample(5460).z,lo=Math.min(a,b),hi=Math.max(a,b);
 const xz=(p:readonly [number,number,number]):P=>[p[0],p[2]];
 for(let s=4890;s<=5460;s+=5){
  const p=sample(s);left.push(xz(point(s,-halfForSide(p,-1)-p.shoulder)));
  right.push(xz(point(s,halfForSide(p,1)+p.shoulder)));
 }
 for(let z=lo;z<=hi+5;z+=5){
  const l=bypassAt(z,-7.9),r=bypassAt(z,7.9);
  civilL.push([l.x,l.z]);civilR.push([r.x,r.z]);
 }
 const water=waterGuards(creek,lo,hi);
 if(water.length<6)throw Error('Missing native creek water footprint');
 const markings:Guard[]=props.filter(p=>p.z>=lo-10&&p.z<=hi+10).map((p,i)=>({id:'marker_'+i,
  polygonXZ:rectangle(p.x-p.r,p.z-p.r,p.x+p.r,p.z+p.r),marginM:.65}));
 const keepOut:Guard[]=[...keepOutFromEdges('drive',left,right,2.4),
  ...keepOutFromEdges('public',civilL,civilR,1),...water,...markings];
 const ray=new T.Raycaster(new T.Vector3(0,520,0),new T.Vector3(0,-1,0));
 const groundY=(x:number,z:number)=>{
  ray.ray.origin.set(x,520,z);return loadGroundHeight(ray,earth);
 };
const query=wildRidgeLocalQuery();
const third=import.meta.env.DEV && query.get('wrWP04Upper')==='2' &&
  query.get('wrWP04Relief')==='1' && query.get('wrThirdFordGully')==='1';
const priorFaces:number[][]=[];
const onMovedFace=third ? (a:T.Vector3,b:T.Vector3,c:T.Vector3)=>{
  const box=triangleBox(a,b,c);
  if(box[0]<=-370 && box[2]>=-480 && box[1]<=4455 && box[3]>=4240)
    priorFaces.push(box);
} : undefined;

// Existing call, with the optional observer.
const patch:{entries:Entry[];byUnit:Record<string,{changed:number}>;dispose():void}
  =buildValleyPatch(T,earth,layout,{bankFrame,groundY,bankReports,keepOut,onMovedFace});
 const alter=patch.entries.filter(e=>e.report.moved>0);
 const originals=new Map(alter.map(e=>[e.source,e.source.geometry]));
 if(import.meta.env.PROD&&import.meta.env.VITE_WR_FORD_RELIEF_CAPTURE==='1')fordReliefCapture(earth,creek,dependencies,alter);
 try{
  signal.throwIfAborted();
  if(!alter.length)throw Error('No native slope was reshaped');
  for(const e of alter)e.source.geometry=e.geometry;
 }catch(err){patch.dispose();throw err;}
let undoThird:(()=>void)|undefined, undoToe:(()=>void)|undefined;
const fanV2 = import.meta.env.DEV && query.get('wrWP04Upper') === '2' &&
  query.get('wrWP04Relief') === '1' && query.get('wrThirdFordToe') === '2';
const toe = fanV2 || (import.meta.env.DEV && query.get('wrThirdFordToe') === '1');
if(third||toe){
  try{
    const extent=new T.Box3();
    for(const m of earth)if(isBank(m.name)){
      m.updateWorldMatrix(true,false);
      extent.expandByObject(m);
    }
    if(extent.isEmpty())throw Error('Missing native right-bank extent');

    const roadL:P[]=[],roadR:P[]=[],upperL:P[]=[],upperR:P[]=[];
    // Include bends whose shoulders enter the Ford at a different world Z
    // from their centerline. Always include the finish sample.
    for(let s=0;;s=Math.min(FINISH,s+4)){
      const p=sample(s);
      roadL.push(xz(point(s,-halfForSide(p,-1)-p.shoulder)));
      roadR.push(xz(point(s,halfForSide(p,1)+p.shoulder)));
      if(s===FINISH)break;
    }
    const z0=Math.floor(extent.min.z)-20,z1=Math.ceil(extent.max.z)+20;
    for(let z=z0;z<=z1+4;z+=4){
      const a=bypassAt(z,-7.9),b=bypassAt(z,7.9);
      upperL.push([a.x,a.z]);upperR.push([b.x,b.z]);
    }
    const water=waterGuards(creek,z0,z1);
    if(!water.length)throw Error('Missing third-ford water footprint');
    const guards=[
      ...keepOutFromEdges('third-drive',roadL,roadR,2.4),
      ...keepOutFromEdges('third-civil',upperL,upperR,1),
      ...water,
      ...props.map((p,i)=>({id:'third-marker-'+i,marginM:.65,
        polygonXZ:rectangle(p.x-p.r,p.z-p.r,p.x+p.r,p.z+p.r)})),
      ...bankReports.map(r=>({id:r.id,marginM:1,polygonXZ:r.hullXZ}))
    ].filter(g=>g.polygonXZ.some((p:readonly number[])=>p[1]>=z0 && p[1]<=z1) ||
      (g.polygonXZ.some((p:readonly number[])=>p[1]<z0) &&
       g.polygonXZ.some((p:readonly number[])=>p[1]>z1)));
    if(third)undoThird=mountThirdFord(T,earth,guards,priorFaces,signal);
   if(toe)undoToe=mountThirdFordToe(T,earth,guards,signal,fanV2);
  }catch(error){
if (fanV2) {
      undoToe?.();
      undoThird?.();
      for (const e of alter)
        if (e.source.geometry === e.geometry) e.source.geometry = originals.get(e.source)!;
      patch.dispose();
      throw error;
    }
    signal.throwIfAborted();
    console.warn('WR third Ford skipped',error);
  }
}
 signal.addEventListener('abort',()=>{
  undoToe?.();
  undoThird?.();
  for(const e of alter)if(e.source.geometry===e.geometry)e.source.geometry=originals.get(e.source)!;
  patch.dispose();
 },{once:true});
 console.info('WR upper relief '+JSON.stringify({byUnit:patch.byUnit,protectedWater:water.length,
  protectedMarkers:markings.length,anchors:bankReports.map(r=>r.id),elapsedMs:Math.round(performance.now()-before),
  meshes:alter.map(e=>({name:e.source.name,...e.report,triangles:(e.geometry.index?.count??e.geometry.getAttribute('position').count)/3}))}));
}
