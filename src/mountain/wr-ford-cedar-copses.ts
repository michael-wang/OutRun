import * as T from 'three';
import tree from '../generated/roadside-trees.json';
import {halfForSide,point,sample} from './canyon-road';

export async function plantFordCedarCopses(root:T.Group){
 const source:T.Mesh[]=[];
 root.updateMatrixWorld(true);
 root.traverse(o=>{if(o instanceof T.Mesh&&/^(Valley_right_graded|ford_to_cedar_graded_bank|Terrain\d+_)/.test(o.name))source.push(o);});
 const road:number[][]=[];
 for(let s=5660;s<=6460;s+=4){const p=sample(s);road.push([p.x,p.z,Math.max(halfForSide(p,1),halfForSide(p,-1))+p.shoulder]);}
 const patches=[[5830,28,31,4.2,7],[5935,55,35,5.5,9],[6054,32,32,7.5,6],[6171,42,37,8.5,8],[6270,34,23,8,7]];
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const hash=(q:number)=>{const v=Math.sin(q*62.198+13.187)*48127.017;return v-Math.floor(v);};
 const plants:{x:number;y:number;z:number;h:number;w:number;k:number}[]=[];
 for(const [i,[s,w,u,h,num]] of patches.entries())for(let j=0;j<num;j++){
  const q=i*17+j,at=s+w*(hash(q)-.50)*2;
  const row=sample(at),offset=u+(hash(q+177)-.43)*15;
  const [x,y,z]=point(at,halfForSide(row,1)+row.shoulder+offset);
  const clear=Math.min(...road.map(([rx,rz,r])=>Math.hypot(x-rx,z-rz)-r));
  if(clear<13||plants.some(p=>Math.hypot(p.x-x,p.z-z)<4.5))continue;
  ray.ray.origin.set(x,y+60,z);ray.far=100;
  const hit=ray.intersectObjects(source,false).find(h=>h.point.y<=y+39&&h.normal&&h.normal.y>.63);
  if(!hit)continue;
  plants.push({x,y:hit.point.y-.18,z,h:h*(.72+.53*hash(q+10)),w:h*(.53+.32*hash(q+26)),k:q});
 }
 if(plants.length<5)return;
 const parts=tree.RoadPine.parts;
 const maps=await Promise.all(parts.map(x=>new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/'+x.texture))).catch(()=>null);
 if(!maps)return;
 const pose=new T.Object3D(),color=new T.Color();
 for(const [i,p] of parts.entries()){
  const g=new T.BufferGeometry(),v=p.position.slice();
  for(let j=0;j<v.length;j+=3){const y=v[j+1];v[j]+=y*y*.048;v[j+2]*=.85;}
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(p.uv,2));g.setIndex(p.index);g.computeVertexNormals();
  maps[i].colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshLambertMaterial({map:maps[i], color:i?0xb0bd9f:0xa29d88,alphaTest:i?.48:0,side:i?T.DoubleSide:T.FrontSide});
  const sceneLayer=new T.InstancedMesh(g,mat,plants.length);
  for(const [j,p] of plants.entries()){
   pose.position.set(p.x,p.y,p.z);pose.rotation.set(0,hash(p.k+77)*Math.PI*2,0);pose.scale.set(p.w,p.h,p.w);pose.updateMatrix();
   sceneLayer.setMatrixAt(j,pose.matrix);const tone=.77+.28*hash(p.k+28);sceneLayer.setColorAt(j,color.setRGB(tone,tone*.98,tone*.93));
  }
  sceneLayer.computeBoundingSphere();sceneLayer.name='AP16 | Entrance grove '+(i?'foliage':'stems');root.add(sceneLayer);
 }
}
