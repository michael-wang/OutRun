import * as T from 'three';
import {halfForSide,integration,sample,stationAtZ} from './canyon-road';

/** Treat the oversized distal loft as two broad contours. Keep the Ranch
 * carrier, the AP01 attachments, and every point close to playable roads. */
export function softenDistalRanchTeaSlope(world:T.Object3D){
 const joint=integration?.joints[0],group=world.getObjectByName('Wild Ridge joints');
 const mesh=group?.getObjectByName('ranch_to_tea_graded_bank_1');
 if(!joint||!(mesh instanceof T.Mesh))return;
 world.updateWorldMatrix(true,true);
 const base=mesh.geometry, p0=base.attributes.position;
 // Source grid audit: ownership of initial two rows stays with Ranch.
 if(p0.count!==58*43||!base.index)return;
 const road:(readonly[number,number,number])[]=[];
 for(let s=stationAtZ(2040);s<=stationAtZ(3300);s+=6){
  const p=sample(s);road.push([p.x,p.z,Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder]);
 }
 const v=new T.Vector3(),inverse=mesh.matrixWorld.clone().invert(),fun=T.MathUtils.smoothstep;
 const shape=(x:number,y:number,z:number)=>{
  const w=-x;
  const cover=fun(w,810,1130)*(1-fun(w,2300,2850))*fun(z,2340,2505)*(1-fun(z,2850,3125));
  // Pull the huge cap into two low rolling shoulders on the existing apron.
  // Smooth analytic profile; no added noise or changes in lateral topology.
  const shoulder=141+31*Math.exp(-(((w-1470)/340)**2))+18*Math.exp(-(((w-2160)/240)**2));
  const relief=Math.max(0,y-shoulder);
  return -118*Math.tanh(relief/118)*cover;
 };
 const result=base.clone(),p=result.attributes.position;
 const fixed=new Uint8Array(p.count);
 let changed=0,maxDrop=0,minClear=Infinity;
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
  if(i<86){fixed[i]=1;continue;}
  const clear=Math.min(...road.map(([a,b,c])=>Math.hypot(v.x-a,v.z-b)-c));
  const d=clear<400?0:shape(v.x,v.y,v.z)*fun(clear,400,550);
  if(d>-.03){fixed[i]=1;continue;}
  changed++;maxDrop=Math.max(maxDrop,-d);minClear=Math.min(minClear,clear);
  v.y+=d;v.applyMatrix4(inverse);p.setXYZ(i,v.x,v.y,v.z);
 }
 if(!changed){result.dispose();return;}
 p.needsUpdate=true;result.computeVertexNormals();
 const normals=result.attributes.normal,old=base.attributes.normal;
 if(old)for(let i=0;i<fixed.length;i++)if(fixed[i])normals.setXYZ(i,old.getX(i),old.getY(i),old.getZ(i));
 result.computeBoundingBox();result.computeBoundingSphere();mesh.geometry=result;
 return {changed,maxDrop,minClear};
}