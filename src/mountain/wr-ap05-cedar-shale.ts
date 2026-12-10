import * as T from 'three';
import raw from '../../content/stages/mountain/wr-ap05-cedar-shale.json';

const feet:Record<string,number[][]>=raw.feet, face:Record<string,number[][]>=raw.face;

/** Scoped rock toe and weathering: five surveyed baked shale bodies only.
 * Native soil and rock crowns are anchored as before. */
export function dressCedarBakedShale(cedar:T.Object3D){
 let edited=0,normals=0;
 const toned=new T.Vector3(),natural=new T.Vector3(.75,.64,-.14).normalize();
 for(const [name,length,tri] of raw.m){
  if(typeof name!=='string'||typeof length!=='number'||typeof tri!=='number')continue;
  const o=cedar.getObjectByName(name);
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))continue;
  const old=o.geometry,raw=old.attributes.position;
  if(raw.count!==length||(old.index?.count??raw.count)/3!==tri)continue;
  const g=old.clone(),p=g.attributes.position,n=g.attributes.normal;
  const tint=new Float32Array(p.count*3).fill(1);
  for(const [i,y] of feet[name]??[]){
   if(y>=p.getY(i))continue;
   p.setY(i,y);edited++;
  }
  for(const [i,w] of face[name]??[]){
   if(n){
    toned.set(n.getX(i),n.getY(i),n.getZ(i));
    if(toned.dot(natural)>.06&&toned.y<.62){toned.lerp(natural,w*.38).normalize();n.setXYZ(i,toned.x,toned.y,toned.z);}
   }
   const k=i*3;
   tint[k]+=w*.26;tint[k+1]+=w*.18;tint[k+2]+=w*.12;normals++;
  }
  g.setAttribute('color',new T.BufferAttribute(tint,3));p.needsUpdate=true;if(n)n.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();
  const m=o.material.clone();m.vertexColors=true;
  o.geometry=g;o.material=m;
  let shared=false;cedar.traverse(p=>{if(p instanceof T.Mesh&&p.geometry===old)shared=true;});if(!shared)old.dispose();
 }
 return {edited,normals};
}
