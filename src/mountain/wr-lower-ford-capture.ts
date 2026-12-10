import * as T from 'three';

// Lab capture only: one snapshot of the exact lower Ford output, before toe
// material adaptation. The shelf is required at startup; others are measured
// as possible late decoration, not assumed safe just because of their names.
import type {LowerFordStats} from './wr-lower-ford-packet';

export function captureLowerFordLayer(layer:T.Group,stats:LowerFordStats){
 const bounds=new T.Box3(), local=new T.Box3(), world=new T.Matrix4(), instance=new T.Matrix4();
 const batches=layer.children.map(object=>{
  if(!(object instanceof T.Mesh))throw Error('Unexpected Ford child '+object.name);
  const g=object.geometry as T.BufferGeometry;
  g.computeBoundingBox();
  if(!g.boundingBox||g.boundingBox.isEmpty())throw Error('Empty Ford batch '+object.name);
  bounds.makeEmpty();
  const instanced=object instanceof T.InstancedMesh;
  const count=instanced?object.count:1;
  for(let i=0;i<count;i++){
   if(instanced){object.getMatrixAt(i,instance);world.multiplyMatrices(object.matrixWorld,instance);}
   else world.copy(object.matrixWorld);
   bounds.union(local.copy(g.boundingBox).applyMatrix4(world));
  }
  if(bounds.isEmpty()||![...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite))
   throw Error('Invalid Ford batch bounds '+object.name);
  if(!(object.material instanceof T.MeshLambertMaterial))throw Error('Unrecognized Ford material');
  const m=object.material, image=m.map?.image as HTMLImageElement|undefined;
  const file=image?new URL(image.currentSrc||image.src).pathname.split('/').at(-1)!:null;
  const map=m.map&&file?{key:m.map.uuid,file,anisotropy:m.map.anisotropy}:null;
  // Strip image payloads; textures are already versioned assets. Store raw geometry attributes.
  const {textures:_,images:__,metadata:___,...material}=m.toJSON() as ReturnType<typeof m.toJSON>&{textures?:unknown;images?:unknown};
  const geometry=new T.BufferGeometry().copy(g).toJSON();
  return {
   material,map,
   name:object.name, matrix:object.matrix.toArray(), instances:instanced?Array.from(object.instanceMatrix.array.slice(0,count*16)):null,
   colors:instanced&&object.instanceColor?Array.from(object.instanceColor.array.slice(0,count*3)):null,
   receiveShadow:object.receiveShadow,castShadow:object.castShadow,renderOrder:object.renderOrder,
   bounds:[bounds.min.toArray(),bounds.max.toArray()], count,
   geometry,
  };
 });
 Object.assign(globalThis,{__wrLowerFordCapture:{version:2,name:layer.name,matrix:layer.matrix.toArray(),batches,stats}});
}

