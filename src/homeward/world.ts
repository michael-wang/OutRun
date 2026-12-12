import * as T from 'three';
import {Kit,onRoad,type Label} from './kit';
import {checkpoints,finish,half,opening,point,sample,turns} from './route';
import {promenade} from './places';

const base='/test-results/evidence/homeward-greybox/data/';
const box=new T.BoxGeometry(1,1,1);
const flag=new T.BufferGeometry();
flag.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));flag.computeVertexNormals();
const solids=[box,new T.CylinderGeometry(.5,.5,1,9),new T.IcosahedronGeometry(.52,1),new T.ConeGeometry(.5,1,9),flag];
const clay=new T.MeshLambertMaterial(),sail=new T.MeshLambertMaterial({side:T.DoubleSide});
const surfaces=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const color=new T.Color(),position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4();
export function batches(parts:ArrayLike<number>){
 const root=new T.Group();
 const counts=solids.map(()=>0);
 for(let i=0;i<parts.length;i+=12)counts[parts[i]]++;
 const meshes=solids.map((g,i)=>{
  if(!counts[i])return;
  const m=new T.InstancedMesh(g,i===4?sail:clay,counts[i]);
  m.castShadow=true;m.receiveShadow=true;
  root.add(m);counts[i]=0;return m;
 });
 for(let i=0;i<parts.length;i+=12){
  const id=parts[i],m=meshes[id]!,j=counts[id]++;
  position.fromArray(parts,i+2);scale.fromArray(parts,i+5);rotation.fromArray(parts,i+8);
  m.setMatrixAt(j,matrix.compose(position,rotation,scale));m.setColorAt(j,color.setHex(parts[i+1]));
 }
 return root;
}
export function model(draw:(k:Kit)=>void){
 const parts:number[]=[];draw(new Kit(v=>parts.push(...v)));return batches(parts);
}
const faces=new Map<string,T.MeshBasicMaterial>();
const panel=new T.PlaneGeometry(1,1);
function label(a:Label){
 const vertical=a.h>a.w,key=a.text+a.color+vertical;
 let m=faces.get(key);
 if(!m){
  const c=document.createElement('canvas');c.width=vertical?112:512;c.height=vertical?440:112;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle='#'+a.color.toString(16).padStart(6,'0');ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#fff3d9';ctx.lineWidth=4;ctx.strokeRect(6,6,c.width-12,c.height-12);
  ctx.fillStyle='#fff8e6';ctx.font='bold 72px "Microsoft JhengHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  if(vertical)[...a.text].forEach((v,i)=>ctx.fillText(v,56,14+(i+.5)*412/a.text.length,91));
  else ctx.fillText(a.text,256,60,470);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  m=new T.MeshBasicMaterial({map});faces.set(key,m);
 }
 const mesh=new T.Mesh(panel,m);mesh.position.set(a.x,a.y,a.z);mesh.scale.set(a.w,a.h,1);mesh.rotation.y=-a.angle;
 return mesh;
}
class Surface{
 p:number[]=[];c:number[]=[];t:number[]=[];
 v(v:T.Vector3,col:number,m=1){
  this.p.push(v.x,v.y,v.z);color.setHex(col);this.c.push(color.r*m,color.g*m,color.b*m);
 }
 strip(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,col:number,m=1){
  const i=this.p.length/3;
  this.v(a,col,m);this.v(b,col,m);this.v(c,col,m);this.v(d,col,m);
  this.t.push(i,i+1,i+2,i+2,i+1,i+3);
 }
 build(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  g.setIndex(this.t);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,surfaces);mesh.receiveShadow=true;return mesh;
 }
}
function roadway(scene:T.Scene){
 const signs:Label[]=[],props:number[]=[];
 const root=new Kit(v=>props.push(...v),undefined,0,t=>signs.push(t));
 for(let lo=-80;lo<finish+120;lo+=400){
  const surface=new Surface();
  for(let s=lo;s<Math.min(finish+120,lo+400);s+=4){
   const e=s+4;
   const town=s>=promenade[0]&&s<=promenade[1],bay=s>=880&&s<=963;
   const deck=opening(s);
   const shade=s>2524&&s<2552||s>=12960&&s<13230||s>=3896&&s<3920?.53:1;
   const band=(d:number,f:number,y:number,c:number,z=y,dim=shade)=>{
    surface.strip(point(s,d,y),point(s,f,z),point(e,d,y),point(e,f,z),c,dim);
   };
   band(-9.6,9.6,0,0x535960);
   for(const d of [-4.8,0,4.8])if(s%12===0)band(d-.083,d+.083,.024,0xfff8db);
   for(const side of [-1,1]){
    const b=side===1&&bay;
    band(9.6*side,half*side,0,0x666868);
    band(9.38*side,9.56*side,.023,side===-1?0xffb740:0xfffce2);
    band(half*side,half*side,-.44,0x989688,0);
    if(s>270&&s<2000&&side<0){
     band(-11.2,-16.8,-.08,0xc8b99e);
     band(-16.8,-16.8,-.08,0xa19384,-2.1);
    }
    if(town&&side>0){
     band(11.2,19.4,-.01,0xa8a296);
     if(b)band(11.2,16.4,.012,0x77746d);
     band(19.4,22.4,.02,0x5f938c);
     band(22.4,24,.02,0xa8a296);
    }
    if(!deck&&!town&&s<finish)band(half*side,14*side,-.06,0xa39d81,-.67);
    if(s<finish+76){
     const rail=11.3*side,h=deck?.31:.54,quay=s>2840&&s<3420&&side<0;
     band(rail,rail,.03,deck?0x898987:0xa3a8a4,h);
     band(rail,rail,deck?.87:.54,deck?0xc24834:0xd5d2bd,deck?1:quay?.57:.75);
     band(rail,rail+.28*side,deck?1:.75,0xeee0c8);
     if(s%12===0){
      const post=onRoad(root,s,rail);
      post.box(0x746858,0,.52,0,.13,.96,.15);
      if(s%36===0)post.box(0xf0ca5b,0,1.04,0,.21,.27,.17);
     }
    }
   }
   if(Math.abs(s-finish)<4||s===0||checkpoints.some(d=>Math.abs(d-s)<2)){
    for(let i=0;i<30;i++)band(-9.6+i*.64,-9.6+(i+1)*.64,.042,i%2?0xfaf5d8:0x38404b);
   }
  }
  scene.add(surface.build());
 }
 for(const s of [...checkpoints,finish]){
  const a=onRoad(root,s),last=s===finish;
  for(const t of [-1,1])a.box(0x20565b,t*12.15,4.6,0,.72,9.2,.95);
  a.box(last?0xb63d32:0x176352,0,8.3,0,25,2.18,1.22);
  a.sign(last?'白燈港　FINISH':'通過點　'+(checkpoints.indexOf(s)+1),last?0xb63d32:0x176352,0,8.31,.63,10,2.08);
 }
 for(const [s,len,deg] of turns){
  if(Math.abs(deg)/len<.185)continue;
  const side=deg>0?-1:1;
  for(let j=-1;j<=3;j++){
   const a=onRoad(root,s+j*len*.122,side*11.97,0,-.19*side);
   a.box(0x63655d,0,1.3,0,.16,2.6,.15);
   a.box(0xfac044,0,2.24,0,1.74,1.65,.1);
   for(const v of [-1,1])a.beam(0x2b3234,a.at(side*.38,2.24+.63*v,.086),a.at(-side*.38,2.24,.086),.26,.07);
  }
 }
 for(const [s,msg] of [[6840,'連續急彎'],[7335,'右髮夾彎'],[9040,'右急彎　↱'],[10460,'右急彎　↱'],[11840,'下坡急彎'],[13530,'左急彎　↰'],[18480,'右急彎　↱'],[19030,'連續左彎'],[19450,'左髮夾彎']] as const){
  const a=onRoad(root,s,12.75);
  a.box(0x526463,0,2.02,0,.15,4.02,.18);a.sign(msg,0xa04024,0,4.34,.18,6.9,1.75);
 }
 scene.add(batches(props));for(const a of signs)scene.add(label(a));
}
interface Tile{key:string;x:number;z:number;count:number}
interface Atlas{tiles:Tile[];labels:Label[];river:number[][]}
async function load(file:string){
 const r=await fetch(base+file,{cache:'no-store'});
 if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('找不到灰模資料 '+file+'，請先執行 node scripts/homeward/bake.mjs');
 return r;
}
async function binary(name:string){return new Float32Array(await (await load(name+'.bin')).arrayBuffer())}
export async function world(scene:T.Scene){
 const [atlas,raw,far]=await Promise.all([load('atlas.json').then(r=>r.json() as Promise<Atlas>),binary('land'),binary('far')]);
 scene.add(batches(far));roadway(scene);
 const river=new Surface();
 for(let j=1;j<atlas.river.length;j++){
  const [x,y,z,w]=atlas.river[j-1],[u,v,k,r]=atlas.river[j];
  river.strip(new T.Vector3(x,y,z+w),new T.Vector3(x,y,z-w),new T.Vector3(u,v,k+r),new T.Vector3(u,v,k-r),0x4f9b98);
 }
 scene.add(river.build());
 for(let i=0;i<raw.length;){
  const nv=raw[i++],ni=raw[i++],a=new Surface();
  for(let j=0;j<nv;j++,i+=4)a.v(position.fromArray(raw,i),raw[i+3]);
  a.t=Array.from(raw.subarray(i,i+ni));i+=ni;
  scene.add(a.build());
 }
 const live=new Map<string,T.Group>(),loading=new Map<string,Promise<void>>();
 let failures=0;
 const dist=(t:Tile,p:T.Vector3)=>Math.hypot(t.x-p.x,t.z-p.z);
 function request(t:Tile){
  if(live.has(t.key))return Promise.resolve();
  if(loading.has(t.key))return loading.get(t.key)!;
  const promise=binary(t.key).then(v=>{
   const g=batches(v);g.name=t.key;
   for(const a of atlas.labels)if(Math.abs(a.x-t.x)<=200&&Math.abs(a.z-t.z)<=200)g.add(label(a));
   scene.add(g);live.set(t.key,g);
  }).catch(e=>{failures++;throw e}).finally(()=>loading.delete(t.key));
  loading.set(t.key,promise);return promise;
 }
 let last=-1000;
 return {
  async ready(s:number){
   const p=point(s);
   await Promise.all(atlas.tiles.filter(t=>dist(t,p)<960).map(request));last=-1000;
  },
  update(s:number){
   if(Math.abs(s-last)<30)return;
   last=s;const p=point(s),ahead=point(s+410);
   for(const t of atlas.tiles){
    const d=dist(t,p),g=live.get(t.key);
    if(!g&&(d<840||dist(t,ahead)<890))void request(t).catch(console.error);
    if(g&&d>1480){
     g.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});g.removeFromParent();live.delete(t.key);
    }
   }
  },
  inspect:()=>({loaded:live.size,loading:loading.size,failures,keys:[...live.keys()]})
 };
}
