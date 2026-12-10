import * as T from 'three';
import {halfForSide,integration,point,sample} from './canyon-road';
import art from '../generated/roadside-trees.json';

/** A thinning tree edge after the Cedar checkpoint, not another forest.
 * Retain the open approach and tower landmark; no collision attributes. */
export function surveyCrestFringe(crest:T.Object3D){
 const zone=integration?.regions[4],ground=crest.getObjectByName('Terrain');
 if(!zone||!ground)return [];
 crest.updateWorldMatrix(true,true);
 const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const src=[
  [8194,-20,9.0],[8218,-16,12.6],[8234,-25,11.5],[8249,-19,13.7],
  [8274,-24,12.7],[8291,-18,10.9],[8308,-23,15.0],[8323,-34,11.0],
  [8336,-30,13.1],[8348,-20,11.5],[8394,23,10.2],[8414,20,12.5],
  [8436,36,9.5],[8460,28,11.0],[8510,-31,8.5],[8535,-36,7.1],
 ] as const;
 const strip:Array<readonly[number,number,number]>=[];
 for(let s=8140;s<=8620;s+=2.5){
  const row=sample(s);strip.push([row.x,row.z,Math.max(halfForSide(row,-1),halfForSide(row,1))+row.shoulder]);
 }
 return src.flatMap(([s,u,height],i)=>{
  const world=new T.Vector3(...point(s,u));
  const span=height*(.81+(i%5)*.069);
  const clear=Math.min(...strip.map(([x,z,w])=>Math.hypot(world.x-x,world.z-z)-w));
  if(clear<span*.385+3.3)return [];
  down.ray.origin.set(world.x,523,world.z);
  const h=down.intersectObject(ground,true)[0];if(!h||Math.abs(h.point.y-world.y)>32)return [];
  const row=crest.worldToLocal(h.point);
  return [{x:row.x,y:row.y-.34,z:row.z,height,span,clear,yaw:(i*2.399+.4)%6.28}];
 });
}

export async function mountCrestFringe(crest:T.Object3D){
 const layout=surveyCrestFringe(crest);
 if(layout.length<8)return;
 const tex=new T.TextureLoader();
 for(const p of art.RoadPine.parts){
  const g=new T.BufferGeometry();
  for(const [key,source,n] of [['position',p.position,3],['normal',p.normal,3],['uv',p.uv,2]] as const){
   g.setAttribute(key,new T.Float32BufferAttribute(source,n));
  }
  g.setIndex(p.index);
  const map=await tex.loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/'+p.texture);
  map.colorSpace=T.SRGBColorSpace;
  const leaf='leafCutout' in p&&p.leafCutout===true;
  const mat=new T.MeshLambertMaterial({map,color:leaf?0x9aa990:0xa49c8f,alphaTest:leaf?.48:0,side:leaf?T.DoubleSide:T.FrontSide});
  const mesh=new T.InstancedMesh(g,mat,layout.length),pose=new T.Object3D();
  mesh.name='AP06 | thinning Crest roadside conifer '+(leaf?'canopy':'bark');
  for(const [i,{x,y,z,height,span,yaw}] of layout.entries()){
   pose.position.set(x,y,z);pose.scale.set(span,height,span);pose.rotation.set(0,yaw,0);pose.updateMatrix();
   mesh.setMatrixAt(i,pose.matrix);
  }
  mesh.computeBoundingSphere();crest.add(mesh);
 }
 return layout.length;
}