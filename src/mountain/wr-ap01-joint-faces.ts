import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {integration} from './canyon-road';

const mounted=new WeakSet<T.Object3D>();

/** Close the rendered apron of both named regional banks. The
 * first 620 m of connected Ford valley, sealed Ranch and road support
 * retain original coordinates, and the shipped source GLBs stay intact. */
export function mountAp01JointFaces(world:T.Object3D){
 if(!integration||mounted.has(world))return;
 const group=world.getObjectByName('Wild Ridge joints');
 const bank=group?.getObjectByName('ford_to_cedar_graded_bank_1');
 if(!(bank instanceof T.Mesh))return;
 mounted.add(world);
 group!.updateWorldMatrix(true,true);
 if(wildRidgeLocalQuery().get('wrAp01TeaBank')!=='0')teaBank(group!);
 const lane=integration.joints[2];
 const h=(lane.first.heading+lane.last.heading)*.5, c=Math.cos(h), s=Math.sin(h);
 const mesh=bank.geometry.clone(), v=mesh.getAttribute('position');
 const p=new T.Vector3(), local=new T.Vector3(), inverse=bank.matrixWorld.clone().invert();
 const distances=new Float64Array(v.count);
 for(let i=0;i<v.count;i++){
  p.fromBufferAttribute(v,i).applyMatrix4(bank.matrixWorld);
  const d=Math.abs((p.x-lane.first.x)*c+(p.z-lane.start)*s);distances[i]=d;
  const lowering=200*T.MathUtils.smoothstep(d,620,1250);
  if(lowering<.002)continue;
  p.y-=lowering;
  local.copy(p).applyMatrix4(inverse);v.setXYZ(i,local.x,local.y,local.z);
 }
 const index=mesh.index, kept:number[]=[];
 const n=index?.count??v.count,get=(i:number)=>index?index.getX(i):i;
 for(let i=0;i+2<n;i+=3){
  const a=get(i),b=get(i+1),c=get(i+2);
  if(Math.min(distances[a],distances[b],distances[c])<=1180)kept.push(a,b,c);
 }
 mesh.setIndex(kept);mesh.clearGroups();v.needsUpdate=true;mesh.computeVertexNormals();
 mesh.computeBoundingBox();mesh.computeBoundingSphere();bank.geometry=mesh;
}
/** The Ranch ridge is the fixed profile. Beyond the near-road buffer the
 * one narrow connector now rolls into the Tea ground rather than ending on
 * its cut plane. Toe positions and heights are sampled on the existing Tea
 * hillside in connector-local metres (distance, run, elevation). */
const toeProfile=[
 [215,121,233],[270,142,200],[300,171,192],[335,225,179],[375,296,154],
 [420,356,136],[470,412,101],[520,476,101],[580,479,100],[650,468,93],
 [730,425,72],[820,393,58],[920,385,46],[1040,370,6],[1180,348,-41],
 [1340,311,-59],[1520,267,-86],[1730,214,-107],[1960,174,-107],
 [2220,121,-16],
] as const;

function teaBank(group:T.Object3D){
 const obj=group.getObjectByName('ranch_to_tea_graded_bank_1');
 if(!(obj instanceof T.Mesh)||!integration)return;
 const geom=obj.geometry.clone(),pos=geom.getAttribute('position');
 // Exporter lays out station rows with the same survey columns in each row.
 const cols=43;
 if(pos.count!==58*cols||!geom.index){geom.dispose();return;}
 const joint=integration.joints[0],h=joint.first.heading,c=Math.cos(h),s=Math.sin(h);
 const x0=joint.first.x,z0=joint.start;
 const world=new T.Vector3(),crest=new T.Vector3();
 const inv=obj.matrixWorld.clone().invert();
 const shade=new T.Color();
 const fixed:number[]=[];
 const colors=new Float32Array(pos.count*3);
 const col=(v:T.Vector3)=>-(v.x-x0)*c-(v.z-z0)*s;
 const station=(v:T.Vector3)=>-(v.x-x0)*s+(v.z-z0)*c;
 for(let i=0;i<pos.count;i++){
  world.fromBufferAttribute(pos,i).applyMatrix4(obj.matrixWorld);
  const row=Math.floor(i/cols),j=i%cols;
  crest.fromBufferAttribute(pos,cols+j).applyMatrix4(obj.matrixWorld);
  const d=col(crest),l=station(world);
  const fade=T.MathUtils.smoothstep(d,215,360)*(1-T.MathUtils.smoothstep(d,1770,2220));
  if(row<2||fade<1e-5){colors.set([1,1,1],i*3);fixed.push(i);continue;}
  const next=toeProfile.findIndex(([x])=>x>d);
  const a=toeProfile[Math.max(0,next-1)],b=toeProfile[next];
  const blend=T.MathUtils.clamp((d-a[0])/(b[0]-a[0]),0,1);
  const length=T.MathUtils.lerp(a[1],b[1],blend);
  const foot=T.MathUtils.lerp(a[2],b[2],blend);
  const t=T.MathUtils.clamp(l/120,0,1);
  const skirt=t*(1.18-.18*t);
  const shift=(length-120)*skirt*fade;
  // Two shallow breaks in the apron create distinct shoulders, without
  // disturbing the original Ridge skyline or leaving a vertical skirt.
  const shoulder=(14*Math.sin(d*.014+t*4.2)+8*Math.sin(d*.029+1.5*t))*Math.sin(Math.PI*t)**2;
  const roll=foot+(crest.y-foot)*Math.pow(1-t,2.8)+shoulder;
  world.set(world.x-shift*s,T.MathUtils.lerp(world.y,roll,fade),world.z+shift*c);
  world.applyMatrix4(inv);pos.setXYZ(i,world.x,world.y,world.z);
  const stratum=.58+.42*Math.sin(world.y*.032+d*.005+2*Math.sin(d*.008))**2;
  const stone=Math.sin(Math.PI*t)**1.15*stratum;
  const sun=fade*Math.sin(Math.PI*t)**.65;
  shade.setRGB(1+sun*.52+fade*stone*.42,1+sun*.62+fade*stone*.11,1+sun*.37+fade*stone*.35);
  shade.toArray(colors,i*3);
 }
 geom.setAttribute('color',new T.BufferAttribute(colors,3));
 pos.needsUpdate=true;geom.computeVertexNormals();
 const n=geom.getAttribute('normal'),oldN=obj.geometry.getAttribute('normal');
 if(oldN)for(const i of fixed)n.setXYZ(i,oldN.getX(i),oldN.getY(i),oldN.getZ(i));
 n.needsUpdate=true;geom.computeBoundingBox();geom.computeBoundingSphere();
 if(Array.isArray(obj.material)){geom.dispose();return;}
 const mat=obj.material.clone();mat.vertexColors=true;
 obj.geometry=geom;obj.material=mat;
}
