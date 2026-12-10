import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import baked from '../../content/stages/mountain/wr-r9-art-ground.json';
import r11 from '../../content/stages/mountain/wr-r11-art-ground.json';

// Two immutable presentation surveys at mount time. Gameplay ground queries
// and other rays keep their existing owners.
export function artGroundKey(roots:T.Object3D[],recursive:boolean){
 let h=2166136261;
 const d=new Float64Array(1),bits=new Uint32Array(d.buffer);
 const word=(v:number)=>{h=Math.imul(h^v,16777619);};
 const num=(v:number)=>{d[0]=v;word(bits[0]);word(bits[1]);};
 const objects:T.Object3D[]=[];
 for(const root of roots){if(recursive)root.traverse(o=>objects.push(o));else objects.push(root);}
 word(objects.length);
 for(const obj of objects){
  const m=obj as T.Mesh;
  if(!m.isMesh){if(m.raycast!==T.Object3D.prototype.raycast)return null;continue;}
  const g=m.geometry,p=g.attributes.position,ix=g.index;
  if(!p||m.raycast!==T.Mesh.prototype.raycast||m instanceof T.SkinnedMesh||m instanceof T.InstancedMesh||g.morphAttributes.position?.length)return null;
  word(m.layers.mask);m.matrixWorld.elements.forEach(num);
  const mats=Array.isArray(m.material)?m.material:[m.material];
  word(Array.isArray(m.material)?1:0);word(mats.length);
  for(const mat of mats)word(mat.side);
  num(g.drawRange.start);num(g.drawRange.count);word(g.groups.length);
  for(const group of g.groups){num(group.start);num(group.count);num(group.materialIndex??0);}
  word(p.count);for(let i=0;i<p.count;i++){num(p.getX(i));num(p.getY(i));num(p.getZ(i));}
  word(ix?1:0);if(ix){word(ix.count);for(let i=0;i<ix.count;i++)word(ix.getX(i));}
 }
 return T.REVISION+'-'+(h>>>0).toString(16);
}

type Sheet={key:string;rows:number[][]};
export function artGroundProbe(id:'ford'|'yard',roots:T.Object3D[],recursive:boolean){
 const cast=(ray:T.Raycaster)=>ray.intersectObjects(roots,recursive)[0]?.point;
 if(typeof location==='undefined')return cast;
 const query=wildRidgeLocalQuery();
 if(query.get('wrLoadGround')!=='1'||query.get('wrBakeArtGround')==='0')return cast;
 const fast=query.get('wrR11Land')==='1'&&query.get('wrR11Fast')!=='0';
 const sheet:Sheet=(fast?r11:baked)[id];
 const diag=query.get('startupdiag')==='1' ? (window as unknown as {__wrPerfHits?:Record<string,number>}) : undefined;
 const report=diag ? ((diag.__wrPerfHits??={})[id]=0,diag.__wrPerfHits) : undefined;
 if(!sheet||sheet.key!==artGroundKey(roots,recursive))return cast;
 let i=0;
 return (ray:T.Raycaster)=>{
  const r=sheet.rows[i],o=ray.ray.origin,d=ray.ray.direction;
  if(!r||(r.length!==3&&(r.length!==6||!Number.isFinite(r[3])||!Number.isFinite(r[4])||!Number.isFinite(r[5])))||
     r[0]!==o.x||r[1]!==o.y||r[2]!==o.z||d.x!==0||d.y!==-1||d.z!==0||
     ray.layers.mask!==1||ray.near!==0||ray.far!==Infinity){
   i=sheet.rows.length;return cast(ray);
  }
  i++; if(report)report[id]++;
  return r.length===3?undefined:new T.Vector3(r[3],r[4],r[5]);
 };
}
