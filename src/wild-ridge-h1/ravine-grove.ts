import * as T from 'three';
import {Props} from './mesh';
import {forestMaterials} from './cedar-light';
import type {ForestKit} from './cedar-forest';
import type {Daybreak} from './daybreak';

const {sin,cos,PI}=Math;
const V=T.Vector3;
export const seed=(t:number)=>.5+.5*sin(t*8.33+2.44*sin(1.73*t));

// A small evergreen broadleaf crown with overlapping, drooping sprays.
// Draw at several leaf sizes. The branch forks are visible through gaps.
function broadleaf(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=768;
 const ctx=canvas.getContext('2d')!;
 let k=6302;
 const random=()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296);
 const shades=['#122d2b','#17392d','#20442e','#34542d','#476d36','#597a38','#78843a','#9b9c4a'];
 const sprays=[];
 ctx.lineCap='round';
 for(let i=0;i<132;i++){
  const a=i*2.4,r=299*Math.sqrt(random());
  const x=384+r*cos(a),y=360+.86*r*sin(a)+.06*r;
  const edge=1.12-.37*r/300;
  ctx.beginPath();ctx.moveTo(381,638);ctx.quadraticCurveTo(385+.29*(x-384),y+64,x,y);
  ctx.strokeStyle=i%4?'#212e22':'#373b2a';ctx.lineWidth=1+4*edge;ctx.stroke();
  sprays.push({x,y,edge,tint:Math.floor(2*random()+2.7*(1-y/768))});
 }
 sprays.sort((a,b)=>b.y-a.y);
 for(const {x,y,edge,tint} of sprays){
  for(let j=0;j<114;j++){
   const a=j*2.4,r=78*edge*Math.sqrt(random());
   const u=x+cos(a)*r,v=y+sin(a)*r*.72+Math.abs(cos(a))*r*.26;
   const h=cos(a)*1.32+random()*1.67-.84,l=8+random()*22;
   const dx=sin(h)*l,dy=cos(h)*l;
   ctx.fillStyle=shades[tint+Math.floor(2*random()+1.1*(1-sin(a)))];
   ctx.beginPath();ctx.moveTo(u,v);
   ctx.quadraticCurveTo(u+dx*.66+dy*.36,v+dy*.62-dx*.39,u+dx,v+dy);
   ctx.quadraticCurveTo(u+.49*dx-.32*dy,v+dy*.46+.42*dx,u,v);ctx.fill();
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return tex;
}

// Each folded fan attaches at its lower centre. The sheets face fixed
// directions, so a clump keeps its volume when passing the inside of a bend.
function fan(handset:boolean){
 const g=new T.BufferGeometry(),xyz:number[]=[],data:number[]=[],uv:number[]=[],color:number[]=[],ix:number[]=[];
 // The middle row lies exactly halfway along each rib. Keep every fold,
 // the silhouette and the five orientations on the smaller screen.
 const step=handset?2:1;
 for(let i=0;i<5;i++){
  const a=i*PI*.4;
  for(let j=0;j<3;j+=step)for(let u=-1;u<=1;u++){
   const t=j*.5,z=.29+.34*Math.abs(u)-.24*t+sin(19*i)*.18;
   const x=u*(1.15-.15*t),y=-1+t*(1.86+.19*cos(i*13))-.22*Math.abs(u);
   const n=xyz.length/3;
   xyz.push(x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a));uv.push(.5+u*.5,t);
   const tone=.51+.41*t+.19*sin(8*i);
   color.push(tone,tone,tone);data.push(.13+.53*t,.32+.58*t,2910);
   if(j<2&&u<1)ix.push(n,n+1,n+3,n+1,n+4,n+3);
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('profile',new T.Float32BufferAttribute(data,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.setIndex(ix);g.computeVertexNormals();return g;
}

// Worn river stones and split outcrops share one patina with the cedar
// boulders. The flatter crest and pale vein are confined to the river.
function waterStone(){
 const g=new T.IcosahedronGeometry(.5,1),v=g.getAttribute('position');
 const data:number[]=[],color:number[]=[];
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
  const d=.94+.05*sin(x*15+z*3)+.061*sin(y*9+z*11);
  v.setXYZ(i,x*d+.06*y,y*d+.114*x,z*d);
  const vein=.61+.72*y+.26*sin(17*x+11*y+8*z);
  color.push(vein,vein,vein);data.push(.34+y*.56,.23,1);
 }
 g.setAttribute('profile',new T.Float32BufferAttribute(data,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.computeVertexNormals();return g;
}

export function ravineGrove(scene:T.Scene,kit:ForestKit,light:Daybreak,grain:T.Texture,handset=false){
 const {art,ink}=kit;
 const group=new T.Group();group.name='岩壁與溪岸';scene.add(group);
 const leafy=forestMaterials(light,broadleaf(),grain).green,foliage=fan(handset),rounded=waterStone();
 const stands=new Props(),brush=new Props(),roots=new Props(),under=new Props(),rocks=new Props();
 const small:{mesh:T.InstancedMesh,range:number,bounds?:T.Sphere}[]=[];
 const drawLeaves=(layer:Props,material:T.Material,cell:number)=>{
  const first=group.children.length;
  layer.flush(group,material,handset?cell:0);
  // At 0.88 of the leaf shader's fade range even a fully opaque texel is below
  // the 0.45 alpha test. Only skip batches entirely beyond that distance.
  // All vertices of each of these shapes carry the same profile.z.
  for(let i=first;i<group.children.length;i++){
   const mesh=group.children[i] as T.InstancedMesh;
   small.push({mesh,range:mesh.geometry.getAttribute('profile').getZ(0)*.88});
  }
 };
 // On a phone, combine the same spatial tile even when several parts of
 // the route contributed to it. Keep the small near-field batches local.
 function canopy(){
  drawLeaves(stands,leafy,400);
  drawLeaves(brush,ink.green,290);
  roots.flush(group,ink.wood,handset?530:0);
 }
 const flush=()=>{
  if(!handset)canopy();
  drawLeaves(under,ink.green,72);
  const at=group.children.length;
  const ledges=handset?rocks.bounds(art.rock):undefined,stones=handset?rocks.bounds(rounded):undefined;
  rocks.flush(group,ink.wood,handset?148:0);
  for(let i=at;i<group.children.length;i++){
   const mesh=group.children[i] as T.InstancedMesh;
   const wet=mesh.geometry===rounded;
   small.push({mesh,range:wet?810:480,bounds:wet?stones:ledges});
  }
 };
 const crown=(v:T.Vector3,r:number,k:number)=>{
  stands.put(v,r*1.28,r,r*1.18,seed(k)>.44?0xcad5a9:0x89cac9,k,foliage,.22*sin(k*3));
 };
 function tree(v:T.Vector3,h:number,k:number){
  const w=.43+.14*sin(k*6);
  roots.put(v,w+.25,h/16,w,0xb2a898,k,art.farStem);
  const p=v.clone();
  p.y+=h*.92;crown(p,h*.65,k);
  p.x+=h*.29*sin(k);p.z+=h*.29*cos(k);p.y-=h*.19;
  crown(p,h*.44,k+2.23);
 }
 function scrub(v:T.Vector3,h:number,k:number){
  brush.put(v,h*.98,h,h*.83,seed(k)<.45?0x90cbad:0xc8da86,k,art.shrub);
 }
 function fern(v:T.Vector3,h:number,k:number){
  under.put(v,h*.86,h,h*.86,seed(k)<.66?0xa3d796:0xe8e6a3,k,art.fern);
 }
 function reed(v:T.Vector3,h:number,k:number){
  under.put(v,h*1.17,h,h*1.24,seed(k)<.56?0xf0ce8c:0xfffaeb,k,art.grass);
 }
 function cobble(v:T.Vector3,r:number,k:number,wet=false){
  const tint=wet?0x718386:seed(k)>.7?0xb6a893:seed(k+18)<.43?0x83867e:0x6b726e;
  rocks.put(v,r,r*(.58+.28*seed(k+12)),r*1.25,tint,k,rounded,.26*sin(k));
 }
 function ledge(v:T.Vector3,x:number,h:number,z:number,k:number,tilt=0){
  rocks.put(v,x,h,z,0xd0dfdc,k,art.rock,tilt);
 }
 function pine(v:T.Vector3,h:number,k:number){
  roots.put(v,.78,h/32,.78,0xbda698,k,art.farStem);
  brush.put(v,h/27,h/32,h/27,0x98cebc,k,art.spires[+(sin(k)>0)]);
 }
 function update(camera:T.Camera){
  for(const {mesh,range,bounds} of small){
   const b=bounds??mesh.boundingSphere!;
   mesh.visible=b.center.distanceToSquared(camera.position)<(range+b.radius)**2;
  }
 }
 return {tree,crown,scrub,fern,reed,cobble,ledge,pine,flush,update,leafy,canopy};
}
export type Grove=ReturnType<typeof ravineGrove>;
