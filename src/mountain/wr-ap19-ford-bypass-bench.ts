import * as T from 'three';
import {halfForSide,highwayCenter,integration,sample,stationAtZ} from './canyon-road';

/** Lab only: restore a groundward profile on the original bypass shoulder.
 * The road deck and collision map are independent and never modified. */
export function seatFordBypassBench(ford:T.Object3D){
 const origin=integration?.ford;
 const mesh=ford.getObjectByName('Graded_upper_road_earthwork_-_return_bench');
 const soil=ford.getObjectByName('Valley_right_graded_banks_and_main_road_bed');
 if(!origin||!(mesh instanceof T.Mesh)||!soil)return;
 ford.updateWorldMatrix(true,true);
 const source=mesh.geometry,original=source.attributes.position;
 if(original.count!==722||source.index?.count!==2940)return;
 const geo=source.clone(),pos=geo.attributes.position,inv=mesh.matrixWorld.clone().invert();
 const v=new T.Vector3(),ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const race:number[][]=[];
 for(let s=stationAtZ(origin.z+1410);s<=stationAtZ(origin.z+1560);s+=.65){
  const q=sample(s);race.push([q.x,q.z,Math.max(halfForSide(q,-1),halfForSide(q,1))+q.shoulder]);
 }
 const S=T.MathUtils.smoothstep;const changed=new Set<number>();
 let maxDrop=0,minRace=Infinity,minHighway=Infinity;
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(original,i).applyMatrix4(mesh.matrixWorld);
  const {x,y,z}=v,along=z-origin.z,highway=highwayCenter(z),out=x-highway.x;
  if(along<1449||along>1528||out<=6.33||y>highway.y-.13)continue;
  const clear=Math.min(...race.map(([a,b,w])=>Math.hypot(x-a,z-b)-w));
  const w=S(along,1449,1463)*(1-S(along,1517,1528))*S(out,6.33,8.1)*S(clear,2.65,4.2);
  if(w<.01)continue;
  ray.ray.origin.set(x,410,z);
  const layer=ray.intersectObject(soil,true)[0];
  if(!layer||layer.point.y>=y-.12)continue;
  const relief=y-layer.point.y;
  const drop=Math.min(9.0,relief*.82)*w;
  if(drop<.04)continue;
  v.y-=drop;v.applyMatrix4(inv);pos.setXYZ(i,v.x,v.y,v.z);
  changed.add(i);maxDrop=Math.max(maxDrop,drop);minRace=Math.min(minRace,clear);minHighway=Math.min(minHighway,out);
 }
 if(!changed.size){geo.dispose();return;}
 // Keep the altered patches in the same facing hemisphere even on
 // the closely spaced shoulder rows at the downstream merge.
 const tri=new T.Triangle(),a=new T.Vector3(),b=new T.Vector3();
 const face=(attr:T.BufferAttribute|T.InterleavedBufferAttribute,i:number,dst:T.Vector3)=>{
  const ids=source.index!;
  tri.a.fromBufferAttribute(attr,ids.getX(i));
  tri.b.fromBufferAttribute(attr,ids.getX(i+1));
  tri.c.fromBufferAttribute(attr,ids.getX(i+2));
  return tri.getNormal(dst);
 };
 const ids=source.index!;
 for(let pass=0;pass<8;pass++){
  const tame=new Set<number>();
  for(let i=0;i<ids.count;i+=3){
   if(![ids.getX(i),ids.getX(i+1),ids.getX(i+2)].some(j=>changed.has(j)))continue;
   if(face(original,i,a).dot(face(pos,i,b))<.27)
    for(let k=0;k<3;k++)if(changed.has(ids.getX(i+k)))tame.add(ids.getX(i+k));
  }
  if(!tame.size)break;
  for(const j of tame)pos.setY(j,T.MathUtils.lerp(original.getY(j),pos.getY(j),.59));
 }
 maxDrop=0;for(const i of changed)maxDrop=Math.max(maxDrop,original.getY(i)-pos.getY(i));
 pos.needsUpdate=true;geo.computeVertexNormals();
 const normals=geo.attributes.normal,old=source.attributes.normal;
 const affected=new Set(changed),index=geo.index!;
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
  if(changed.has(a)||changed.has(b)||changed.has(c)){affected.add(a);affected.add(b);affected.add(c);}
 }
 if(old)for(let i=0;i<normals.count;i++)if(!affected.has(i))normals.setXYZ(i,old.getX(i),old.getY(i),old.getZ(i));
 geo.computeBoundingSphere();geo.computeBoundingBox();mesh.geometry=geo;
 return {vertices:changed.size,maxDrop,minRace,minHighway};
}
