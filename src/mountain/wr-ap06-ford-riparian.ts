import * as T from 'three';
import {halfForSide,integration,point,sample} from './canyon-road';

type Placement = {x:number;y:number;z:number;h:number;w:number;yaw:number;clear:number;tint:number;rock:boolean};
const rng=(n:number)=>{const f=Math.sin(n*21.877+6.213)*41317.951;return f-Math.floor(f);};

/** Only the two flatter riverbank lengths that still read as block-out in the
 * normal chase captures; keep the water and hazard boundaries readable. */
export function surveyFordRiparian(ford:T.Object3D):Placement[]{
 if(!integration)return [];
 const banks=[ford.getObjectByName('Valley_right_graded_banks_and_main_road_bed'),ford.getObjectByName('Valley_left_graded_banks_and_main_road_bed')].filter((g):g is T.Object3D=>!!g);
 if(banks.length===0)return [];
 ford.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const strip:Array<readonly[number,number,number]>=[];
 for(let s=4575;s<=5248;s+=2){const a=sample(s);strip.push([a.x,a.z,Math.max(halfForSide(a,-1),halfForSide(a,1))+a.shoulder]);}
 const placed:Placement[]=[];
 const clusters=[
  [4638,-1,19,12], [4698,-1,21,10], [4735,1,15,9],
  [4980,1,19,11], [5040,1,21,10], [5128,-1,14,8],
 ] as const;
 for(const [cluster,[station,side,run,count]] of clusters.entries())for(let j=0;j<count;j++){
  const seed=cluster*29+j*7,s=station+(rng(seed)-.5)*run*2;
  const row=sample(s),extent=halfForSide(row,side)+row.shoulder;
  const offset=extent+3.8+5.8*rng(seed+1);
  const w=.38+1.10*rng(seed+3),h=.22+.75*rng(seed+2);
  const [x,y,z]=point(s,side*offset);
  const clear=Math.min(...strip.map(([a,b,r])=>Math.hypot(x-a,z-b)-r));
  if(clear<2.65+w)continue;
  ray.ray.origin.set(x,440,z);
  const hit=ray.intersectObjects(banks,true)[0];
  if(!hit||hit.point.y>y+4.0||hit.point.y<y-6||!hit.normal||hit.normal.y<.61)continue;
  if(placed.some(p=>Math.hypot(p.x-(hit.point.x-ford.position.x),p.z-(hit.point.z-ford.position.z))<1.13))continue;
  const local=ford.worldToLocal(hit.point);
  placed.push({x:local.x,y:local.y-.055,z:local.z,h,w,yaw:rng(seed+6)*6.28,clear,tint:rng(seed+16),rock:j%4===0});
 }
 return placed;
}

export function mountFordRiparian(ford:T.Object3D){
 const fields=surveyFordRiparian(ford);if(fields.length<14)return;
 const base=new T.MeshLambertMaterial({side:T.DoubleSide}),tone=new T.Color(),pose=new T.Object3D();
 const leaves:number[]=[];
 for(let i=0;i<11;i++){
  const a=i*2.399,s=Math.sin(a),c=Math.cos(a),r=.1+.2*rng(i),w=.030+.024*rng(i+42),h=.35+.64*rng(i+4);
  const B=[c*r-s*w,0,s*r+c*w],C=[c*r+s*w,0,s*r-c*w];
  const S=[c*(r+.18)-s*w*.62,h*.61,s*(r+.18)+c*w*.62];
  const Q=[c*(r+.18)+s*w*.47,h*.61,s*(r+.18)-c*w*.47];
  const E=[c*(r+.39),h,s*(r+.39)];
  leaves.push(...B,...C,...S,...C,...Q,...S,...S,...Q,...E);
 }
 const blades=new T.BufferGeometry();blades.setAttribute('position',new T.Float32BufferAttribute(leaves,3));blades.computeVertexNormals();
 for(const rock of [false,true]){
  const run=fields.filter((p)=>p.rock===rock);
  const mesh=new T.InstancedMesh(rock?new T.IcosahedronGeometry(1,0):blades,base,run.length);
  for(const [i,p] of run.entries()){
   pose.position.set(p.x,p.y,p.z);pose.scale.set(p.w,p.h*(rock?.38:1),p.w*.75);pose.rotation.set(0,p.yaw,rock?.12:0);pose.updateMatrix();
   mesh.setMatrixAt(i,pose.matrix);
   tone.setHex(rock?0x8a806b:0x63784b).lerp(new T.Color(rock?0xa0957e:0xab9e61),p.tint*.78);
   mesh.setColorAt(i,tone);
  }
  mesh.computeBoundingSphere();mesh.name='AP06 | Ford '+(rock?'washed shingle':'riverbed edge grasses');ford.add(mesh);
 }
 return fields.length;
}