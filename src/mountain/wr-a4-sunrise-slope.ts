
import * as T from 'three';
import baked from './a4-sunrise-baked.json';
import {point,sample,stationAtZ} from './canyon-road';
const smooth=T.MathUtils.smoothstep;
const leave=stationAtZ(2099.4259028965193);
const grid=Array.from({length:106},(_,i)=>sample(leave-48+i*3.2));
const roadClear=(x:number,z:number)=>Math.min(...grid.map(r=>Math.hypot(r.x-x,r.z-z)-r.half-r.shoulder));
function softenBank(bank:T.Mesh){
 bank.updateWorldMatrix(true,false);
 const old=bank.geometry,g=old.clone(),p=g.getAttribute('position'),keep=new Uint8Array(p.count);
 const tmp=new T.Vector3(),inverse=bank.matrixWorld.clone().invert();
 let moved=0,clearMin=Infinity,lift=0;
 for(let i=0;i<p.count;i++){
  tmp.fromBufferAttribute(p,i).applyMatrix4(bank.matrixWorld);
  const {x,y,z}=tmp;
  if(x< -630||x> -385||z<2078||z>2211||y<278||y>331){keep[i]=1;continue;}
  const clear=roadClear(x,z);
  const envelope=smooth(x,-630,-574)*(1-smooth(x,-446,-385))*smooth(z,2078,2095)*(1-smooth(z,2161,2211))*smooth(clear,12,26);
  // Stay on the left receiver and round the scarp into two intersecting low ribs.
  const h=1.9*Math.exp(-(((x+506-.42*(z-2110))/20)**2))+1.4*Math.exp(-(((x+538+.21*(z-2120))/15)**2));
  const dy=envelope*(h+.46*Math.sin(.21*x+.096*z)+.22*Math.sin(.23*z-.31*x));
  if(Math.abs(dy)<.025){keep[i]=1;continue;}
  moved++;lift=Math.max(lift,dy);clearMin=Math.min(clearMin,clear);
  tmp.y+=dy;tmp.applyMatrix4(inverse);p.setXYZ(i,tmp.x,tmp.y,tmp.z);
 }
 if(moved){
  p.needsUpdate=true;g.computeVertexNormals();const a=old.getAttribute('normal'),b=g.getAttribute('normal');
  if(a)for(let i=0;i<b.count;i++)if(keep[i])b.setXYZ(i,a.getX(i),a.getY(i),a.getZ(i));
  g.computeBoundingBox();g.computeBoundingSphere();bank.geometry=g;
 }else g.dispose();
 const oldMat=bank.material;
 if(oldMat instanceof T.MeshStandardMaterial){
  const m=oldMat.clone(),prev=oldMat.onBeforeCompile;
  m.onBeforeCompile=function(shader,renderer){
   prev.call(this,shader,renderer);
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 a4BankP;');
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\na4BankP=(modelMatrix * vec4(transformed,1.)).xyz;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 a4BankP;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
    'float gate=smoothstep(-630.,-574.,a4BankP.x)*(1.-smoothstep(-446.,-385.,a4BankP.x))*smoothstep(2078.,2095.,a4BankP.z)*(1.-smoothstep(2161.,2211.,a4BankP.z));',
    'float oo=.5+.5*sin(a4BankP.x*.33 + a4BankP.z*.10 + .8*sin(a4BankP.z*.14));',
    'float bedding=.5+.5*sin(a4BankP.y*2.1 + a4BankP.x*.13 - a4BankP.z*.29 + 1.65*sin(a4BankP.x*.171+a4BankP.z*.067));',
    'vec3 rockTone=mix(vec3(.087,.096,.064),vec3(.158,.139,.087),bedding*.7+oo*.3);',
    'outgoingLight=mix(outgoingLight,mix(rockTone,outgoingLight,.30),.64*gate);',
    '#include <opaque_fragment>',
   ].join('\n'));
  };
  m.customProgramCacheKey=()=>oldMat.customProgramCacheKey()+' a4-bank-scarp-1';
  bank.material=m;
 }
 return {moved,clearMin:Math.round(clearMin*100)/100,lift:Math.round(lift*100)/100,material:bank.material instanceof T.MeshStandardMaterial};
}

export function dressA4SunriseSlope(world:T.Group,ranch:T.Object3D,joints:T.Object3D,ground:T.Mesh[]){
 const land=joints.getObjectByName('ranch_to_tea_graded_bank_-1');
 if(!(land instanceof T.Mesh))return;
 const bank=softenBank(land),receivers=[land,...ground.filter(o=>o!==land&&/Terrain|overgrown former/i.test(o.name))];
 world.updateMatrixWorld(true);
 const pool=new Map<string,T.InstancedMesh[]>();
 ranch.traverse(o=>{
  if(!(o instanceof T.InstancedMesh))return;
  const key=o.name; if(!/^D2 (library conifer|dwarf shrub|stratified slate)$/.test(key))return;
  const group=pool.get(key)??[];
  if(group.every(q=>q.geometry!==o.geometry))group.push(o);
  pool.set(key,group);
 });
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),n=new T.Vector3(),normal=new T.Matrix3();
 const seq=(()=>{let a=51127;return()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296)})();
 type Row={pos:T.Vector3,h:number,yaw:number,width:number};
 const rows={tree:[] as Row[],shrub:[] as Row[],slate:[] as Row[]};
 const rebuild=new URLSearchParams(location.search).get('a4BakeSunrise')==='1';
 if(rebuild){
 const footprint:{x:number;z:number;r:number}[]=[];
 const place=(kind:keyof typeof rows,s:number,u:number,h:number)=>{
  const [x,y,z]=point(s,u),clear=roadClear(x,z),r=kind==='tree'?Math.max(3.9,h*.34):kind==='shrub'?h*.8:h*1.15;
  if(clear<r+4.0||footprint.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+r))return;
  ray.set(new T.Vector3(x,y+38,z),down);ray.far=64;
  const hit=ray.intersectObjects(receivers,false).find(q=>{
   if(!q.face||q.point.y>y+23)return false;
   n.copy(q.face.normal).applyMatrix3(normal.getNormalMatrix(q.object.matrixWorld)).normalize();
   return Math.abs(n.y)>(kind==='tree'?.66:.50);
  });
  if(!hit||hit.point.y<y-18||roadClear(hit.point.x,hit.point.z)<r+4.0)return;
  footprint.push({x,z,r});
  rows[kind].push({pos:hit.point.clone().addScaledVector(down,kind==='tree'?.27:.13),h,yaw:seq()*6.28,width:.78+.35*seq()});
 };
 // Open on screen right. The uneven left groupings step back toward CP1.
 for(const [offset,grove,quota] of [[38,20,4],[84,34,5],[132,46,4],[162,56,3]]){
  for(let i=0,j=rows.tree.length;i<25&&rows.tree.length<j+quota;i++)place('tree',leave+offset+(seq()-.5)*36,-grove+(seq()-.5)*17,5.1+seq()*6.4);
 }
 for(let i=0;i<99&&(rows.shrub.length<33||rows.slate.length<12);i++){
  const kind=rows.slate.length<12&&i%3===0?'slate':'shrub';
  if(kind==='shrub'&&rows.shrub.length>=33)continue;
  place(kind,leave+14+seq()*151,-13-seq()*38,kind==='slate'?.51+seq()*1.3:.35+seq()*1.3);
 }
 }else{
  for(const key of ['tree','shrub','slate'] as const)
   for(const [x,y,z,h,yaw,width] of baked[key]){
    const r=key==='tree'?Math.max(3.9,h*.34):key==='shrub'?h*.8:h*1.15;
    if(![x,y,z,h,yaw,width].every(Number.isFinite)||roadClear(x,z)<r+3.99)throw Error('A4 sunrise bake overlaps the road');
    rows[key].push({pos:new T.Vector3(x,y,z),h,yaw,width});
   }
 }
 const build=(source:T.InstancedMesh,placements:Row[],slug:string)=>{
  if(!placements.length)return;
  const g=source.geometry;
  g.computeBoundingBox();const bb=g.boundingBox!;
  const m=new T.InstancedMesh(g,source.material,placements.length),o=new T.Object3D();
  const H=Math.max(.01,bb.max.y-bb.min.y);
  placements.forEach((p,i)=>{
   const k=p.h/H;
   o.rotation.set(0,p.yaw,0);o.scale.set(k*p.width,k,k*p.width);
   o.position.copy(p.pos);o.position.y-=bb.min.y*k;
   o.updateMatrix();m.setMatrixAt(i,o.matrix);
   if(source.instanceColor)m.setColorAt(i,new T.Color(i%2===0?'#9ca584':'#788b75'));
  });
  m.name='A4 sunrise '+slug;m.computeBoundingSphere();world.add(m);
 };
 const tree=pool.get('D2 library conifer')??[];
 if(tree.length>=2){
  // Stock evergreen trunk and crown share authored origin and scale, preserve that relation.
  const H=Math.max(...tree.map(source=>{source.geometry.computeBoundingBox();return source.geometry.boundingBox!.max.y;}));
  const m=new T.Matrix4(),pos=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),up=new T.Vector3(0,1,0);
  for(const source of tree){
   const grove=new T.InstancedMesh(source.geometry,source.material,rows.tree.length);
   rows.tree.forEach((item,i)=>{
    pos.copy(item.pos);const k=item.h/H;scale.set(k*item.width,k,k*item.width);q.setFromAxisAngle(up,item.yaw);m.compose(pos,q,scale);grove.setMatrixAt(i,m);
    if(source.instanceColor)grove.setColorAt(i,new T.Color(i%2?'#879a7e':'#a6ad86'));
   });
   grove.computeBoundingSphere();grove.name='A4 sunrise conifer layer';world.add(grove);
  }
 }
 const shrub=pool.get('D2 dwarf shrub')?.[0],stone=pool.get('D2 stratified slate')?.[0];
 if(shrub)build(shrub,rows.shrub,'understory');
 if(stone)build(stone,rows.slate,'bedrock fragments');
 if(new URLSearchParams(location.search).get('a4BakeSunrise')==='1') console.info('A4_SUN_BAKE '+JSON.stringify(Object.fromEntries(Object.entries(rows).map(([k,list])=>[k,list.map(p=>[...p.pos.toArray(),p.h,p.yaw,p.width].map(a=>Math.round(a*10000)/10000))]))));
 console.info('A4_SUNRISE '+JSON.stringify({bank,tree:tree.length>=2?rows.tree.length:0,shrubs:shrub?rows.shrub.length:0,stones:stone?rows.slate.length:0}));
}
