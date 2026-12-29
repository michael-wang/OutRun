import * as THREE from 'three';

const identity=new THREE.Matrix4();

/** Compact a heavy static roadside batch for the colour camera. The worker's
 * original matrices stay available for instant camera turns and full shadow passes. */
export class CoastVisibleInstances {
 private readonly bounds:THREE.Sphere[]=[];
 private readonly ids:Int32Array;
 private readonly probe=new THREE.Sphere();
 private full=true;
 private travel=90;

 constructor(private mesh:THREE.InstancedMesh,private source:Float32Array,private edge=-Infinity){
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

 update(frustum:THREE.Frustum,keepAll:boolean,station=0){
  const mesh=this.mesh;
  const travel=Math.min(90,Math.max(0,station-this.edge)),moving=travel!==this.travel;
  if(keepAll&&this.full&&!moving)return;
  this.travel=travel;
  // Streamed batches normally store world-space matrices. Test their full
  // original bound first and avoid transforming every sphere by identity.
  const worldSpace=mesh.matrixWorld.equals(identity);
  if(!keepAll&&worldSpace&&mesh.boundingSphere&&!frustum.intersectsSphere(mesh.boundingSphere)){
   if(moving)this.ids.fill(-1);
   mesh.count=0;this.full=false;
   return;
  }
  let visible=0,changed=moving;
  for(let i=0;i<this.bounds.length;i++){
   const bound=this.bounds[i];
   if(!keepAll&&!frustum.intersectsSphere(worldSpace?bound:this.probe.copy(bound).applyMatrix4(mesh.matrixWorld)))continue;
   if(this.ids[visible]!==i){this.ids[visible]=i;changed=true;}
   visible++;
  }
  // A prefix shrinking needs no upload. A newly exposed suffix may have
  // been overwritten by earlier compaction; retained ids track those slots.
  if(moving)this.ids.fill(-1,visible); // Hidden slots still have the previous scale.
  if(changed&&visible){
   const destination=mesh.instanceMatrix.array;
   for(let slot=0;slot<visible;slot++){
    const at=this.ids[slot]*16;
    for(let k=0;k<16;k++)destination[slot*16+k]=this.source[at+k];
    // Only the entering batch changes. Scale its basis around the planted
    // root, using the same offset for every part of a palm. Keep it invertible.
    if(travel<90){
     const seed=this.source[at+12]*.023+this.source[at+14]*.037;
     const t=THREE.MathUtils.smoothstep(travel-20*(seed-Math.floor(seed)),5,70);
     const scale=Math.max(.0001,t);
     for(let k=0;k<12;k++)destination[slot*16+k]*=scale;
    }
   }
   mesh.instanceMatrix.clearUpdateRanges();
   mesh.instanceMatrix.addUpdateRange(0,visible*16);
   mesh.instanceMatrix.needsUpdate=true;
  }
  mesh.count=visible;this.full=visible===this.bounds.length;
 }
}
