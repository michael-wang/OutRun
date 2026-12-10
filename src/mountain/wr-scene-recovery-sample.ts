import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import forest from '../generated/roadside-trees.json';
import {halfForSide,integration,point,sample} from './canyon-road';

/** A continuous travel-view sample outside the approved player envelope. */
const unit=(a:number,b:number,c:number)=>{const k=Math.sin(a*34.239+b*127.141+c*38.55)*43859.554;return k-Math.floor(k)};
const soften=(v:number)=>{const x=Math.min(1,Math.max(0,v));return x*x*(3-2*x)};
const span=(d:number,a:number,b:number,c:number,e:number)=>soften((d-a)/(b-a))*soften((e-d)/(e-c));
const left=-1;
function stripGeometry(ps:number[],cs:number[],ix:number[]){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));
 g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export async function mountWrSceneSample(world:T.Group){
 if(!integration)return;
 const native:T.Mesh[]=[];
 for(const id of ['ford','cedar','joints']){
  world.getObjectByName('Wild Ridge '+id)?.traverse(o=>{
   if(o instanceof T.Mesh&&/^(Terrain|Valley|Shoulders|Worn race track|ford to cedar (?:graded bank|shoulder))/i.test(o.userData.name??o.name))native.push(o);
  });
 }
 if(!native.length)return;
 world.updateWorldMatrix(true,true);
 const down=new T.Vector3(0,-1,0),origin=new T.Vector3(),ray=new T.Raycaster();
 const neutral=wildRidgeLocalQuery().get('wrSceneShape')==='1';
 function locate(s:number,side:number,pastShoulder:number){
  const p=sample(s),u=side*(halfForSide(p,side)+p.shoulder+pastShoulder);
  const [x,road,z]=point(s,u);
  ray.set(origin.set(x,road+45,z),down);ray.far=114;
  const hit=ray.intersectObjects(native,false)[0];
  return hit?{x,y:hit.point.y,z,road,p,u}:null;
 }
 const layer=new T.Group();layer.name='WR Scene 1 | floodplain into rooted forest';world.add(layer);
 const grades:number[]=[],colors:number[]=[],faces:number[]=[];
 const shale=new T.Color(0x59544a),sand=new T.Color(0x9d9472),damp=new T.Color(0x64584b),grass=new T.Color(0x43523a),tone=new T.Color();
 let widest=0,missing=0,gradedRows=0;
 let prev:number[]|undefined;
 for(let d=5355;d<=6044;d+=2.8){
  const shape=span(d,5355,5488,5860,6044);
  const ramp=span(d,5752,5788,5925,6036);
  const width=1.0+.85*Math.sin(d*.017+.51)+.35*Math.sin(d*.041);
  const shelf=1.80+ramp*4.6+shape*width;
  const ribs=[1.05,2.0+shape*.38,shelf*.68+2.85,shelf+3.80,shelf+8.5,shelf+13.4];
  const row:number[]=[];
  for(let j=0;j<ribs.length;j++){
   const q=locate(d,left,ribs[j]);
   if(!q){row.push(-1);missing++;continue;}
   const water=integration.ford.y+integration.ford.creek.waterHead-integration.ford.creek.waterDrop*(q.z-integration.ford.z);
   const relief=ramp*[0,.06,.40,.89,.45,0][j]*Math.min(1,Math.max(0,(q.y-water-.06)*.7));
   const burial=j===0||j===5?-.11:.026;
   const boundaryFade=soften(shape*4);
   const y=q.y+relief+burial-(1-boundaryFade)*.28;
   row.push(grades.length/3);
   grades.push(q.x,y,q.z);
   const moisture=.4+.27*Math.sin(d*.061+j*1.27)+.11*Math.sin(d*.094+j*.75);
   const uv=j/(ribs.length-1);
   tone.copy(j>3?grass:shale).lerp(j>3?sand:damp,moisture*.83)
    .lerp(sand,(j>0&&j<4?.53:.20)*(1-.5*moisture))
    .multiplyScalar((j===3?.87:1)*(.82+.23*unit(d,j,53)+.16*uv));
   colors.push(tone.r,tone.g,tone.b);widest=Math.max(widest,ribs[j]);
  }
  if(prev)for(let j=0;j<row.length-1;j++){
   const a=prev[j],b=prev[j+1],c=row[j],e=row[j+1];
   if(Math.min(a,b,c,e)>=0&&Math.abs(grades[3*b+1]-grades[3*a+1])<9.5)faces.push(a,c,b,b,c,e);
  }
  gradedRows++;prev=row;
 }
 if(faces.length){
  const soil=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.90});
  if(neutral){soil.vertexColors=false;soil.color.setHex(0x87877a);}
  if(!neutral)soil.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 wrFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwrFace=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader='varying vec3 wrFace;\n'+s.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\nfloat w=sin(wrFace.x*8.3+sin(wrFace.z*5.65)*2.3+wrFace.y*3.0)*sin(wrFace.z*7.37+.72*wrFace.x);diffuseColor.rgb*=.94+.09*w;');
  };
  const bank=new T.Mesh(stripGeometry(grades,colors,faces),soil);bank.name='Left bank floodbench and staged eroded shoulder';layer.add(bank);
 }
 // Short irregular fans on the same bank give a visible reason for the
 // road edge to lead to the slope. No stone is in the escape corridor.
 const sites=[[5486,5.4,14],[5587,7.2,21],[5774,5.5,26],[5806,7.3,37],[5850,11.0,31],[5907,8.9,23],[5940,13.1,22]];
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.89,flatShading:true}),sites.reduce((a,[,,n])=>a+n,0));
 rocks.name='Seven rooted alluvial shingle fans';
 const dummy=new T.Object3D();let index=0,minOffset=Infinity;
 for(const [s,u,n] of sites)for(let i=0;i<n;i++){
  const z=s+(unit(s,i,1)-.5)*(14+n*.48),x=u+(unit(s,i,2)-.5)*(3+n*.052);
  const q=locate(z,left,Math.max(2.9,x));if(!q)continue;
  const size=.085+Math.pow(unit(s,i,3),3.0)*(.15+.70*(i<5?1:.39));
  const lift=span(z,5752,5788,5925,6036)*(.03+.47*soften((x-3)/7));
  dummy.position.set(q.x,q.y-size*.17+lift,q.z);dummy.rotation.set(.24*unit(s,i,4),6.28*unit(s,i,5),.42*unit(s,i,6));
  dummy.scale.set(size*1.4,size*.60,size*(.76+.65*unit(s,i,7)));dummy.updateMatrix();
  rocks.setMatrixAt(index,dummy.matrix);rocks.setColorAt(index,tone.copy(shale).lerp(sand,.18+.56*unit(s,i,8)).multiplyScalar(.75+.35*unit(s,i,9)));
  index++;minOffset=Math.min(minOffset,x);
 }
 rocks.count=index;rocks.computeBoundingSphere();if(!neutral)layer.add(rocks);
 // Sparse low slope groups, then true forest edges: trunks remain outside
 // vehicle space and the inner sight line. Reuse the reviewed conifer kit.
 const treeIslands=[[6150,16,5],[6198,13,8],[6230,10.0,7],[6268,9.6,9],[6325,7.0,11],[6389,5.5,9],[6452,7.0,7]];
 const planted:{pos:T.Vector3;h:number;w:number;yaw:number;tint:number}[]=[];
 for(const [s,x,n] of treeIslands)for(let i=0;i<n;i++){
  const station=s+(unit(s,i,12)-.5)*(18+n*.55),off=x+(unit(s,i,13)-.38)*(7+n*.51);
  if(off<3.2)continue;
  const q=locate(station,left,off);
  if(!q||q.y<q.road-5||q.y>q.road+19)continue;
  const h=4.2+5.3*unit(s,i,14);
  planted.push({pos:new T.Vector3(q.x,q.y-.045,q.z),h,w:h*(.34+.25*unit(s,i,15)),yaw:6.28*unit(s,i,16),tint:.83+.17*unit(s,i,17)});
  minOffset=Math.min(minOffset,off);
 }
 const parts=forest.RoadPine.parts;
 const tex=await Promise.all(parts.map(p=>new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/'+p.texture))).catch(()=>null);
 if(tex&&!neutral){
  for(const [i,m] of parts.entries()){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(m.position,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(m.uv,2));g.setIndex(m.index);g.computeVertexNormals();
   tex[i].colorSpace=T.SRGBColorSpace;tex[i].anisotropy=4;
   const mat=new T.MeshLambertMaterial({map:tex[i],alphaTest:i?.49:0,side:i?T.DoubleSide:T.FrontSide,color:i?0x9caa86:0xa69b83});
   const inst=new T.InstancedMesh(g,mat,planted.length);
   for(const [j,q] of planted.entries()){
    dummy.position.copy(q.pos);dummy.rotation.set(0,q.yaw,0);dummy.scale.set(q.w,q.h,q.w);dummy.updateMatrix();
    inst.setMatrixAt(j,dummy.matrix);inst.setColorAt(j,tone.setScalar(q.tint));
   }
   inst.name=i?'Forest edge understory and clustered crowns':'Rooted forest entry trunks';inst.computeBoundingSphere();layer.add(inst);
  }
 }
 if(!Number.isFinite(minOffset))minOffset=0;
 layer.userData.audit={gradedRows,shingle:rocks.count,planted:planted.length,minOffset,widest,missing,triangles:faces.length/3};
}
