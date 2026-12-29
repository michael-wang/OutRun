import * as T from 'three';
import {reflectionLayer} from './shower';
import {Press,front,rear,radius,shell,wheel,blue,lip,ink,black,deep,red,amber,ivory,glass,silver,type XYZ} from './haiching-body';

// The four regular deliveries keep their own signwriting, cargo and registration.
export const deliveries=[
 {at:4100,shop:'白帆鮮魚',number:'HCF-4108',seal:'港 鮮',tint:'#b23525'},
 {at:6970,shop:'雙溪果園',number:'HCF-6972',seal:'蜜 柑',tint:'#d34d16'},
 {at:9180,shop:'雲頂菜行',number:'HCF-9185',seal:'高 冷',tint:'#22814e'},
 {at:12890,shop:'望海茶莊',number:'HCF-1289',seal:'新 茶',tint:'#206054'},
];
const pi=Math.PI;
function signage(){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='white';ctx.fillRect(0,0,1024,256);
 deliveries.forEach(({shop,number,tint,seal},i)=>{
  ctx.save();ctx.translate(i*256,0);
  const text=(s:string,color:string,size:number,x:number,y:number,width:number)=>{
   ctx.fillStyle=color;
   ctx.font='900 '+size+'px "Arial Black", "Microsoft JhengHei", sans-serif';
   ctx.textBaseline='middle';ctx.textAlign='center';
   ctx.fillText(s,x,y,width);
  };
  ctx.fillStyle='#1164c6';ctx.fillRect(0,0,256,161);
  text(number,'#f4efdc',53,128,37,238);
  ctx.fillStyle='#ffac27';ctx.beginPath();ctx.arc(35,102,17,0,2*pi);ctx.fill();
  ctx.fillStyle='#fff4dd';ctx.beginPath();ctx.moveTo(8,130);ctx.lineTo(50,82);ctx.lineTo(45,124);
  ctx.lineTo(73,123);ctx.lineTo(61,135);ctx.lineTo(21,139);ctx.fill();
  text(shop,'#fff4dd',42,163,110,163);
  ctx.fillStyle='#ffd680';ctx.fillRect(83,139,157,3);
  ctx.fillStyle='#eff2dd';ctx.fillRect(0,168,153,56);
  text(number,'#20504a',31,76,197,139);
  ctx.fillStyle=tint;ctx.fillRect(160,168,96,56);
  text(seal,'#fffbeb',26,208,195,88);
  ctx.restore();
 });
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;
 return map;
}

function enamel(){
 const m=new T.MeshLambertMaterial({vertexColors:true,map:signage()});
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute float finish; varying float coat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=finish;');
  s.fragmentShader='varying float coat;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
   float rim=pow(1.0-clamp(dot(normal,eye),0.,1.),4.);
   vec3 sky=mix(vec3(.043,.032,.026),vec3(.68,.84,.96),smoothstep(-.06,.08,ray.y));
   sky=mix(sky,vec3(.17,.41,.68),smoothstep(.07,.61,ray.y));
   if(coat>2.5)outgoingLight=diffuseColor.rgb*1.41;
   else if(coat>1.5)outgoingLight=outgoingLight*.66+sky*(.09+.36*rim);
   else if(coat>.5)outgoingLight+=sky*(.048+.27*rim);
   #include <opaque_fragment>`);
 };
 return m;
}

function marks(p:Press,i:number,near:boolean){
 p.mark([256*i+3,5,250,61],[0,1.117,2.294],1.244,.276,0,1);
 if(!near)return;
 p.mark([256*i+3,171,147,49],[0,.652,2.285],.456,.151);
 p.mark([256*i+3,171,147,49],[0,.46,-2.303],.408,.138,pi);
 for(const t of [-1,1])p.mark([256*i+3,76,249,80],[t*.871,.926,-1.41],.803,.24,t*pi/2,1);
}

const fruit=new T.IcosahedronGeometry(1,0);
const leaf=new T.OctahedronGeometry(1);
const cord=0xf0c985;
function lashing(p:Press,z:number,h:number,w:number,c:number){
 for(const t of [-1,1]){
  const end:XYZ=[t*.947,.75,z],turn:XYZ=[t*.934,1.38,z],top:XYZ=[t*w,h,z];
  p.bar(c,end,turn,.025,0,.038);p.bar(c,turn,top,.025,0,.038);
  p.box(0x30302b,t*.948,1.246,z,.032,.069,.061);
  p.box(silver,t*.968,1.245,z,.012,.036,.041,1);
 }
 p.box(c,0,h,z,w*2,.024,.038);
}

// Nested vented crates. Use dark slots instead of individual through holes.
function harvest(p:Press,i:number){
 const citrus=i===1;
 for(let j=0;j<3;j++){
  for(const t of [-1,1]){
   const x=t*.38,z=.012+j*.813;
   const h=(j===0||j===1&&t===1)?1.858:1.55;
   p.box(0x663924,x,1.036,z,.724,.36,.756);
   const c=citrus?[0xfe8821,0xf8b522,0xe26320][j]:[0xbd4925,0xe4a62a,0xea6938][j];
   for(let y=1.235;y<h-.12;y+=.31){
    p.box(c,x,y+.137,z,.716,.28,.748);
    p.box(c,x,y+.273,z,.749,.051,.778);
    p.box(0x8d3c1d,x,y+.011,z,.724,.034,.759);
    for(let k=0;k<2;k++){
     p.box(0x773522,x,y+.085+.072*k,z+.377,.639,.04,.009);
     p.box(0x773522,x+t*.36,y+.085+.072*k,z,.009,.04,.668);
    }
    for(let k=-3;k<=3;k++){
     p.box(c,x+.086*k,y+.137,z+.383,.027,.171,.011);
     p.box(c,x+t*.366,y+.137,z+.089*k,.011,.171,.028);
    }
    p.box(0x78321a,x,y+.213,z+.377,.173,.033,.009);
    if(j===2)p.mark([256*i+163,171,90,48],[x+.213,y+.136,z+.394],.177,.102);
   }
   const count=citrus?4:3;
   for(let k=0;k<count*count;k++){
    const u=x+((k%count+.5)/count-.5)*.693,v=z+((Math.floor(k/count)+.5)/count-.5)*.721;
    const a=k*2.43+x*10+v,b=citrus?.11:.162;
    p.add(fruit,citrus?[0xf88011,0xffb118,0xf05e0b][k%3]:[0x7da838,0x9eb94c,0x658e32][k%3],0,[u,h-.01,v],[b,b*.96,b],[0,a,0]);
    if(!citrus)p.add(fruit,0xc1d96a,0,[u,h+.074,v],[.114,.099,.126],[0,a,.27]);
    if(!citrus||k%3===0)p.add(leaf,citrus?0x3c792d:0x49812c,0,[u+.032,h+(citrus?.091:.112),v],[b*.88,.029,b*.36],[.22,a,.48]);
   }
  }
 }
 lashing(p,.012,citrus?1.969:2.05,.729,0x225452);
 lashing(p,1.638,citrus?1.663:1.728,.721,0x29535a);
}

function quay(p:Press){
 // Seafood on ice with taped lids, fishmonger's stamp and harbour floats.
 for(const t of [-1,1])for(let j=0;j<3;j++){
  const x=t*.386,z=.013+j*.81;
  const layers=j===0?3:j===1&&t<0?3:2;
  for(let k=0;k<layers;k++){
   const b=.881+k*.314;
   p.box(0xe0e5d8,x,b+.139,z,.706,.268,.757);
   p.box(0x8cabb6,x,b+.265,z,.711,.022,.758);
   p.box(0xfaf9eb,x,b+.293,z,.726,.053,.779);
   for(const m of [-1,1]){
    p.box(0x1b969c,x+m*.257,b+.17,z,.038,.296,.769);
    p.box(0x1b969c,x+m*.257,b+.32,z,.038,.012,.787);
   }
   if(j===2)p.mark([163,171,90,48],[x,b+.16,z+.381],.27,.144);
   p.mark([163,171,90,48],[x+t*.355,b+.16,z],.263,.142,pi*t/2);
  }
 }
 lashing(p,.012,1.855,.754,0xf68229);
 // A coil of yellow floating line, two marker buoys and a folded oilskin.
 p.box(0x126458,.383,1.578,.797,.685,.148,.71,0,.072);
 for(let j=0;j<4;j++)p.add(new T.TorusGeometry(.244,.035,5,16),0xf5ad31,0,[.376,1.655+j*.058,.834],[1,1,1],[pi/2,0,0]);
 for(const t of [-1,1]){
  const z=t*.114+1.69;
  p.add(new T.CapsuleGeometry(.169,.21,3,9),0xfa6020,0,[.35*t,1.681,z],[1,1,1],[0,0,pi/2]);
  p.add(new T.CylinderGeometry(.174,.174,.068,10),ivory,0,[.35*t,1.681,z],[1,1,1],[0,0,pi/2]);
 }
 for(const t of [-1,1]){
  p.bar(cord,[t*.948,.751,1.768],[t*.944,1.39,1.768],.025);
  p.bar(cord,[t*.944,1.39,1.768],[t*.723,1.782,1.77],.025);
  p.bar(cord,[t*.723,1.782,1.77],[t*.281,1.866,1.69],.025);
  p.bar(cord,[t*.281,1.866,1.69],[0,1.83,1.69],.023);
 }
}

function tea(p:Press){
 // Tapered bamboo panniers cinched with green cloth, rings of split cane.
 for(const t of [-1,1])for(let j=0;j<3;j++){
  const x=t*.387,z=.01+j*.813,h=j===0?1.846:j===1?1.721:1.58;
  p.add(new T.CylinderGeometry(.373,.289,h-.862,14),0xbf8039,0,[x,(h+.862)/2,z]);
  for(let k=0;k<14;k++){
   const a=k*pi/7,r=Math.cos(a),s=Math.sin(a);
   p.bar(0xdaaa60,[x+.331*r,1.23,z+.331*s],[x+.38*r,h,z+.38*s],.024);
  }
  for(let k=0;k<4;k++){
   const w=.38-k*.013;
   p.add(new T.CylinderGeometry(w,w,.028,14),k===0?0xf0cb7b:0x986632,0,[x,h-k*.119,z]);
  }
  p.add(new T.IcosahedronGeometry(1,1),j===0?0x1f7565:0x328775,0,[x,h+.018,z],[.376,.168,.376]);
  for(const m of [-1,1]){
   for(let n=0;n<5;n++){
    const at=(a:number):XYZ=>[x+m*.378*Math.cos(a),h+.02+.175*Math.sin(a),z];
    p.bar(cord,at(n*pi/10),at((n+1)*pi/10),.018);
   }
  }
  p.box(0x1c604c,x,h+.201,z,.103,.078,.107,0,.021);
  if(j===2)p.mark([931,171,90,48],[x,h-.131,z+.377],.223,.116);
 }
 lashing(p,.012,2.049,.703,0xd89135);
 lashing(p,1.638,1.798,.68,0xfba92a);
}

// From a distance keep the rake, guard, tyre silhouette, luminous lamps and
// load heights. Hysteresis prevents a switch on every frame of a close race.
function outline(i:number){
 const p=new Press();
 p.box(ink,0,.552,.05,1.659,.44,4.5);
 p.box(blue,0,.938,-1.426,1.74,.514,1.602,1);
 p.box(glass,0,1.594,-1.272,1.605,.809,1.269,2);
 p.box(glass,0,1.576,-2.052,1.607,.834,.044,2,0,[.366,0,0]);
 p.box(blue,0,2.031,-1.263,1.608,.134,1.276,1);
 p.box(blue,0,1.067,.879,1.821,.575,2.799,1);
 p.box(lip,0,2.113,-.5,1.756,.073,.08,1);
 for(const t of [-1,1]){
  p.box(blue,t*.854,1.712,-.50,.074,.797,.071,1);
  p.box(red,t*.633,.664,2.28,.374,.152,.055,3);
  p.box(0xbd3828,t*.746,.241,2.063,.345,.239,.048);
  for(const z of [front,rear])p.add(new T.CylinderGeometry(.32,.32,.22,9).rotateZ(pi/2),black,0,[t*.784,.327,z]);
 }
 const base=[0xe4e5d9,0xfc9a16,0xd47926,0xbf864a][i];
 const top=[0xfc672a,0xffad29,0x92b842,0x217260][i];
 for(const j of [0,1,2]){
  const h=j===2?1.551:1.85;
  p.box(base,0,(1.32+h)/2,.019+j*.81,1.494,h-1.32,.78);
  if(i!==0||j===2)p.box(top,0,h+.071,.019+j*.81,1.395,.176,.709);
 }
 marks(p,i,false);
 return p.finish();
}

export function tyreContact(){
 const size=32,data=new Uint8Array(size*size*4);
 for(let i=0;i<size*size;i++){
  const x=Math.abs((i%size+.5)/16-1),y=Math.abs((Math.floor(i/size)+.5)/16-1);
  data[i*4+3]=Math.round(145*(1-T.MathUtils.smoothstep(x,.54,.99))*(1-T.MathUtils.smoothstep(y,.59,.98)));
 }
 const map=new T.DataTexture(data,size,size);map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true;
 return new T.Mesh(new T.PlaneGeometry(2.37,5.13).rotateX(-pi/2),new T.MeshBasicMaterial({transparent:true,map,depthWrite:false}));
}

export function cabinGlass(opacity=.43){
 const glazing=new T.MeshPhongMaterial({color:0x143756,transparent:true,opacity,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true,specular:0x86a9c2,shininess:29});
 glazing.onBeforeCompile=s=>{
  // Fade the glancing reflection with the vehicle. Full opacity keeps
  // the original Homeward glass response on the coach and pickup.
  s.uniforms.cabinOpacity={value:opacity};
  s.fragmentShader='uniform float cabinOpacity;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
   float edge=1.-clamp(dot(normal,eye),0.,1.);
   outgoingLight+=vec3(.18,.32,.46)*(.35+.65*edge)*smoothstep(-.08,.19,ray.y);
   diffuseColor.a+=.28*edge*min(1.,opacity/max(.001,cabinOpacity));
   #include <opaque_fragment>`);
 };
 return glazing;
}

export function haiching(){
 const material=enamel(),{body,windows}=shell(),steel=wheel(),shade=tyreContact();
 const glazing=cabinGlass();
 function part(g:T.BufferGeometry){
  const mesh=new T.Mesh(g,material);
  mesh.castShadow=mesh.receiveShadow=true;mesh.layers.enable(reflectionLayer);
  return mesh;
 }
 return (at:number)=>{
  const i=deliveries.findIndex(d=>d.at===at);
  if(i<0)throw new Error('Missing delivery at '+at);
  const obj=new T.Group(),near=new T.Group(),lod=new T.LOD(),load=new Press();
  obj.name='海青 1200 · '+deliveries[i].shop;
  if(i===0)quay(load);
  else if(i===3)tea(load);
  else harvest(load,i);
  marks(load,i,true);
  const wheels=new T.InstancedMesh(steel,material,4);
  wheels.castShadow=wheels.receiveShadow=true;wheels.layers.enable(reflectionLayer);
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const frame=new T.Matrix4(),spin=new T.Matrix4();
  function roll(s:number){
   let k=0;
   for(const t of [-1,1]){
    spin.makeRotationX(-s/radius).multiply(frame.makeRotationY(t<0?pi:0));
    for(const z of [front,rear])wheels.setMatrixAt(k++,spin.setPosition(t*.764,radius,z));
   }
   wheels.instanceMatrix.needsUpdate=true;
  }
  roll(0);
  const contact=shade.clone();contact.position.y=-.028;
  near.add(part(body),new T.Mesh(windows,glazing),part(load.finish()),wheels,contact);
  lod.addLevel(near,0);lod.addLevel(part(outline(i)),88,.12);
  obj.add(lod);
  return {obj,roll};
 };
}
