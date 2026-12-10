import * as T from 'three';
import { FINISH, halfForSide, integration, sample } from './canyon-road';

/** Pull the distant ends of two graded banks below the valley skyline.
 * Their roadward support and all native regional terrain stay unchanged. */
export function dressDistantTeaWings(world:T.Object3D){
 if(!integration)return;
 const joint=world.getObjectByName('Wild Ridge joints');
 const road:{x:number;z:number;r:number}[]=[];
 for(let s=4400;s<=FINISH;s+=12){
  const p=sample(s);
  road.push({x:p.x,z:p.z,r:Math.max(halfForSide(p,1),halfForSide(p,-1))+p.shoulder});
 }
 const smooth=T.MathUtils.smoothstep;
 const p=new T.Vector3(), results=[];
 for(const [name,z0,z1,depth] of [
  ['ford_to_cedar_graded_bank_-1',4780,5210,185],
  ['cedar_to_crest_graded_bank_-1',5550,6040,165],
 ] as const){
  const o=joint?.getObjectByName(name);if(!(o instanceof T.Mesh))continue;
  o.updateWorldMatrix(true,false);
  const g=o.geometry,p0=g.attributes.position,n=g.attributes.normal,clone=g.clone(),dst=clone.attributes.position;
  const inv=o.matrixWorld.clone().invert();
  let changed=0,min=Infinity,max=0;
  const fixed=new Uint8Array(dst.count);
  for(let i=0;i<dst.count;i++){
   p.fromBufferAttribute(p0,i).applyMatrix4(o.matrixWorld);
   let dist=Infinity;
   for(const r of road)dist=Math.min(dist,Math.hypot(p.x-r.x,p.z-r.z)-r.r);
   const envelope=smooth(p.x,1160,1460)*smooth(p.z,z0-260,z0+100)*(1-smooth(p.z,z1-90,z1+300))*smooth(dist,305,515);
   const d=envelope*depth;
   if(d<.01){fixed[i]=1;continue;}
   changed++;min=Math.min(min,dist);max=Math.max(max,d);
   p.y-=d;p.applyMatrix4(inv);dst.setXYZ(i,p.x,p.y,p.z);
  }
  if(!changed){clone.dispose();continue;}
  dst.needsUpdate=true;clone.computeVertexNormals();
  const out=clone.attributes.normal;
  if(n)for(let i=0;i<out.count;i++)if(fixed[i])out.setXYZ(i,n.getX(i),n.getY(i),n.getZ(i));
  clone.computeBoundingBox();clone.computeBoundingSphere();o.geometry=clone;
  results.push({name,changed,min,max});
 }
 return results;
}