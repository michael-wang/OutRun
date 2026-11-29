import * as THREE from 'three';

/** Compact a heavy static roadside batch for the colour camera. The worker's
 * original matrices stay available for instant camera turns and full shadow passes. */
export class CoastVisibleInstances {
 private readonly bounds:THREE.Sphere[]=[];
 private readonly ids:Int32Array;
 private readonly probe=new THREE.Sphere();
 private full=true;

 constructor(private mesh:THREE.InstancedMesh,private source:Float32Array){
  const count=source.length/16;
  this.ids=Int32Array.from({length:count},(_,i)=>i);
  const geometry=mesh.geometry;
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  const matrix=new THREE.Matrix4();
  for(let i=0;i<count;i++){
   matrix.fromArray(source,i*16);
   const sphere=geometry.boundingSphere!.clone().applyMatrix4(matrix);
   sphere.radius+=2; // Include wind displacement and silhouette at the edge.
   this.bounds.push(sphere);
  }
  // Three's broad-phase bound must describe the entire original batch.
  mesh.computeBoundingSphere();if(mesh.boundingSphere)mesh.boundingSphere.radius+=2;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 }

 update(frustum:THREE.Frustum,keepAll:boolean){
  const mesh=this.mesh;
  if(keepAll&&this.full)return;
  let visible=0,changed=false;
  for(let i=0;i<this.bounds.length;i++){
   if(!keepAll&&!frustum.intersectsSphere(this.probe.copy(this.bounds[i]).applyMatrix4(mesh.matrixWorld)))continue;
   if(this.ids[visible]!==i){this.ids[visible]=i;changed=true;}
   visible++;
  }
  // A prefix shrinking needs no upload. A newly exposed suffix may have
  // been overwritten by earlier compaction; retained ids track those slots.
  if(changed){
   const destination=mesh.instanceMatrix.array;
   for(let slot=0;slot<visible;slot++){
    const at=this.ids[slot]*16;
    for(let k=0;k<16;k++)destination[slot*16+k]=this.source[at+k];
   }
   mesh.instanceMatrix.clearUpdateRanges();
   if(visible)mesh.instanceMatrix.addUpdateRange(0,visible*16);
   mesh.instanceMatrix.needsUpdate=true;
  }
  mesh.count=visible;this.full=visible===this.bounds.length;
 }
}
