import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshLambertMaterial,type Scene,type Vector3} from 'three';
import {Kit,onRoad,vehicle,type Label} from './kit';
import {arcade} from '../../scripts/homeward/street-art';
import {streetAtlas} from './tiles';
import {model,type loadWorldData} from './world';
import {bendOffset,block,cornerU,cornerV,deck,fillet,height,lane,origin,outer,parking,stop,streetHalf,worldPoint} from './town-road';

// The D12 links bake contains a stationary red scooter, rider included,
// exactly in the outbound lane. Move that group to the raised apron in
// this session only. Refuse an unfamiliar bake before opening the grid.
export function clearStreet(data:Awaited<ReturnType<typeof loadWorldData>>){
 const parts:{v:Float32Array;i:number}[]=[];
 if(data.packed)for(const v of data.packed.values()){
  for(let i=0;i<v.length;i+=12){
   if(Math.abs(v[i+2]-origin.x-34)>2||Math.abs(v[i+4]-origin.z)>3)continue;
   const {u,v:along}=block(v[i+2],v[i+4]);
   if(Math.abs(u-34)<1&&Math.abs(along+2)<.5&&v[i+3]>7.2&&v[i+3]<9)parts.push({v,i});
  }
 }
 if(parts.length!==16||!parts.some(({v,i})=>v[i+1]===0xb24c46))throw Error('橫街機車位置有變，請重新核對 D12');
 const delta=worldPoint(34,-6.32,deck(34)+.145).sub(worldPoint(34,-2,7.061));
 for(const {v,i} of parts){
  v[i+2]+=delta.x;v[i+3]+=delta.y;v[i+4]+=delta.z;
 }
}

const cream=0xfff2cb,gold=0xffbd43,kerb=0xbcb5a6;
// Reuse the boulevard's arcades as scale markers. Shallow fronts occupy
// only the gaps between the existing blocks and the new pavement.
function frontage(k:Kit,labels:Label[],u:number,side:number,uses:string[],index:number){
 const w=6.6;
 for(const [j,use] of uses.entries()){
  const at=u+j*w,level=deck(at)+.17,i=index+j;
  const a=new Kit(k.write,worldPoint(at,side*11.6,level),origin.h+(side>0?0:Math.PI),l=>labels.push(l));
  const paint=[0xe4c6a5,0xe0ded0,0x90b0a7,0xc68872][i%4],shade=[0x176467,0xad5137,0x356984][i%3];
  const floors=i%3===1?3:2,top=4.1+(floors-1)*3.18,depth=1.63+i%3*.32;
  a.box(paint,0,top*.5-1,-2,w-.02,top+2,4);
  a.box(0x4e5754,0,1.83,0,w-.55,3.63,.12);
  a.box(kerb,0,-.72,1.85,w,1.44,3.82);
  for(const x of [-1,1])a.box(paint,x*(w/2-.29),2,2.93,.5,4,.61);
  a.box(paint,0,3.91,1.56,w,.53,3.61);
  for(let f=1;f<floors;f++){
   const y=5.8+3.18*(f-1);
   a.box(paint,0,y,depth/2,w-.02,3.21,depth);
   a.box(0x395864,0,y,depth,w*.8,1.94,.14);
   a.box(paint,0,y-.79,depth+.58,w-.16,.79,1.12);
   a.box(0x536669,0,y-.28,depth+1.1,w-.18,.12,.12);
  }
  a.box(cream,0,top+.2,-.65,w+.08,.31,6.5);
  if(i%2)a.pole(0xb6b8b1,1,top+1.32,-1.1,1.7,2.2);
  if(use){
   a.box(shade,0,4,3.47,w,1.15,.44);a.sign(use,shade,0,4,3.72,w-.16,1.12);
   const hanging=a.child(side*2.72,5.77,4.12,side*Math.PI/2);
   hanging.box(shade,0,0,0,1.12,3.78,.28);
   for(const t of [-1,1])hanging.sign(use,shade,0,0,t*.16,1.08,3.7,t>0?0:Math.PI);
  }
  // The production arcade also draws the sides of a deep lot. Omit the
  // rear window bars beyond the back of these four-metre infill shells.
  const shallow=new Kit(part=>{if(Math.abs(block(part[2],part[4]).v)<15.6)k.write(part);});
  arcade(shallow,a,w,floors,i%3,i,!!use,false);
  if(i%3===1&&at>79)vehicle(a.child(1.8,deck(at+side*1.8)-level+.13,5.24,.55),'scooter',0x987b65,false);
 }
}

export function installStreet(scene:Scene){
 const position:number[]=[],colors:number[]=[],tint=new Color();
 function quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,paint:number){
  tint.setHex(paint);
  for(const p of [a,b,c,b,d,c]){
   position.push(p.x,p.y,p.z);colors.push(tint.r,tint.g,tint.b);
  }
 }
 const p=(u:number,v:number,rise=0)=>worldPoint(u,v,height(u,v)+rise);
 function ribbon(a:number,b:number,l:number,r:number,y:number,paint:number){
  quad(p(a,l,y),p(a,r,y),p(b,l,y),p(b,r,y),paint);
 }
 // One pitched surface, paired return kerbs and pavement skirts. The
 // north/south streets at x=228 and 312 remain readable over the crest.
 for(let u=15;u<155;u++){
  ribbon(u,u+1,-streetHalf,streetHalf,.004,0x61666a);
  if(u>24&&u<146&&u%7<3)ribbon(u,u+1,-.07,.07,.022,0xf3c35d);
  for(const side of [-1,1]){
   const edge=side*streetHalf,walk=side*8;
   if(u<21||u>146)continue;
   if(side>0&&u>=67&&u<77){
    ribbon(u,u+1,edge,walk,0,0x737474);
    for(let j=0;j<3;j++)quad(p(u,walk+j*2,-j*.12),p(u+1,walk+j*2,-j*.12),
     p(u,walk+j*2+2,-(j+1)*.12),p(u+1,walk+j*2+2,-(j+1)*.12),0x737474);
    continue;
   }
   ribbon(u,u+1,edge,walk,.13,kerb);
   ribbon(u,u+1,edge,edge+side*.22,.145,cream);
   ribbon(u,u+1,edge-side*.46,edge-side*.34,.022,cream);
   for(const v of [edge,walk]){
    quad(p(u,v,.14),p(u+1,v,.14),p(u,v,-1.25),p(u+1,v,-1.25),0x918d7d);
   }
  }
 }
 for(const side of [-1,1]){
  const arc=(t:number,r=fillet,y=.01)=>{
   const v=side*(cornerV-r*Math.sin(t));
   return p(cornerU+bendOffset(v)-r*Math.cos(t),v,y);
  };
  for(let j=0;j<18;j++){
   const a=j*Math.PI/36,b=(j+1)*Math.PI/36;
   quad(arc(a),arc(b),p(outer,side*streetHalf,.01),p(outer,side*streetHalf,.01),0x61666a);
   quad(arc(a,fillet+.26,.035),arc(b,fillet+.26,.035),arc(a,fillet+.11,.035),arc(b,fillet+.11,.035),cream);
   if(j<9)continue; // flush crossing over the existing cycle path
   quad(arc(a,fillet,.13),arc(b,fillet,.13),arc(a,fillet-3,.13),arc(b,fillet-3,.13),kerb);
   for(const r of [fillet,fillet-3])quad(arc(a,r,.13),arc(b,r,.13),arc(a,r,-1),arc(b,r,-1),0x918d7d);
  }
 }
 for(let i=-4;i<=4;i++)ribbon(142,145,i-.26,i+.26,.035,cream);
 for(let u=parking-12;u<parking+10;u+=4)ribbon(u,u+2,-1,-.87,.026,gold);
 for(const u of [parking-12,parking+10])ribbon(u,u+.16,-4.5,-.87,.035,gold);
 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute(position,3));
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 scene.add(new Mesh(geometry,new MeshLambertMaterial({vertexColors:true,side:DoubleSide,flatShading:true})));

 // Temporary road markings and a few existing kit shapes for parallax.
 const labels:Label[]=[];
 scene.add(model(k=>{
  frontage(k,labels,30,1,['早點','','洗衣'],1);
  frontage(k,labels,47,-1,['','五金',''],6);
  frontage(k,labels,80,-1,['米行','','','麵店'],11);
  frontage(k,labels,112,-1,['','文具',''],18);
  frontage(k,labels,102,1,['茶行',''],22);
  for(const x of [lane-1.6,lane+1.84]){
   for(let s=stop-11;s<=stop+11;s+=3)onRoad(k,s,x,.054).box(gold,0,0,0,.15,.022,1.9);
  }
  for(const s of [stop-12,stop+12])onRoad(k,s,lane+.12,.055).box(gold,0,0,0,3.6,.022,.18);
  for(const side of [-1,1]){
   for(const u of side>0?[25,61,92,135]:[42,74,128]){
    const pole=new Kit(k.write,p(u,side*6.94,.12),origin.h+Math.PI/2);
    pole.pole(0x617272,0,3.18,0,.17,6.4);
    pole.box(0x617272,side*1.04,6.35,0,2.18,.13,.11);
    pole.box(0xefe0bb,side*2,6.24,0,.83,.17,.4);
    for(let i=0;i<5;i++)pole.pole(i%2?gold:0x353e41,0,.16+i*.24,0,.183,.24);
   }
  }
 }));
 scene.add(streetAtlas(labels,matchMedia('(pointer: coarse)').matches)(labels));
}
