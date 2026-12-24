import * as T from 'three';
import type {Land} from './land';

type Grid=Pick<Land,'height'|'nx'|'nz'|'x0'|'z0'|'step'>;

// A screen ray to any point in the box crosses a grid line between the
// projections of its corners. The terrain on that line is piecewise linear.
// Only reject if EVERY vertex spanning the interval clears the highest ray.
// Sampling fewer lines may miss an occluder but cannot hide a visible tree.
export function behindRidge(grid:Grid,eye:T.Vector3,box:T.Box3){
 const {min:a,max:b}=box;
 const dx=Math.max(a.x-eye.x,eye.x-b.x),dz=Math.max(a.z-eye.z,eye.z-b.z);
 const alongX=dx>dz,near=alongX?dx:dz;
 if(near<100)return false;
 const {height,nx,nz,x0,z0,step}=grid;
 const start=((alongX?eye.x:eye.z)-(alongX?x0:z0))/step;
 const direction=(alongX?eye.x<a.x:eye.z<a.z)?1:-1;
 const across=alongX?eye.z:eye.x;
 const center=(across-(alongX?z0:x0))/step;
 const low=((alongX?a.z:a.x)-across)/step,high=((alongX?b.z:b.x)-across)/step;
 const far=near+(alongX?b.x-a.x:b.z-a.z);
 const rise=b.y-eye.y;
 for(let d=40;d<near-6;d+=Math.max(20,d*.38)){
  const i=Math.round(start+direction*d/step);
  if(i<0||i>=(alongX?nx:nz))continue;
  const distance=(i-start)*step*direction;
  const u=distance/near,v=distance/far;
  const lo=Math.floor(center+low*(low<0?u:v)),hi=Math.ceil(center+high*(high>0?u:v));
  if(lo<0||hi>=(alongX?nz:nx))continue;
  const top=eye.y+rise*(rise>0?u:v)+1;
  let j=lo;
  while(j<=hi&&height[alongX?j*nx+i:i*nx+j]>top)j++;
  if(j>hi)return true;
 }
 return false;
}

// Only static, opaque world geometry. Keep casters in the light's view even
// when the player's view is blocked. Road, water and traffic updates are independent.
export function hillsideView(land:Land,roots:T.Object3D[]){
 const rows:{mesh:T.Mesh;box:T.Box3}[]=[];
 for(const root of roots)root.traverse(mesh=>{
  if(!(mesh instanceof T.Mesh)||mesh.castShadow||mesh.material.transparent)return;
  const box=new T.Box3().setFromObject(mesh);
  rows.push({mesh,box});
 });
 const hidden:T.Mesh[]=[],view=new T.Frustum(),matrix=new T.Matrix4();
 return {
  restore(){for(const mesh of hidden)mesh.visible=true;hidden.length=0;},
  update(camera:T.Camera){
   const eye=camera.position;
   camera.updateMatrixWorld();
   view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   const above=eye.y>land.at(eye.x,eye.z)+1;
   for(const {mesh,box} of rows){
    if(!mesh.visible)continue;
    if(!view.intersectsBox(box)||above&&behindRidge(land,eye,box)){
     mesh.visible=false;hidden.push(mesh);
    }
   }
  }
 };
}
