import * as T from 'three';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One shadow draw per roadster. Derive the hull, tyres and two upper cockpit
// silhouettes from the editable car; the colour pass still uses its full model.
export function roadsterCasterGeometry(car){
 car.updateMatrixWorld(true);
 const directions=[];
 for(const y of [-1.5,-.55,0,.55,1.5])for(let i=0;i<12;i++){
  const angle=i*Math.PI/6;
  directions.push(new T.Vector3(Math.cos(angle),y,Math.sin(angle)));
 }
 directions.push(new T.Vector3(0,1,0),new T.Vector3(0,-1,0));
 const groups=new Map(),vertex=new T.Vector3(),instance=new T.Matrix4();
 car.traverseVisible(mesh=>{
  if(!mesh.isMesh||!mesh.material.visible||mesh.material.opacity===0)return;
  let wheel=mesh.parent;
  while(wheel&&wheel!==car&&!wheel.name.includes('-wheel-'))wheel=wheel.parent;
  const tyre=wheel&&wheel!==car?wheel.name:null;
  const pos=mesh.geometry.attributes.position;
  for(let copy=0;copy<(mesh.isInstancedMesh?mesh.count:1);copy++){
   if(mesh.isInstancedMesh){mesh.getMatrixAt(copy,instance);instance.premultiply(mesh.matrixWorld);}
   const transform=mesh.isInstancedMesh?instance:mesh.matrixWorld;
   for(let i=0;i<pos.count;i++){
    mesh.getVertexPosition(i,vertex).applyMatrix4(transform);
    const name=tyre??(vertex.y<1.14?'body':vertex.x<0?'upper-left':'upper-right');
    let group=groups.get(name);
    if(!group){group={scores:directions.map(()=>-Infinity),points:directions.map(()=>new T.Vector3())};groups.set(name,group);}
    for(let j=0;j<directions.length;j++){
     const dot=directions[j].dot(vertex);
     if(dot>group.scores[j]){group.scores[j]=dot;group.points[j].copy(vertex);}
    }
   }
  }
 });
 const parts=Array.from(groups.values(),g=>new ConvexGeometry(g.points));
 const geo=mergeGeometries(parts);for(const p of parts)p.dispose();geo.computeBoundingSphere();return geo;
}

export function installRoadsterCaster(root,geometry,material){
 root.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=false;});
 const caster=new T.Mesh(geometry,material);
 caster.name='mobile-roadster-sun-caster';caster.castShadow=true;caster.matrixAutoUpdate=false;
 root.add(caster);
}
