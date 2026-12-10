import * as T from 'three';
import {halfForSide,integration,sample,stationAtZ} from './canyon-road';

/** The joint loft's outer crest reaches >570 m, without a medium-distance
 * saddle. Reprofile the loft only. Native Ranch and Tea meshes are untouched. */
export function mountTeaDistalRidge(world:T.Object3D){
 if(!integration)return;
 const joint=world.getObjectByName('Wild Ridge joints');
 const m=joint?.getObjectByName('ranch_to_tea_graded_bank_1');
 if(!(m instanceof T.Mesh))return;
 world.updateWorldMatrix(true,true);
 const g=m.geometry, position=g.attributes.position,ix=g.index;
 if(position.count!==58*43||!ix)return;
 const verts=g.clone(),dst=verts.attributes.position,probe=new T.Vector3(),inv=m.matrixWorld.clone().invert();
 const road:(readonly[number,number,number])[]=[];
 for(let s=stationAtZ(2120);s<=stationAtZ(3200);s+=4){
  const p=sample(s);road.push([p.x,p.z,Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder]);
 }
 const smooth=T.MathUtils.smoothstep,fix=new Uint8Array(dst.count);
 let changed=0,minClear=Infinity,maxDrop=0;
 for(let i=0;i<dst.count;i++){
  probe.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);
  const {x,y,z}=probe,w=-x;
  const clear=Math.min(...road.map(([a,b,c])=>Math.hypot(x-a,z-b)-c));
  // Stay off both native carriers. Only a far outboard cross-section can
  // take the full lowering; the connection to real near land is immovable.
  const mask=smooth(w,678,936)*(1-smooth(w,2250,2730))*
   smooth(z,2240,2430)*(1-smooth(z,2880,3200))*smooth(clear,485,690);
  const cap=289+53*Math.exp(-(((w-1600)/420)**2))+22*Math.exp(-(((w-1040)/165)**2));
  const lift=Math.max(0,y-cap);
  const d=mask*lift*smooth(lift,0,31)*.94;
  if(d<.1){fix[i]=1;continue;}
  changed++;minClear=Math.min(minClear,clear);maxDrop=Math.max(maxDrop,d);
  probe.y-=d;probe.applyMatrix4(inv);dst.setXYZ(i,probe.x,probe.y,probe.z);
 }
 if(changed===0){verts.dispose();return;}
 dst.needsUpdate=true;verts.computeVertexNormals();const n=verts.attributes.normal,old=g.attributes.normal;
 if(old)for(let i=0;i<n.count;i++)if(fix[i])n.setXYZ(i,old.getX(i),old.getY(i),old.getZ(i));
 verts.computeBoundingBox();verts.computeBoundingSphere();
 m.geometry=verts;return {changed,minClear,maxDrop};
}