import {Group,MathUtils,Vector3,type Scene} from 'three';
import {Faces,Props,stone} from './mesh';
import type {Crops} from './ridge-crops';
import type {Land} from './land';

const {cos,sin,abs,max,min}=Math;
const {smoothstep:sm}=MathUtils;
// The long axis follows the contour, depth climbs uphill. A plot can be
// seen from several roads, so its access track and yard are in world space.
export const holdings=[
 // East-facing citrus, seen on the first right. Two staggered levels.
 {x:678,z:409,a:.72,half:133,depth:66,orchard:true,roof:0xbd5536},
 {x:561,z:421,a:.44,half:65,depth:46,orchard:true,roof:0x457c79},
 // Tea climbs around the bowl beyond the linked turns.
 {x:3115,z:154,a:.09,half:182,depth:68,orchard:false,roof:0x527977},
 {x:3457,z:43,a:-1.07,half:126,depth:64,orchard:false,roof:0xca5936},
 {x:3445,z:-224,a:-1.9,half:113,depth:62,orchard:false,roof:0x627c72},
 {x:3262,z:-426,a:-2.48,half:114,depth:49,orchard:false,roof:0xb25838},
] as const;
type Farm=typeof holdings[number];
export function farmPoint(land:Land,f:Farm,u:number,v:number){
 const x=f.x+u*cos(f.a)-v*sin(f.a),z=f.z+u*sin(f.a)+v*cos(f.a);
 return new Vector3(x,land.at(x,z),z);
}
// Leave native trees around the plots, not in the middle of the crop.
export function cultivated(x:number,z:number){
 for(const f of holdings){
  const dx=x-f.x,dz=z-f.z;
  if(abs(dx)>260||abs(dz)>260)continue;
  if(abs(dx*cos(f.a)+dz*sin(f.a))<f.half+4&&abs(dz*cos(f.a)-dx*sin(f.a))<f.depth+5)return true;
 }
 return false;
}

function farmstead(p:Props,land:Land,f:Farm){
 // Split-level concrete foundation seated in the slope, deep corrugated
 // eaves, a shaded work bay, and a water tank above the low end of the pad.
 const h=land.at(f.x,f.z)+2.3;
 const box=(u:number,y:number,v:number,w:number,t:number,l:number,c:number,tilt=0)=>{
  const q=farmPoint(land,f,u,v);q.y=h+y;
  p.put(q,w,t,l,c,f.a,undefined,tilt);
 };
 const wall=0xe1c399,shade=0x294344;
 box(0,-10,-1,57,20,18,0x696656);
 box(0,0,-1,57,.64,18,0xb6a17f);
 for(let i=-27;i<=27;i+=6){
  box(i,-9,-10,1.3,18,1.7,0x89816b);
  const q=farmPoint(land,f,i,-12.8);
  const t=max(3.5,(h-q.y)*(.95+.36*sin(i)));
  q.y+=.31*t;
  p.put(q,9,t,8,cos(i*4)>.12?0x324a34:0x53662f,i,stone);
 }
 function roof(x:number,y:number,width:number,length:number,tone:number){
  for(const side of [-1,1]){
   box(x+side*width*.25,y+width*.069,0,width*.527,.58,length,tone,-side*.268);
   box(x+side*width*.5,y-.24,0,.36,.57,length,wall);
  }
  box(x,y+width*.137,0,.83,.47,length,0xe3a569);
 }
 box(-9,4.65,0,20,9.5,13,wall);
 for(const v of [-1,1]){
  box(-9,6.96,v*6.5,18,2.1,.46,shade);
  for(let i=-17;i<0;i+=4)box(i,6.95,v*6.67,.48,2.3,.34,wall);
  box(-9,2.1,v*6.5,15,4.2,.46,shade);
  box(-9,4.68,v*7.21,21,.53,3.2,0x4d7465);
 }
 box(-9,10.08,0,12,1.45,12,wall);
 roof(-9,9.2,23,16.4,f.roof);
 box(11,2.72,3,15,5,7,shade);
 for(let i=4;i<=19;i+=4.9)box(i,2.74,-5.4,.45,5.48,.45,0x655440);
 roof(11,5.3,18,13.6,0x537e77);
 box(22,3.1,1,4.6,6.6,4.6,0x8fa1a0);
 box(22,6.54,1,5,.6,5,0xc1c8b7);
 for(const u of [-26,26]){
  const foot=farmPoint(land,f,u,-6),tip=foot.clone();tip.y=h+12;
  p.beam(foot,tip,.35,0x665b40);
  box(u,11.5,-6,3.6,.29,.35,shade);
 }
}

function hillside(scene:Scene,land:Land,f:Farm,crops?:Crops){
 const p=new Props(),g=new Faces();
 farmstead(p,land,f);
 // An access stair cuts a gap across the rows to the apron.
 const lane=(v:number)=>-41-8*sin(.036*v)+.13*v;
 const ground=(u:number,v:number)=>farmPoint(land,f,u,v);
 const edge=(u:number,v:number)=>{
  const q=ground(u,v);q.y+=.53;return q;
 };
 for(let v=-f.depth;v<f.depth;v+=2){
  const a=lane(v),b=lane(v+2);
  g.quad(edge(a-1.55,v),edge(a+1.55,v),edge(b-1.55,v+2),edge(b+1.55,v+2),0x96866b,v%4?.92:.74);
 }
 const approach=(u:number,v:number)=>{
  const q=edge(u,v),deck=land.at(f.x,f.z)+2.68;
  q.y=MathUtils.lerp(q.y,deck,sm(u,lane(-7),-28));return q;
 };
 for(let u=lane(-7);u< -27;u+=2){
  g.quad(approach(u,-9),approach(u,-5),approach(u+2,-9),approach(u+2,-5),0x847b66);
  for(const v of [-9,-5]){
   const a=ground(u,v),b=ground(u+2,v);a.y--;b.y--;
   g.quad(approach(u,v),a,approach(u+2,v),b,0x625d50);
  }
 }
 const pitch=f.orchard?10:5.3,span=pitch*.41;
 for(let j=0;j*pitch<=2*f.depth;j++){
  const d=-f.depth+pitch*j,light=.84+.11*cos(j*3.4+f.a);
  const limit=f.half-18*(d/f.depth)**2-7*sin(.6*j);
  let last:Vector3[]|undefined;
  const tea=[0x96aa3e,0x7c9c37,0x839e36,0x9bab46][j%4];
  for(let u=-limit;u<=limit;u+=f.orchard?5:4){
   const k=u*.037+f.a;
   const v=d+4.5*sin(k+.012*d)+4.9*sin(k*.57+d*.029);
   const q=ground(u,v);
   if(abs(u)<31&&abs(v)<14||abs(lane(v)-u)<3.4||u< -25&&u>lane(v)&&abs(v+7)<3||
      !land.clear(q,48)){last=undefined;continue;}
   const lower=ground(u,v-span),upper=ground(u,v+span);
   const rise=upper.y-lower.y;
   if(abs(rise)>2.14*span){
    // Pockets of growth on the scarps where a tea bench cannot fit.
    // Use the actual break in the row, clear of the stair and the yard.
    if(crops&&!f.orchard&&abs(lane(v)-u)>9&&(abs(u)>39||abs(v)>23)){
     const t=q.x*.18+q.z*.26;
     const patch=sin(t*.39+cos(v*.061))+.74*cos(q.x*.21-q.y*.13)+.61*sin(t*31.8);
     if(patch>.33)crops.shelter(q,4.7+2.3*cos(t*11),t);
    }
    last=undefined;continue;
   }
   const y=q.y+min(1.7,.28*max(0,rise));
   const lip=lower.clone();lip.y=y+.1;
   lower.y-=1.15;
   const head=q.clone();head.y=y+(f.orchard?.35:1.41)+.23*sin(.15*u+j);
   upper.y+=.31;
   const row=[lower,lip,head,upper];
   if(!last||u+5>limit)g.quad(lower,lip,upper,head,0x465229,light);
   if(last){
    const shade=light+.082*sin(.077*u+.4*j);
    const tones=f.orchard?[0x645b40,0x8b9849,0x777e45]:[0x47542c,tea,0x587b30];
    for(let i=0;i<3;i++)g.quad(last[i],last[i+1],row[i],row[i+1],tones[i],shade);
   }
   if(f.orchard&&crops){
    crops.citrus(head,j*3.71+u,6.72+cos(u*.71),0,0);
   }else if(f.orchard){
    const t=j*3.71+u,scale=7.3+1.41*cos(5*t);
    p.put(head,scale,scale*.9,scale*1.18,t>0?0x345834:0x466332,t,stone);
    head.y+=1.94;head.x+=1.3;
    p.put(head,scale*.84,scale*.73,scale,cos(t)>.26?0x839737:0x677f33,t,stone,.4*sin(t));
   }
   last=row;
  }
 }
 // Clumps of tall bamboo at the uphill corners, clear of the yard.
 for(const [u,v] of [[-29,16],[24,19],[f.half-9,-26],[-f.half+7,32]])for(let j=0;j<11;j++){
  const r=sin(j*4.1+u),q=ground(u+6*r,v+4*cos(j*3.5));
  const h=11+5*cos(.5*j+v)+4*sin(3.3*j)+2*sm(q.y,840,940);
  const top=q.clone().add(new Vector3(3*r,h,1.3*sin(j)));
  q.y-=1;
  p.beam(q,top,.38,0x676340);
  if(crops)crops.bamboo(top,j);
  else p.put(top,4.7+2*r,11+3*r,4.8,j%2?0x294c37:0x53723a,f.a,stone,-.37*r);
 }
 g.flush(scene,crops?.art.hedge);
 if(crops){
  const yard=new Group();yard.name='山坡農舍';scene.add(yard);
  p.flush(yard,crops.art.yard);
  for(const part of yard.children)part.receiveShadow=part.castShadow=true;
  crops.flush();
 }else p.flush(scene);
}
export function uplandFarms(scene:Scene,land:Land,crops?:Crops){
 for(const farm of holdings)hillside(scene,land,farm,crops);
}
