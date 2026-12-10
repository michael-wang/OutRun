type WorkSlice=()=>Promise<void>|undefined;
import * as T from 'three';
import {halfForSide,integration,sample,stationAtZ} from './canyon-road';

/** Fold the two exposed survey capes of the Ford basin, not the whole horizon.
 * Keep the central channel and the co-planar edges in the same deformation. */
export async function roundTeaGorgeMouth(world:T.Object3D,slice?:WorkSlice){
 if(!integration)return;
 const f=world.getObjectByName('Wild Ridge ford'),j=world.getObjectByName('Wild Ridge joints');
 if(!f||!j)return;
 const targets=[f.getObjectByName('Valley_left_graded_banks_and_main_road_bed'),
  f.getObjectByName('Valley_right_graded_banks_and_main_road_bed'),
  j.getObjectByName('tea_to_ford_graded_bank_1'),j.getObjectByName('tea_to_ford_graded_bank_-1')];
 const mats=new Set<T.Mesh>();for(const o of targets)o?.traverse(x=>{if(x instanceof T.Mesh)mats.add(x);});
 const route:Array<readonly[number,number,number]>=[];
 for(let s=stationAtZ(3050);s<=stationAtZ(3700);s+=3){
  const a=sample(s);route.push([a.x,a.z,Math.max(halfForSide(a,-1),halfForSide(a,1))+a.shoulder]);
 }
 const smooth=T.MathUtils.smoothstep;
 const footprint=(x:number,z:number)=>Math.min(...route.map(([a,b,c])=>Math.hypot(x-a,z-b)-c));
 const scope=(x:number,z:number,y:number)=>{
  const edge=smooth(z,3090,3214)*(1-smooth(z,3370,3575));
  const east=smooth(x,-171,-54)*(1-smooth(x,58,148));
  const west=smooth(x,-895,-760)*(1-smooth(x,-656,-560));
  const q=Math.max(east,west)*edge;
  if(q<.0002||footprint(x,z)<130)return [0,0] as const;
  const tip=(east>west?347:339),basis=150+tip*.072*smooth(z,3215,3490)+10*Math.cos((x+270)*.012);
  // Equal retreat on each vertical column; no Z warp varying with vertex height.
  const dy=Math.min(52,Math.max(0,y-basis))*q*.78;
  const retreat=q*(east>west?44:52);
  return [-dy,retreat] as const;
 };
 world.updateWorldMatrix(true,true);
 const folds:Readonly<Record<string,number>>={"-612.0850,143.0443,3222.0000":0.9486571,"-104.3850,141.8118,3222.0000":0.9344517,"-7.8850,174.5296,3222.0000":0.9979725};
 const vec=new T.Vector3();let moved=0,min=Infinity,maxY=0,maxZ=0;const results:Array<[string,number]>=[];
 for(const o of mats){
  const base=o.geometry,p0=base.attributes.position;const inv=o.matrixWorld.clone().invert();
  const edits:Array<[number,T.Vector3]>=[];
  for(let i=0;i<p0.count;i++){if(i%128===0){const turn=slice?.();if(turn)await turn;}
   vec.fromBufferAttribute(p0,i).applyMatrix4(o.matrixWorld);
   const [dy,retreat]=scope(vec.x,vec.z,vec.y);
   const key=retreat?vec.toArray().map(v=>v.toFixed(4)).join(','):'';
   const dz=retreat*(folds[key]??1);
   if(Math.abs(dy)+Math.abs(dz)<.015)continue;
   min=Math.min(min,footprint(vec.x,vec.z),footprint(vec.x,vec.z+dz));maxY=Math.max(maxY,-dy);maxZ=Math.max(maxZ,dz);
   vec.y+=dy;vec.z+=dz;edits.push([i,vec.clone().applyMatrix4(inv)]);
  }
  if(!edits.length)continue;
  const next=base.clone(),p=next.attributes.position;
  for(const [i,v] of edits)p.setXYZ(i,v.x,v.y,v.z);
  p.needsUpdate=true;next.computeVertexNormals();
  const normals=next.attributes.normal,old=base.attributes.normal;
  if(old&&normals){
   const change=new Set(edits.map(([i])=>i));
   for(let i=0;i<normals.count;i++){if(i%1024===0){const turn=slice?.();if(turn)await turn;}if(!change.has(i))normals.setXYZ(i,old.getX(i),old.getY(i),old.getZ(i));}
   normals.needsUpdate=true;
  }
  next.computeBoundingBox();next.computeBoundingSphere();o.geometry=next;
  let shared=false;world.traverse(v=>{if(v instanceof T.Mesh&&v.geometry===base)shared=true;});if(!shared)base.dispose();
  moved+=edits.length;results.push([o.name,edits.length]);
 }
 return {moved,min,maxY,maxZ,results};
}
