import * as T from 'three';
import {bypassAt,FINISH,halfForSide,point,sample} from './canyon-road';
const name='Valley_right_graded_banks_and_main_road_bed_4';
const start=3407,end=3613;
const smooth=T.MathUtils.smoothstep;
const steps=Array.from({length:14},(_,i)=>{const u=i/13;return [u,Math.sin(u*2.08)-.98*smooth(u,.74,1)] as const;});

export function mountTeaRimContinuation(world:T.Group,signal:AbortSignal){
 signal.throwIfAborted();
 const source=world.getObjectByName('Wild Ridge ford')?.getObjectByName(name);
 if(!(source instanceof T.Mesh)||!(source.material instanceof T.MeshStandardMaterial))throw Error('Missing Tea rim native source');
 world.updateWorldMatrix(true,true);
 const g=source.geometry,ix=g.index,p=g.getAttribute('position'),n=g.getAttribute('normal'),tex=g.getAttribute('uv'),rgb=g.getAttribute('color');
 if(!p||!n||((ix?.count??p.count)/3<5010))throw Error('Tea rim geometry does not match inspected native mesh');
 const verts=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(source.matrixWorld));
 // The Ford gully can subdivide the same material primitive far away.
 // Fingerprint the actually observed Tea vertices rather than all Ford faces.
 const anchors=[[-742.8384,206.4303,3415],[-729.3962,222.5836,3465],[-741.20965,235.02645,3527],
  [-745.54763,238.70291,3553],[-748.62060,241.17923,3577],[-751.39251,242.73747,3601]];
 const diagnostic=anchors.map(a=>{
  const least=verts.reduce((best,v)=>{const d=Math.hypot(v.x-a[0],v.y-a[1],v.z-a[2]);return d<best.d?{d,v:v.toArray()}:best;},{d:Infinity,v:[] as number[]});
  return [a,least.d,least.v] as const;
 });
 // South rows are already graded by the approved transition; keep those exact live endpoints.
 if(diagnostic.slice(-2).some(d=>d[1]>.025))
  throw Error('Tea rim local shape fingerprint changed '+JSON.stringify(diagnostic));
 const edges=new Map<string,{a:number;b:number;count:number}>();
 const key=(v:T.Vector3)=>[v.x,v.y,v.z].map(x=>Math.round(10000*x)).join(':');
 const at=(i:number)=>ix?.getX(i)??i;
 for(let i=0;i<(ix?.count??p.count);i+=3)for(let j=0;j<3;j++){
  const a=at(i+j),b=at(i+(j+1)%3),k=[key(verts[a]),key(verts[b])].sort().join('|');
  const edge=edges.get(k);if(edge)edge.count++;else edges.set(k,{a,b,count:1});
 }
 const candidates=new Map<number,number>();
 for(const {a,b,count} of edges.values()){
  if(count!==1||Math.abs(verts[a].z-verts[b].z)>6.05)continue;
  for(const i of [a,b]){
   const {x,y,z}=verts[i];if(x< -779||x> -704||y<155||z<start-.02||z>end+.02)continue;
   const j=Math.round(z),e=candidates.get(j);
   if(e===undefined||verts[e].x>x)candidates.set(j,i);
  }
 }
 const rim=[...candidates.entries()].sort((a,b)=>a[0]-b[0]).map(r=>r[1]);
 if(rim.length<90||Math.abs(verts[rim[0]].z-start)>2.01||Math.abs(verts[rim.at(-1)!].z-end)>2.01||
  rim.some((i,k)=>k>0&&verts[i].z-verts[rim[k-1]].z>4.05))throw Error('Tea rim did not form a continuous native boundary');
 const road:Array<[number,number,number]>=[], r0=verts[rim[0]],r1=verts[rim.at(-1)!];
 for(let s=0;s<=FINISH;s+=4){
  const q=sample(s);if(q.z<start-100||q.z>end+100)continue;
  const [l,,lz]=point(s,-halfForSide(q,-1)-q.shoulder),[r,,rz]=point(s,halfForSide(q,1)+q.shoulder);
  road.push([Math.min(l,r),Math.min(lz,rz),28],[Math.max(l,r),Math.max(lz,rz),28]);
 }
 for(let z=start-35;z<=end+35;z+=3){for(const u of [-7.9,7.9]){const p=bypassAt(z,u);road.push([p.x,p.z,22]);}}
 const normalMatrix=new T.Matrix3().getNormalMatrix(source.matrixWorld);
 const pos:number[]=[],uv:number[]=[],colors:number[]=[],baseNorm:number[]=[],index:number[]=[];
 const inv=new T.Matrix4().copy(world.matrixWorld).invert(),oriented=new T.Matrix3().getNormalMatrix(inv);
 for(const [j,i] of rim.entries()){
  const v=verts[i],fade=smooth(v.z,r0.z,r0.z+30)*(1-smooth(v.z,r1.z-41,r1.z));
  const long=(v.z-r0.z)/(r1.z-r0.z),width=(47+11*Math.sin(long*4.1)+3*Math.sin(long*15.)) *fade;

  for(const [k,[along,dx]] of steps.entries()){
   const x=v.x-width*dx,y=v.y+fade*(96*(.095*along-Math.pow(along,1.76)) + 2.9*Math.sin(long*15+along*1.7)*along),z=v.z+fade*along*(9*Math.sin(long*5.9)-3);
   if(road.some(([a,b,r])=>Math.hypot(a-x,b-z)<r))throw Error('Tea rim extension entered road protection');
   const q=new T.Vector3(x,y,z).applyMatrix4(inv);pos.push(q.x,q.y,q.z);
   const base=new T.Vector3().fromBufferAttribute(n,i).applyMatrix3(normalMatrix).applyMatrix3(oriented).normalize();
   baseNorm.push(base.x,base.y,base.z);
   if(tex)uv.push(tex.getX(i)+along*.10,tex.getY(i)+along*.008);
   if(rgb){
    const tonal=1-along*.14+along*.055*Math.cos(long*47+along*9);
    colors.push(rgb.getX(i)*tonal,rgb.getY(i)*tonal,rgb.getZ(i)*tonal);
   }
   if(j&&k){
    const a=(j-1)*steps.length+k-1,b=j*steps.length+k-1;
    if(!(j===1&&k>0))index.push(a,a+1,b);
    if(!(j===rim.length-1&&k>0))index.push(a+1,b+1,b);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);
 if(tex)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(rgb)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 const normals=geo.getAttribute('normal');
 for(let j=0;j<rim.length;j++){const k=j*steps.length;normals.setXYZ(k,baseNorm[k*3],baseNorm[k*3+1],baseNorm[k*3+2]);}
 geo.computeBoundingBox();geo.computeBoundingSphere();
 const m=new T.Mesh(geo,source.material);
 m.name='Tea / continuous rounded slope beyond native termination';
 world.add(m);
 signal.addEventListener('abort',()=>{m.removeFromParent();geo.dispose();},{once:true});
 console.info('WR tea rim continuation '+JSON.stringify({rimRows:rim.length,triangles:index.length/3,start:r0.toArray(),end:r1.toArray()}));
}
