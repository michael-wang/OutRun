import * as T from 'three';
import {halfForSide,integration,sample,stationAtZ} from './canyon-road';

/** The upper Cedar climb looks downstream at a seam between two unrelated
 * survey banks. Fold just this outer slope toward the existing valley floor
 * with one shared envelope, not a road-side screen. Original GLBs stay intact. */
export function dressCedarExitRidge(world:T.Object3D){
 if(!integration)return;
 const cedar=world.getObjectByName('Wild Ridge cedar');
 const crest=world.getObjectByName('Wild Ridge crest');
 const joints=world.getObjectByName('Wild Ridge joints');
 const targets=[cedar?.getObjectByName('Terrain'),crest?.getObjectByName('Terrain'),joints?.getObjectByName('cedar_to_crest_graded_bank_1')];
 world.updateWorldMatrix(true,true);
 const min=stationAtZ(6410),max=stationAtZ(7140),valid:Array<{x:number;z:number;r:number}>=[];
 for(let s=min;s<max;s+=2){
  const p=sample(s);
  valid.push({x:p.x,z:p.z,r:Math.max(halfForSide(p,1),halfForSide(p,-1))+p.shoulder+72});
 }
 const smooth=T.MathUtils.smoothstep;
 function yOffset(x:number,y:number,z:number){
  const cross=smooth(x,-1060,-825)*(1-smooth(x,-585,-500));
  const along=smooth(z,6420,6590)*(1-smooth(z,6855,7070));
  if(cross*along<.0001)return 0;
  const protectedRoad=valid.some(p=>Math.abs(x-p.x)<p.r&&Math.abs(z-p.z)<p.r&&Math.hypot(x-p.x,z-p.z)<p.r);
  if(protectedRoad)return 0;
  const shoulder=19*Math.exp(-((x+784+(.32*(z-6780)))**2)/4700);
  const foothill=248+29*smooth(z,6700,7030)+shoulder+13*Math.sin((x+695)*.014+z*.0031);
  return -Math.min(130,Math.max(0,y-foothill))*(cross*along)*.87;
 }
 const meshes=new Set<T.Mesh>();
 for(const target of targets)target?.traverse(o=>{if(o instanceof T.Mesh)meshes.add(o);});
 const v=new T.Vector3(),local=new T.Vector3(),normal=new T.Vector3(),worldNormal=new T.Vector3();
 let touched=0,peak=0,shaped=0;
 for(const o of meshes){
  const g=o.geometry,pos=g.attributes.position,changes:{i:number;dy:number}[]=[];
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   const dy=yOffset(v.x,v.y,v.z);if(dy<-.002){changes.push({i,dy});peak=Math.max(peak,-dy);}
  }
  if(!changes.length)continue;
  const next=g.clone(),p=next.attributes.position,n=next.attributes.normal;
  const inverse=o.matrixWorld.clone().invert(),toWorld=new T.Matrix3().getNormalMatrix(o.matrixWorld),toLocal=new T.Matrix3().getNormalMatrix(inverse);
  for(const {i,dy} of changes){
   v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   if(n){
    const dx=(yOffset(v.x+.5,v.y,v.z)-yOffset(v.x-.5,v.y,v.z));
    const dz=(yOffset(v.x,v.y,v.z+.5)-yOffset(v.x,v.y,v.z-.5));
    const scale=Math.max(.24,1+yOffset(v.x,v.y+.5,v.z)-yOffset(v.x,v.y-.5,v.z));
    worldNormal.set(n.getX(i),n.getY(i),n.getZ(i)).applyMatrix3(toWorld);
    const ny=worldNormal.y/scale;
    normal.set(worldNormal.x-dx*ny,ny,worldNormal.z-dz*ny).applyMatrix3(toLocal).normalize();
    n.setXYZ(i,normal.x,normal.y,normal.z);
   }
   local.set(v.x,v.y+dy,v.z).applyMatrix4(inverse);
   p.setXYZ(i,local.x,local.y,local.z);
  }
  p.needsUpdate=true;if(n)n.needsUpdate=true;next.computeBoundingBox();next.computeBoundingSphere();
  o.geometry=next;shaped++;touched+=changes.length;
  let shared=false;world.traverse(another=>{if(another instanceof T.Mesh&&another.geometry===g)shared=true;});if(!shared)g.dispose();
 }
 return {shaped,touched,peak};
}
