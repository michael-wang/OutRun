import * as T from 'three';

// Immutable coloured surfaces. Split long runs for view-frustum culling.
const palette=new Map<number,T.Color>();
export function rgb(n:number){
 let c=palette.get(n);
 if(!c){c=new T.Color(n);palette.set(n,c);}
 return c;
}
const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
export class Faces{
 private xyz:number[]=[];
 private tint:number[]=[];
 private indices:number[]=[];
 vertex(v:T.Vector3,c:number|T.Color,shade=1){
  const color=typeof c==='number'?rgb(c):c;
  this.xyz.push(v.x,v.y,v.z);
  this.tint.push(color.r*shade,color.g*shade,color.b*shade);
  return this.xyz.length/3-1;
 }
 pair(a:number,b:number,c:number,d:number){
  this.indices.push(a,b,c,b,d,c);
 }
 quad(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,color:number,light=1,end=light){
  const n=this.vertex(a,color,light);this.vertex(b,color,light);this.vertex(c,color,end);this.vertex(d,color,end);
  this.pair(n,n+1,n+2,n+3);
 }
 flush(scene:T.Object3D,finish:T.Material=material){
  if(!this.xyz.length)return;
  const mesh=new T.Mesh(this.geometry(),finish);
  mesh.receiveShadow=finish!==material;
  scene.add(mesh);
 }
 geometry(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.tint,3));
  g.setIndex(this.indices);g.computeBoundingSphere();
  this.xyz=[];this.tint=[];this.indices=[];
  return g;
 }
}
const up=new T.Vector3(0,1,0);
export const solid=new T.BoxGeometry(1,1,1);
export const stone=new T.IcosahedronGeometry(.5);
export const spike=new T.ConeGeometry(.5,1,6);
const lit=new T.MeshLambertMaterial({flatShading:true});
export class Props{
 private batches=new Map<T.BufferGeometry,{matrix:T.Matrix4;color:T.Color}[]>();
 private object=new T.Object3D();
 put(v:T.Vector3,x:number,y:number,z:number,color:number,heading=0,shape:T.BufferGeometry=solid,roll=0){
  this.object.rotation.set(0,-heading,roll,'YXZ');
  this.place(v,x,y,z,color,shape);
 }
 beam(a:T.Vector3,b:T.Vector3,r:number,color:number,shape:T.BufferGeometry=solid){
  this.object.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
  this.place(a.clone().lerp(b,.5),r,a.distanceTo(b),r,color,shape);
 }
 private place(v:T.Vector3,x:number,y:number,z:number,color:number,shape:T.BufferGeometry){
  this.object.position.copy(v);this.object.scale.set(x,y,z);this.object.updateMatrix();
  if(!this.batches.has(shape))this.batches.set(shape,[]);
  this.batches.get(shape)!.push({matrix:this.object.matrix.clone(),color:rgb(color)});
 }
 // The original batch's visibility radius must survive subdivision. Follow
 // the same instance order and sphere union as InstancedMesh.
 bounds(shape:T.BufferGeometry){
  const items=this.batches.get(shape);
  if(!items?.length)return;
  if(!shape.boundingSphere)shape.computeBoundingSphere();
  const bounds=new T.Sphere(),item=new T.Sphere();
  for(const {matrix} of items)bounds.union(item.copy(shape.boundingSphere!).applyMatrix4(matrix));
  return bounds;
 }
 flush(scene:T.Object3D,finish:T.Material=lit,cell=0){
  const add=(shape:T.BufferGeometry,items:{matrix:T.Matrix4;color:T.Color}[])=>{
   const set=new T.InstancedMesh(shape,finish,items.length);
   items.forEach(({matrix,color},i)=>{set.setMatrixAt(i,matrix);set.setColorAt(i,color);});
   set.computeBoundingSphere();scene.add(set);
  };
  for(const [shape,items] of this.batches){
   if(!cell||items.length<80){add(shape,items);continue;}
   // Group by position in the valley. A long row across a switchback can
   // otherwise keep an entire hidden slope in the camera's frustum.
   const tiles=new Map<number,typeof items>();
   for(const item of items){
    const m=item.matrix.elements,key=Math.floor(m[12]/cell)*1024+Math.floor(m[14]/cell);
    const tile=tiles.get(key);
    if(tile)tile.push(item);else tiles.set(key,[item]);
   }
   for(const tile of tiles.values())add(shape,tile);
  }
  this.batches.clear();
 }
}
