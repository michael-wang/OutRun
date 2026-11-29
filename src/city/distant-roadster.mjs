import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Beyond a few dozen metres a wheel spoke or passenger hand covers less than
// a pixel. Keep their geometry and silhouette in a parked pose in the far mesh.
// Glass, lit lamps and mapped parts retain their original material.
export function distantRoadster(model, livePaints){
 const far=new T.Group(),bins=new Map(),common=new Map();
 let supported=true;
 model.traverseVisible(child=>{
  if(child.isMesh&&(Array.isArray(child.material)||child.instanceColor))supported=false;
 });
 // A future custom per-instance paint or grouped material can always use its full model.
 if(!supported)return null;
 model.updateMatrixWorld(true);
 model.traverseVisible(child=>{
  if(!child.isMesh||Array.isArray(child.material))return;
  const original=child.material;
  if(!original.visible)return;
  let paint=original;
  const tint=!livePaints?.has(original)&&original.isMeshStandardMaterial&&!original.map&&!original.alphaMap&&!original.normalMap&&!original.roughnessMap&&!original.metalnessMap&&!original.transparent&&
   !original.emissive?.getHex()&&!original.vertexColors;
  if(tint){
   const key=original.isMeshPhysicalMaterial?'body':original.metalness>.45?'alloy':'trim';
   const id=key+'-'+original.side;
   if(!common.has(id))common.set(id,new T.MeshStandardMaterial({vertexColors:true,
    metalness:key==='alloy'?.65:.14,roughness:key==='body'?.31:.56,side:original.side}));
   paint=common.get(id);
  }
  const parts=bins.get(paint)??[];bins.set(paint,parts);
  const matrix=new T.Matrix4(),vertex=new T.Vector3();
  for(let instance=0;instance<(child.isInstancedMesh?child.count:1);instance++){
   const geo=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
   if(child.isSkinnedMesh||child.morphTargetInfluences?.some(v=>v!==0)){
    const pos=geo.attributes.position,index=child.geometry.index;
    for(let i=0;i<pos.count;i++){
     child.getVertexPosition(index?index.getX(i):i,vertex);
     pos.setXYZ(i,vertex.x,vertex.y,vertex.z);
    }
   }
   geo.morphAttributes={};
   if(child.isInstancedMesh){
    child.getMatrixAt(instance,matrix);
    geo.applyMatrix4(matrix.premultiply(child.matrixWorld));
   }else geo.applyMatrix4(child.matrixWorld);
   for(const key of Object.keys(geo.attributes)){
    if(key!=='position'&&key!=='normal'&&!(key==='uv'&&(original.map||original.alphaMap||original.normalMap||original.roughnessMap||original.metalnessMap))&&!(key==='color'&&original.vertexColors))geo.deleteAttribute(key);
   }
   if(tint){const rgb=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)original.color.toArray(rgb,i);
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));}
   parts.push(geo);
  }
 });
 for(const [paint,parts] of bins){
  const merged=mergeGeometries(parts);for(const part of parts)part.dispose();
  const mesh=new T.Mesh(merged,paint);mesh.castShadow=true;mesh.receiveShadow=true;far.add(mesh);
 }
 return far;
}
