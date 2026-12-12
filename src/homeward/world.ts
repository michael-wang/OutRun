import * as T from 'three';
import {kites} from './kites';
import {reflectionLayer} from './shower';
import {Kit,onRoad,type Label} from './kit';
import {checkpoints,finish,opening,point,sample,turns} from './route';
import {lanes,guard,rim,access,canopy,cycleway,bikeway,cycleWidth,crossingOpen,urbano} from './network';

const base='/test-results/evidence/homeward-greybox/data/';
const box=new T.BoxGeometry(1,1,1);
const flag=new T.BufferGeometry();
flag.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));flag.computeVertexNormals();
const solids=[box,new T.CylinderGeometry(.5,.5,1,9),new T.IcosahedronGeometry(.52,1),new T.ConeGeometry(.5,1,9),flag,box,new T.IcosahedronGeometry(.56,0)];
// Small light boxes share one unlit instance batch per tile.
const lit=new T.MeshBasicMaterial();
const clay=new T.MeshLambertMaterial(),sail=new T.MeshLambertMaterial({side:T.DoubleSide});
const surfaces=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const color=new T.Color(),position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4();
export function batches(parts:ArrayLike<number>){
 const root=new T.Group();
 const counts=solids.map(()=>0);
 for(let i=0;i<parts.length;i+=12)counts[parts[i]]++;
 const meshes=solids.map((g,i)=>{
  if(!counts[i])return;
  const m=new T.InstancedMesh(g,i===4?sail:i===5?lit:clay,counts[i]);
  m.castShadow=i!==5;m.receiveShadow=i!==5;
  m.layers.enable(reflectionLayer);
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
 const mesh=new T.Mesh(panel,m);mesh.position.set(a.x,a.y,a.z);mesh.scale.set(a.w,a.h,1);mesh.rotation.y=-a.angle;mesh.layers.enable(reflectionLayer);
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
 build(material=surfaces,uv?:number[]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(this.t);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;return mesh;
 }
}
function roadway(scene:T.Scene,asphalt:T.MeshLambertMaterial){
 const signs:Label[]=[],props:number[]=[];
 const root=new Kit(v=>props.push(...v),undefined,0,t=>signs.push(t));
 for(let lo=-80;lo<finish+120;lo+=400){
  const surface=new Surface(),wet=new Surface(),uv:number[]=[];
  for(let s=lo;s<Math.min(finish+120,lo+400);s+=4){
   const e=s+4;
   const deck=opening(s),town=urbano(s),node=crossingOpen(s);
   const from=lanes(s),to=lanes(e),r=from.edge,q=to.edge;
   const under=s>2524&&s<2552||s>=12960&&s<13230||s>=3896&&s<3920;
   const shade=under?.53:1;
   const strip=(a:number,b:number,c:number,d:number,y:number,col:number,dim=shade,z=y)=>{
    const paved=s>=12000&&(col===0x535960||col===0x666868||col===0x666970);
    if(paved)uv.push(s,a,s,b,e,c,e,d);
    (paved?wet:surface).strip(point(s,a,y),point(s,b,z),point(e,c,y),point(e,d,z),col,dim);
   };
   const line=(d:number,f:number,w:number,c:number,y=.028)=>strip(d-w,d+w,f-w,f+w,y,c);
   const tree=canopy(s);
   if(tree>0){
    // Sample in world metres and share corner colours. No shadow maps are needed on touch devices.
    const width=42,base=surface.p.length/3;
    for(let z=0;z<=8;z++)for(let j=0;j<=width;j++){
     const x=(j/width*2-1)*r,u=s+z/2;
     const a=Math.sin(u*.54+x*1.1)+Math.cos(u*1.24-x*.5)+.86*Math.cos(u*2.6+x*1.8)+.7*Math.sin(u*.9+x*3.6);
     surface.v(point(u,x),0x535960,1-tree*(.245+.21*Math.tanh(a)));
     if(j===width||z===8)continue;
     const i=base+z*(width+1)+j;
     surface.t.push(i,i+1,i+width+1,i+width+1,i+1,i+width+2);
    }
   }else strip(-r,r,-q,q,0,0x535960);
   for(const d of [-4.8,0,4.8]){
    const outside=from.branch&&d*from.branch.side>4;
    if(node||outside&&from.t>.99)continue;
    if(s%12===0||outside&&from.t>.24)line(d+from.shift,d+to.shift,.087,0xfff8db);
   }
   for(const side of [-1,1]){
    const v=(a:number,b:number,c:number,d:number,y:number,col:number,z=y)=>strip(side*a,side*b,side*c,side*d,y,col,shade,z);
    const ramp=access(s,side),next=access(e,side);
    const mouth=ramp!==undefined&&next!==undefined;
    const stop=side>0&&s>=836&&s<1012;
    const service=side>0&&s>=14616&&s<14744;
    const school=side>0&&s>=bikeway.start&&s<bikeway.end;
    const shoulder=r-1.6,target=q-1.6;
    v(shoulder,r,target,q,.005,0x666868);
    if(!node&&!service&&(!mouth||from.t>.42)){
     line((shoulder-.12)*side,(target-.12)*side,.087,side<0?0xffb740:0xfffce2,.038);
    }
    v(r,r,q,q,-.44,0x989688,0);
    if(town||school){
     const width=side<0?(s<2112?16.8:14.1):school?cycleway(s)+2:16.2;
     const end=school?cycleway(e)+2:width;
     v(r,width,q,end,-.05,0xc4bca9);
     v(width,width,end,end,-.05,0x988c7b,-2.66);
     if(school){
      const a=cycleWidth(s),b=cycleWidth(e);
      v(width-.61-2.76*a,width-.61,end-.61-2.76*b,end-.61,.014,0x588e85);
      if(a>.18)line(width-.66-2.66*a,end-.66-2.66*b,.073,0xe1e3c7);
     }
    }else if(!deck&&s<finish+120)v(r,r+3,q,q+3,-.06,0xa39d81,-.73);
    if(mouth){
     const w=2.37;
     v(ramp-w,ramp-w,next-w,next-w,-1.12,0x8c8376,.015);
     v(ramp+w,ramp+w,next+w,next+w,-1.12,0x8c8376,.015);
     v(ramp-w,ramp+w,next-w,next+w,.016,0x626970);
     if(from.t>.54&&!node){
      line((ramp-w+.15)*side,(next-w+.15)*side,.071,0xe9e3cd);
      line((ramp+w-.15)*side,(next+w-.15)*side,.071,0xf3eace);
      if(s%16===0&&from.t<.995)v(shoulder+.32,ramp-w-.24,target+.32,next-w-.24,.046,0xeae5ce);
     }
     if(from.t>.8&&!node&&s%20===0&&!guard(s,side)){
      const a=onRoad(root,s,side*(r+.26));
      a.pole(0xe79544,0,.42,0,.135,.82);
      a.pole(0xfff5d4,0,.63,0,.142,.16);
     }
    }
    if(stop){
     const w=(u:number)=>14.9+3.85*(T.MathUtils.smoothstep(u,836,899)-T.MathUtils.smoothstep(u,949,1012));
     v(14.8,w(s),14.8,w(e),.017,0x737371);
     if(s%8===0)line(15,15,.09,0xffd458,.045);
    }
    if(node){
     v(r,side>0?21:16,q,side>0?21:16,.024,0x666970);
    }
    if(guard(s,side)){
     const rail=r+.1,rail2=q+.1,h=deck?.31:.53;
     v(rail,rail,rail2,rail2,.03,deck?0x898987:0xa3a8a4,h);
     v(rail,rail,rail2,rail2,deck?.87:.53,deck?0xc24834:0xd5d2bd,deck?1:.71);
     v(rail,rail+.28,rail2,rail2+.28,deck?1:.71,0xeee0c8);
     if(s%12===0){
      const post=onRoad(root,s,rail*side);
      post.box(0x746858,0,.52,0,.13,.96,.15);
      if(s%36===0)post.box(0xf0ca5b,0,1.04,0,.21,.27,.17);
     }
    }else if(!node&&!mouth&&!service&&!deck&&s<finish){
     v(r,r+.26,q,q+.26,.016,0xddd8c5,.124);
    }
   }
   if(Math.abs(s-finish)<4||s===0||checkpoints.some(d=>Math.abs(d-s)<2)){
    const w=r-1.6;
    for(let i=0;i<30;i++)strip(-w+i*w/15,-w+(i+1)*w/15,-w+i*w/15,-w+(i+1)*w/15,.055,i%2?0xfaf5d8:0x38404b);
   }
  }
  scene.add(surface.build());
  if(uv.length)scene.add(wet.build(asphalt,uv));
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
   const station=s+j*len*.122;
   const a=onRoad(root,station,side*(rim(station)+.93),0,-.19*side);
   a.box(0x63655d,0,1.3,0,.16,2.6,.15);
   a.box(0xfac044,0,2.24,0,1.74,1.65,.1);
   for(const v of [-1,1])a.beam(0x2b3234,a.at(side*.38,2.24+.63*v,.086),a.at(-side*.38,2.24,.086),.26,.07);
  }
 }
 for(const [s,msg] of [[6840,'連續急彎'],[7335,'右髮夾彎'],[9040,'右急彎　↱'],[10460,'右急彎　↱'],[11840,'下坡急彎'],[13530,'左急彎　↰'],[18480,'右急彎　↱'],[19030,'連續左彎'],[19450,'左髮夾彎']] as const){
  const a=onRoad(root,s,rim(s)+2.91);
  a.box(0x526463,0,2.02,0,.15,4.02,.18);a.sign(msg,0xa04024,0,4.34,.18,6.9,1.75);
 }
 scene.add(batches(props));for(const a of signs)scene.add(label(a));
}
interface Tile{key:string;x:number;z:number;count:number}
interface Atlas{tiles:Tile[];labels:Label[];river:number[][];rotors:number[][];anchors:number[]}
function turbines(scene:T.Scene,rotors:number[][]){
 const hubs=rotors.map(([x,y,z,angle,r])=>{
  const frame=new T.Group();frame.position.set(x,y,z);frame.rotation.y=-angle;
  const hub=model(k=>{
   k.orb(0xf5efdd,0,0,0,5.8,5.8,5.8);
   for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    const pt=(v:number)=>k.at(-r*Math.sin(a)*v,r*Math.cos(a)*v,.6*v);
    k.beam(0xf4f3e8,pt(0),pt(.43),2.7,1.32);
    k.beam(0xfbfbf2,pt(.42),pt(.91),1.75,.8);
    k.beam(0xef633c,pt(.9),pt(1),1.32,.66);
   }
  });
  frame.add(hub);scene.add(frame);return hub;
 });
 return (elapsed:number)=>hubs.forEach((hub,i)=>{hub.rotation.z=1.44*i-elapsed*(.81+.043*i)});
}
async function load(file:string){
 const r=await fetch(base+file,{cache:'no-store'});
 if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('找不到灰模資料 '+file+'，請先執行 node scripts/homeward/bake.mjs');
 return r;
}
async function binary(name:string){return new Float32Array(await (await load(name+'.bin')).arrayBuffer())}
export async function world(scene:T.Scene,asphalt:T.MeshLambertMaterial){
 const [atlas,raw,far]=await Promise.all([load('atlas.json').then(r=>r.json() as Promise<Atlas>),binary('land'),binary('far')]);
 const wind=turbines(scene,atlas.rotors),festival=kites(scene,atlas.anchors);
 const skyline=batches(far);skyline.traverse(m=>m.layers.disable(reflectionLayer));
 scene.add(skyline);roadway(scene,asphalt);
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
  update(s:number,elapsed:number){
   wind(elapsed);festival(elapsed,s);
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
