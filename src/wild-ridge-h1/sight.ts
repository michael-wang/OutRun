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

// Three updates even hidden subtrees. Keep parked vehicles in the scene
// for disposal, then update the whole rig again on its first visible frame.
export function skipHiddenRig(root:T.Group){
 const update=root.updateMatrixWorld;
 root.updateMatrixWorld=function(force){if(this.visible)update.call(this,force);};
}

// A distinct geometry identity lets Three keep one vertex array binding
// per static batch. The vertex and index buffers still belong to all
// batches together and are released together on exit.
function bindBatch(shape:T.BufferGeometry){
 const view=new T.BufferGeometry();
 view.attributes={...shape.attributes};
 view.setDrawRange(shape.drawRange.start,shape.drawRange.count);
 view.index=shape.index;
 view.boundingBox=shape.boundingBox;
 view.boundingSphere=shape.boundingSphere;
 return view;
}

// Keep the whole shadow silhouette. The shadow pass has its own camera
// and takes place before onBeforeRender for the main view. Static casters
// can omit their main instances while still casting onto the next bend.
export function hillsideView(land:Grid & Pick<Land,'at'>,roots:T.Object3D[]){
 const rows:{mesh:T.Mesh;box:T.Box3}[]=[];
 const view=new T.Frustum(),matrix=new T.Matrix4(),eye=new T.Vector3();
 let above=false,active:T.Camera|undefined;
 const visible=(box:T.Box3)=>view.intersectsBox(box)&&(!above||!behindRidge(land,eye,box));
 // All of these roots stand still for the whole drive. Bake their world
 // transforms once, including descendants before visibility is tested.
 for(const root of roots)root.updateWorldMatrix(true,true);
 for(const root of roots)root.traverse(mesh=>{
  mesh.matrixAutoUpdate=false;
  mesh.matrixWorldAutoUpdate=false;
  if(!(mesh instanceof T.Mesh)||mesh.material.transparent||!mesh.frustumCulled)return;
  const box=new T.Box3().setFromObject(mesh);
  // Profiled plants and rocks use one material, no groups or morphs.
  if(mesh instanceof T.InstancedMesh&&mesh.geometry.hasAttribute('profile')&&!mesh.geometry.groups.length){
   mesh.geometry=bindBatch(mesh.geometry);
  }
  if(mesh.castShadow){
   if(mesh instanceof T.InstancedMesh){
    const count=mesh.count;
    mesh.onBeforeRender=(_renderer,_scene,camera)=>{if(camera===active&&!visible(box))mesh.count=0;};
    mesh.onAfterRender=()=>{mesh.count=count;};
   }
   return;
  }
  rows.push({mesh,box});
 });
 const hidden:T.Mesh[]=[];
 return {
  restore(){active=undefined;for(const mesh of hidden)mesh.visible=true;hidden.length=0;},
  update(camera:T.Camera){
   active=camera;
   eye.copy(camera.position);
   camera.updateMatrixWorld();
   view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   above=eye.y>land.at(eye.x,eye.z)+1;
   for(const {mesh,box} of rows){
    if(!mesh.visible)continue;
    if(!visible(box)){
     mesh.visible=false;hidden.push(mesh);
    }
   }
  }
 };
}
