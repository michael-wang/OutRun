import * as T from 'three';
import tree from '../generated/roadside-trees.json';
import {halfForSide,highwayCenter,point,sample} from './canyon-road';

type Tree='RoadOak'|'RoadPine';
/** Connected plant bands on the actual dry right bank; the ford itself stays open.
 * Ground and both legal road envelopes are sampled before placing any instance. */
export async function mountFordWoodland(root:T.Group){
 const ford=root.getObjectByName('Wild Ridge ford'),cedar=root.getObjectByName('Wild Ridge cedar');
 if(!ford)return;
 root.updateMatrixWorld(true);
 const terrain:T.Mesh[]=[];
 for(const group of [ford,cedar])group?.traverse(o=>{
  if(o instanceof T.Mesh&&/Valley_right_graded_banks|ford_to_cedar_graded_bank|^Terrain\d+_/.test(o.name))terrain.push(o);
 });
 if(!terrain.length)return;
 const routes:number[][]=[],civil:number[][]=[];
 const minClear=(x:number,z:number,road:number[][])=>Math.min(...road.map(([a,b,r])=>Math.hypot(x-a,z-b)-r));
 for(let s=5530;s<=6535;s+=3){
  const p=sample(s);
  routes.push([p.x,p.z,Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder]);
 }
 const z0=sample(5575).z,z1=sample(6480).z;
 for(let z=z0;z<=z1;z+=2){const p=highwayCenter(z);civil.push([p.x,z,6.25]);}
 const hash=(q:number)=>{const v=Math.sin(q*63.164+81.187)*41759.113;return v-Math.floor(v);};
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0)),n=new T.Vector3(),matrix=new T.Matrix3();
 const planted:{x:number;y:number;z:number;h:number;w:number;k:number;kind:Tree}[]=[];
 const bands=[
  [5745,41,21,11,16,6.2,.1],[5817,38,35,18,24,9.6,.15],[5886,35,29,14,26,10.3,.36],
  [5963,49,24,14,23,10.9,.38],[6048,33,35,21,19,12.8,.7],[6127,43,30,13,18,12.5,.82],
 ];
 for(const [i,[s,len,lateral,depth,count,height,pines]] of bands.entries()){
  const before=planted.length;
  for(let j=0;j<count*5&&planted.length-before<count;j++){
   const k=i*170+j*3,s0=s+len*(hash(k)-.5)*2,row=sample(s0);
   const u=Math.max(halfForSide(row,1)+row.shoulder+8,lateral+(hash(k+3.5)-.43)*depth*2);
   const [x,y,z]=point(s0,u),kind:Tree=hash(k+2.7)<pines?'RoadPine':'RoadOak';
   const h=height*(.59+.72*hash(k+7.9)),w=h*(kind==='RoadOak'?1.02:.77);
   const crown=w*.54;
   if(minClear(x,z,routes)<crown+2.6||minClear(x,z,civil)<crown+1.65||
     planted.some(p=>Math.hypot(p.x-x,p.z-z)<(p.w+w)*.46))continue;
   ray.ray.origin.set(x,y+75,z);ray.far=112;
   const hit=ray.intersectObjects(terrain,false).find(hit=>{
    if(!hit.face||hit.point.y<y-5||hit.point.y>y+52)return false;
    return n.copy(hit.face.normal).applyNormalMatrix(matrix.getNormalMatrix(hit.object.matrixWorld)).y>.42;
   });
   if(!hit)continue;
   planted.push({x,y:hit.point.y-.38,z,h,w,k,kind});
  }
 }
 if(planted.length<20)return;
 const grove=new T.Group();grove.name='AP20 | Right bank woodland fingers';
 const rep=new T.Object3D(),tint=new T.Color();
 for(const kind of ['RoadOak','RoadPine'] as const){
  const plants=planted.filter(p=>p.kind===kind);
  if(!plants.length)continue;
  const parts=tree[kind].parts;
  const maps=await Promise.all(parts.map(p=>new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/'+p.texture))).catch(()=>null);
  if(!maps)return;
  for(const [i,p] of parts.entries()){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(p.position,3));geo.setAttribute('uv',new T.Float32BufferAttribute(p.uv,2));
   geo.setIndex(p.index);geo.computeVertexNormals();
   maps[i].colorSpace=T.SRGBColorSpace;maps[i].anisotropy=4;
   const layer=new T.InstancedMesh(geo,new T.MeshLambertMaterial({map:maps[i],color:i?(kind==='RoadOak'?0xafb6a5:0xa7bda8):0x9b9181,alphaTest:i?.47:0,side:i?T.DoubleSide:T.FrontSide}),plants.length);
   for(const [j,q] of plants.entries()){
    rep.position.set(q.x,q.y,q.z);rep.rotation.set(0,hash(q.k+12.7)*Math.PI*2,0);rep.scale.set(q.w,q.h,q.w);rep.updateMatrix();layer.setMatrixAt(j,rep.matrix);
    const t=.77+.30*hash(q.k+77);layer.setColorAt(j,tint.setRGB(t,t*.997,t*.94));
   }
   layer.computeBoundingSphere();layer.name='AP20 | '+kind+(i?' canopy':' rooted stems');grove.add(layer);
  }
 }
 root.add(grove);
 return {count:planted.length};
}
