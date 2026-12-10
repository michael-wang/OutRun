import * as T from 'three';
import {h3GroundProbe} from './wr-h3-ground-bake';

/** Turn existing post-bridge massing into a small hillside maintenance
 * hamlet. No new house placement, road asset, collision or bridge motion. */
export function mountAp03Crest(crest:T.Object3D){
 let roofs:T.Mesh|undefined, houses:T.Mesh|undefined;
 crest.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  const n=String(o.userData.name??o.name).replaceAll('_',' ');
  if(n==='Ridge village dark russet roofs')roofs=o;
  if(n==='Ridge village massing')houses=o;

 });
 const land=crest.getObjectByName("Terrain");
 if(!roofs||!houses||!land)return;
 const named=roofs, walls=houses, soil=land;
 function parts(o:T.Mesh){
  const g=o.geometry,p=g.getAttribute('position'),ix=g.index;
  const n=ix?.count??p.count;
  const leader=Array.from({length:p.count},(_,i)=>i);const keys=new Map<string,number>();
  const corners=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i));
  function find(i:number):number{let v=i;while(leader[v]!==v)v=leader[v];return v;}
  function join(a:number,b:number){const x=find(a),y=find(b);if(x!==y)leader[y]=x;}
  for(const [i,v] of corners.entries()){
   const key=v.toArray().map(x=>x.toFixed(4)).join('|'),ref=keys.get(key);
   if(ref!==undefined)join(i,ref);else keys.set(key,i);
  }
  const get=(i:number)=>ix?ix.getX(i):i;
  for(let i=0;i+2<n;i+=3){join(get(i),get(i+1));join(get(i),get(i+2));}
  const blobs=new Map<number,{box:T.Box3;members:number[]}>();
  for(const [i,v] of corners.entries()){
   const root=find(i),b=blobs.get(root)??{box:new T.Box3(),members:[]};b.box.expandByPoint(v);b.members.push(i);blobs.set(root,b);
  }
  return [...blobs.values()].sort((a,b)=>a.box.min.z-b.box.min.z);
 }
 if(Array.isArray(named.material)||Array.isArray(walls.material))return;
 if(!(named.material instanceof T.MeshStandardMaterial)||!(walls.material instanceof T.MeshStandardMaterial))return;
 const roofTone=[0x6c5044,0x555d58,0x795747,0x775c48,0x64665a];
 const warmTone=[0xafaa96,0xb0a696,0xc2b197,0xaab0a2];
 function materialWidths(o:T.Mesh,shades:number[]){
  const old=o.material as T.MeshStandardMaterial, m=old.clone(), pos=o.geometry.attributes.position;
  const col=new Float32Array(pos.count*3);let i=0;
  for(const {members} of parts(o)){
   const tint=new T.Color(shades[i%shades.length]);
   for(const j of members)tint.toArray(col,j*3);i++;
  }
  o.geometry.setAttribute('color',new T.BufferAttribute(col,3));m.color.setHex(0xffffff);
  m.vertexColors=true;m.roughness=.95;o.material=m;
 }
 materialWidths(named,roofTone);materialWidths(walls,warmTone);
 crest.updateWorldMatrix(true,true);
 const bodies=parts(walls).filter(r=>{const d=r.box.getSize(new T.Vector3());return d.x>2&&d.y>1.5&&d.z>2;}).slice(0,5);
 const mats=new T.MeshStandardMaterial({color:0xffffff,roughness:.95});
 const box=new T.BoxGeometry(1,1,1);
 const trim=new T.InstancedMesh(box,mats,bodies.length*10+8);
 const move=new T.Object3D(),c=new T.Color(),center=new T.Vector3(),sz=new T.Vector3();
 let a=0;
 function cube(x:number,y:number,z:number,width:number,h:number,long:number,hex:number){
  move.position.set(x,y,z);move.scale.set(width,h,long);move.rotation.set(0,0,0);move.updateMatrix();
  trim.setMatrixAt(a,move.matrix);trim.setColorAt(a++,c.setHex(hex));
 }
 for(const [i,{box:b}] of bodies.entries()){
  b.getCenter(center);b.getSize(sz);
  const sx=b.max.x+.015,z=center.z;
  const brown=i%2===0?0x4c493d:0x5a5343;
  cube(sx,b.max.y-.15,z,.14,.24,sz.z+.25,brown);
  cube(sx,b.min.y+.29,z,.095,.38,sz.z*.9,0x747267);
  for(const u of [-.29,.22]){
   const w=Math.min(1.10,sz.z*.21),p=z+sz.z*u;
   cube(sx+.034,b.min.y+sz.y*.54,p,.073,sz.y*.38,w,0x505548);
   cube(sx+.080,b.min.y+sz.y*.54,p,.031,sz.y*.30,w*.77,0x737e70);
  }
  cube(sx+.055,b.min.y+sz.y*.29,z+sz.z*.015,.071,sz.y*.57,Math.min(.85,sz.z*.2),0x625649);
 }
 trim.count=a;trim.name='AP03 | eaves, limestone skirts and timber screens';crest.add(trim);
  // Low planted pockets wrap the old plinths into the hill. No tall
  // screening or race-like road. The footpath follows actual terrain.
  crest.updateWorldMatrix(true,true);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0)),w=new T.Vector3();
  const soilMeshes:T.Mesh[]=[];
  soil.traverse(o=>{if(o instanceof T.Mesh)soilMeshes.push(o);});
  const cast=(r:T.Raycaster)=>{
   const hit=r.intersectObject(soil,true)[0];
   return hit?crest.worldToLocal(hit.point).y:undefined;
  };
  const lookup=h3GroundProbe('ap03Crest',soilMeshes,Infinity,cast);
  function ground(x:number,z:number){
   ray.ray.origin.copy(crest.localToWorld(w.set(x,520,z)));
   return lookup(ray)??NaN;
  }
  const ps:number[]=[],cs:number[]=[],ix:number[]=[];
  for(const {box:b} of bodies.slice(0,3)){
   const front=b.max.x+1.03,z0=b.min.z-1.65;
   let prev=-1;
   for(let j=0;j<=13;j++){
    const f=j/13,z=z0+((b.max.z-b.min.z)+3.30)*f;
    const x=front+Math.sin(f*Math.PI)*1.30;
    const y=ground(x,z),width=.70+Math.sin(f*Math.PI)*.43;
    const yl=ground(x-width,z),yr=ground(x+width,z);
    if(!Number.isFinite(y)||!Number.isFinite(yl)||!Number.isFinite(yr)||
       Math.max(Math.abs(y-yl),Math.abs(y-yr))>1.08||y>b.max.y-1.1){prev=-1;continue;}
    const k=ps.length/3;
    ps.push(x-width,yl+.027,z,x,y+.032,z,x+width,yr+.027,z);
    for(const shade of [0x87765b,0xa3977d,0x8f805f]){c.setHex(shade);cs.push(c.r,c.g,c.b);}
    if(prev>=0)for(let a=0;a<2;a++)ix.push(prev+a,k+a,prev+a+1,k+a,k+a+1,prev+a+1);
    prev=k;
   }
  }
  if(ix.length){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));
   g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(ix);g.computeVertexNormals();
   const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
   m.name='AP03 | narrow paths following the maintenance hamlet ground';crest.add(m);
  }
}
