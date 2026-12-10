import * as T from 'three';
import {halfForSide,highwayCenter,integration,sample,stationAtZ} from './canyon-road';

/** Replace the outer profile of the original return embankment rather than
 * overlapping it with a second slope. Preserve the two drive layers. */
export function contourFordBench(visual:T.Object3D){
 const origin=integration?.ford;
 const shelf=visual.getObjectByName('Graded_upper_road_earthwork_-_return_bench');
 const ground=visual.getObjectByName('Valley_right_graded_banks_and_main_road_bed');
 if(!origin||!(shelf instanceof T.Mesh)||!ground)return;
 visual.updateWorldMatrix(true,true);
 const base=shelf.geometry,src=base.attributes.position;
 if(src.count!==722||base.index?.count!==2940)return;
 const next=base.clone(),p=next.attributes.position;
 const bankRay=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const road:(readonly[number,number,number])[]=[];
 for(let s=stationAtZ(origin.z+1395);s<=stationAtZ(origin.z+1600);s+=.75){
  const r=sample(s);road.push([r.x,r.z,Math.max(halfForSide(r,1),halfForSide(r,-1))+r.shoulder]);
 }
 const v=new T.Vector3(),inv=shelf.matrixWorld.clone().invert(),newNormal=new T.Vector3();
 const smooth=T.MathUtils.smoothstep,fixed=[];
 let touched=0,maxDrop=0,minRace=Infinity,minHighway=Infinity,above=0;
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(src,i).applyMatrix4(shelf.matrixWorld);
  const {x,y,z}=v,localX=x-origin.x,along=z-origin.z;
  if(along<1454||along>1533||localX<4||localX>25){fixed.push(i);continue;}
  const clear=Math.min(...road.map(([a,b,c])=>Math.hypot(x-a,z-b)-c));
  let upper=Infinity;
  for(let d=-6;d<=6;d++){const h=highwayCenter(z+d);upper=Math.min(upper,Math.hypot(h.x-x,d));}
  const window=smooth(along,1454,1471)*(1-smooth(along,1512,1533));
  // At a surveyed shoulder keep 8.2 m horizontal civil support. Regrade
  // only the lower and farther projection; no pavement/retained bearing.
  const fade=window*smooth(upper,8.2,11.2)*smooth(clear,2.45,4.7)*(1-smooth(localX,18,25));
  if(fade<.004){fixed.push(i);continue;}
  bankRay.ray.origin.set(x,420,z);
  const hit=bankRay.intersectObject(ground,true)[0];if(!hit){fixed.push(i);continue;}
  const low=hit.point.y+.055;
  const rel=y-low,ceiling=low+Math.max(0,rel)*.20;
  const drop=Math.min(Math.max(0,y-ceiling),15.7)*fade;
  if(drop<.05){fixed.push(i);continue;}
  v.y-=drop;
  above=Math.max(above,v.y-low);
  v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z);
  maxDrop=Math.max(maxDrop,drop);minRace=Math.min(minRace,clear);minHighway=Math.min(minHighway,upper);touched++;
 }
 if(!touched){next.dispose();return;}
 p.needsUpdate=true;next.computeVertexNormals();
 const n=next.attributes.normal,old=base.attributes.normal;
 if(old)for(const i of fixed){newNormal.fromBufferAttribute(old,i);n.setXYZ(i,newNormal.x,newNormal.y,newNormal.z);}
 next.computeBoundingBox();next.computeBoundingSphere();
 shelf.geometry=next;
 return {touched,maxDrop,minRace,minHighway,above};
}