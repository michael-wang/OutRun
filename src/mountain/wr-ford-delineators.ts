import * as T from 'three';
import {sample,stationAtZ} from './canyon-road';

// Each material in this GLB is a separate primitive containing all posts.
export function replaceFordDelineators(ford:T.Object3D){
 const owner=ford.getObjectByName('Ford_race_boundary_-_amber_flexible_delineators');
 if(!owner||!owner.visible)throw Error('R8 Ford boundary owner changed');
 const layers=['Boundary amber','Reflector white','Flexible graphite'].map(name=>{
  const mesh=owner.children.find(o=>o instanceof T.Mesh && o.material.name===name);
  if(!(mesh instanceof T.Mesh))throw Error('Missing Ford boundary layer '+name);
  return mesh;
 });
 if(owner.children.length!==3)throw Error('Unexpected Ford boundary contents');
 owner.updateWorldMatrix(true,true);
 const feet:T.Box3[]=[],v=new T.Vector3();
 for(const [layer,mesh] of [layers[2],layers[0],layers[1]].entries()){
  const p=mesh.geometry.getAttribute('position'),seen=new Set<T.Box3>();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
   let foot=feet.find(b=>v.x>b.min.x-.4&&v.x<b.max.x+.4&&v.z>b.min.z-.4&&v.z<b.max.z+.4);
   if(!foot){
    if(layer)throw Error('Unpaired Ford marker trim');
    foot=new T.Box3();feet.push(foot);
   }
   foot.expandByPoint(v);seen.add(foot);
  }
  if(seen.size!==82)throw Error('Expected 82 Ford delineators in layer '+layer);
 }
 // One opaque, double-sided draw. The pennant extends away from the course.
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[];
 function quad(points:number[][],hex:number){
  const k=vertices.length/3,c=new T.Color(hex);
  for(const p of points){vertices.push(...p);colors.push(c.r,c.g,c.b);}
  indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 const half=.055;
 for(const [x,z,xx,zz] of [[-half,-half,half,-half],[half,-half,half,half],[half,half,-half,half],[-half,half,-half,-half]])
  quad([[x,0,z],[xx,0,zz],[xx,2.03,zz],[x,2.03,z]],0x423d38);
 quad([[0,1.12,0],[.22,1.14,.04],[.22,2.01,.04],[0,2.03,0]],0xffefd0);
 quad([[.22,1.14,.04],[.88,1.19,.13],[.88,1.98,.13],[.22,2.01,.04]],0xff2626);
 quad([[.88,1.19,.13],[1.36,1.31,-.07],[1.36,1.92,-.07],[.88,1.98,.13]],0xea171f);
 const g=new T.BufferGeometry();g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const poses=feet.map(b=>{
  const size=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3());p.y=b.min.y;
  if(size.x>.42||size.z>.42||size.y<.85||size.y>1.45)throw Error('Unexpected delineator dimensions');
  const row=sample(stationAtZ(p.z)),side=Math.sign(row.x-p.x);
  return {p,side,yaw:-row.heading+(side>0?Math.PI:0)};
 });
 if(poses.filter(p=>p.side===1).length!==41)throw Error('Ford delineator sides changed');
 const flags=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),poses.length);
 const inverse=ford.matrixWorld.clone().invert(),pose=new T.Object3D();
 poses.forEach(({p,yaw},i)=>{pose.position.copy(p);pose.rotation.y=yaw;pose.updateMatrix();flags.setMatrixAt(i,pose.matrix.premultiply(inverse));});
 flags.computeBoundingSphere();flags.name='R8 Ford | original 82 boundary sites';
 ford.add(flags);owner.visible=false;
}
