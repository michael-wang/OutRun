import * as T from 'three';
import { FINISH, halfForSide, sample } from './canyon-road';

// World-space endpoints on measured Cedar terrain fans visible from Tea.
// Shared positions use the same displacement, including material seams.
const ends:ReadonlyArray<readonly [number,number,number,number]>=[
 [-1098.66,239.52,4969,28],[-1200,262,5279,15],
 [-1328.01,206.94,5277,22],[-1331.81,207.39,5281,22],
 [-1366.86,206.65,5325,22],[-1391.14,215.95,5365,22],
 [-1353.29,262.01,5461,23],[-1350.48,264.69,5465,23],
 [-825.41,359.2,5157,26],[-817.02,359,5173,25],
 [-837.05,362.12,5141,27],[-834,360.63,5145,27],
 [-888.91,347.46,5057,25],[-1026.01,322.56,5149,25],
];
export function settleDistalCedarEdge(cedar:T.Object3D){
 const land=cedar.getObjectByName('Terrain');
 if(!land)return;
 cedar.updateWorldMatrix(true,true);
 const route:Array<readonly[number,number,number]>=[];
 for(let s=0;s<=FINISH;s+=8){const b=sample(s);route.push([b.x,b.z,Math.max(halfForSide(b,1),halfForSide(b,-1))+b.shoulder]);}
 const p=new T.Vector3(),smooth=T.MathUtils.smoothstep, edits:Array<[T.Mesh,T.BufferGeometry]>=[];let min=Infinity,touched=0;
 land.traverse(o=>{
  if(!(o instanceof T.Mesh)||!/^Terrain001_[235]$/.test(o.name))return;
  const src=o.geometry, next=src.clone(),pos=next.attributes.position, inv=o.matrixWorld.clone().invert(), indices:number[]=[];
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   let depth=0;
   for(const [x,y,z,d] of ends)depth=Math.max(depth,d*(1-smooth(Math.hypot(p.x-x,p.y-y,p.z-z),.04,11)));
   if(depth<.02)continue;
   const clearance=Math.min(...route.map(([x,z,w])=>Math.hypot(p.x-x,p.z-z)-w));
   if(clearance<350)continue;
   min=Math.min(min,clearance);
   p.y-=depth;p.applyMatrix4(inv);pos.setXYZ(i,p.x,p.y,p.z);indices.push(i);
  }
  if(!indices.length){next.dispose();return;}
  pos.needsUpdate=true;next.computeVertexNormals();
  const normal=next.attributes.normal,prev=src.attributes.normal,moved=new Set(indices);
  if(normal&&prev){for(let i=0;i<normal.count;i++)if(!moved.has(i))normal.setXYZ(i,prev.getX(i),prev.getY(i),prev.getZ(i));normal.needsUpdate=true;}
  next.computeBoundingBox();next.computeBoundingSphere();edits.push([o,next]);touched+=indices.length;
 });
 for(const [o,g] of edits)o.geometry=g;
 return {min,touched,meshes:edits.map(([o])=>o.name)};
}