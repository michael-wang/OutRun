import * as T from 'three';
import {integration} from './canyon-road';

/** Regrade only surplus outer apron of the old survey connector. The Ranch
 * render mesh, route and AP01 protected anchors are not edited. */
export function warmTeaUpperVista(world:T.Object3D){
 const joint=integration?.joints[0],groups=world.getObjectByName('Wild Ridge joints');
 const mesh=groups?.getObjectByName('ranch_to_tea_graded_bank_1');
 if(!joint||!(mesh instanceof T.Mesh))return;
 world.updateWorldMatrix(true,true);
 const source=mesh.geometry,next=source.clone(),a=next.attributes.position,n=next.attributes.normal;
 const v=new T.Vector3(),temp=new T.Vector3(),inv=mesh.matrixWorld.clone().invert();
 const h=joint.first.heading,c=Math.cos(h),s=Math.sin(h),x0=joint.first.x,z0=joint.start;
 const normalWorld=new T.Matrix3().getNormalMatrix(mesh.matrixWorld),normalLocal=new T.Matrix3().getNormalMatrix(inv);
 const fun=T.MathUtils.smoothstep;
 function relief(x:number,y:number,z:number){
  const dx=x-x0,dz=z-z0,run=-dx*s+dz*c,width=-dx*c-dz*s;
  const beyond=fun(width,450,795)*(1-fun(width,2280,2530));
  const fade=fun(run,5,65)*(1-fun(run,385,530))*fun(-x,725,1030);
  if(beyond*fade<.0001)return 0;
  const b=138+38*fun(width,710,1550)+15*Math.sin(x*.009+z*.005)+12*Math.cos(width*.014);
  const drop=Math.min(102,Math.max(0,y-b))*.94;
  return -drop*beyond*fade;
 }
 let changed=0,max=0,nearest=Infinity;
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
  const delta=relief(v.x,v.y,v.z);
  if(delta>-.001)continue;
  const vx=relief(v.x+.5,v.y,v.z)-relief(v.x-.5,v.y,v.z),vz=relief(v.x,v.y,v.z+.5)-relief(v.x,v.y,v.z-.5);
  const dy=Math.max(.16,1+relief(v.x,v.y+.5,v.z)-relief(v.x,v.y-.5,v.z));
  if(n){
   temp.set(n.getX(i),n.getY(i),n.getZ(i)).applyMatrix3(normalWorld);
   const ny=temp.y/dy;
   temp.set(temp.x-vx*ny,ny,temp.z-vz*ny).applyMatrix3(normalLocal).normalize();
   n.setXYZ(i,temp.x,temp.y,temp.z);
  }
  max=Math.max(max,-delta);nearest=Math.min(nearest,-(v.x-x0)*c-(v.z-z0)*s);
  v.y+=delta;v.applyMatrix4(inv);a.setY(i,v.y);changed++;
 }
 if(!changed){next.dispose();return;}
 a.needsUpdate=true;if(n)n.needsUpdate=true;next.computeBoundingBox();next.computeBoundingSphere();
 mesh.geometry=next;
 let shared=false;world.traverse(o=>{if(o instanceof T.Mesh&&o.geometry===source)shared=true;});if(!shared)source.dispose();
 return {changed,max,nearest};
}
