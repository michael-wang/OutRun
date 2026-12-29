import * as T from 'three';
import {hillsideView} from './sight';
import {bendGuides} from '../arcade/bend-guides';
import {bridge,deck,finish,ford,isSharp,point,ridgeEnd,rim,sample,turns,fordBed,laneLines,laneWidth,width,shoulderAt} from './route';
import {Faces,Props,rgb,spike,stone} from './mesh';
import {vergeBed,vergeClumps} from './verge-bed';
import {cut,headland,openSide,makeLand,windowAt,type Land} from './land';
import {floodplain} from './ford';
import {gorge,valleyMist} from './gorge';
import {ancientTrail} from './ancient-trail';
import {galleryShade,ranges,rockCuts,shelter,sunThroughPiers,watercourses} from './relief';
import {morningLight,morningSky} from './morning';
import {cloudNoise} from './clouds';
import {daybreak} from './daybreak';
import {mountainShower} from './rainbow';
import {windBridge} from './wind-bridge';
import {windCliff} from './wind-cliff';
import {mountainYards} from './mountain-yards';
import {orchardLight,type OrchardLight} from './orchard-light';
import {grow,teaRail} from './ridge-crops';
import {shapeTeaSpur,upperTeaGarden} from './tea-spur';
import {uplandForest} from './upland-forest';
import {hasFooting,roadFootings} from './road-footing';
import {workYards,feeders} from './hamlets';
import {fruitTerraces,teaSlopes,ravineGroves} from './plots';
import {cedars} from './cedars';
import {cedarForest,forestKit} from './cedar-forest';
import {cliffLight,type CliffLight} from './cliff-light';
import {ravineGrove,type Grove} from './ravine-grove';
import {cliffGarden,valleyTrees,sculptBanks,oldCrossing} from './ravine-banks';
import {creekLight,fallMist,whitewater} from './creek-light';
import {wheelSpray} from './wheel-spray';
import {forestGrain} from './cedar-atlas';
import type {prepareMaps} from './prepare-maps';
import {cedarPavement,cedarReflection} from './cedar-light';
import {cultivated,uplandFarms} from './farms';

const {sin,cos,abs,min,max,PI}=Math;
const {smoothstep:sm}=T.MathUtils;
const V=T.Vector3;
export const marked=turns.filter(([,l,d])=>abs(d)/l>.14).map(([s,l,d],i,list)=>{
 const next=list[i+1],entry=s-l/2,sharp=isSharp(l,d);
 // Announce the reversal together with the first turn. Switch to the
 // next distance only at the apex, when the driver can see the exit.
 const linked=sharp&&!!next&&isSharp(next[1],next[2])&&d*next[2]<0&&next[0]-next[1]/2-entry<286;
 return {entry,right:d>0,length:l,sharp,hairpin:abs(d)>145,linked};
});
export const bendAt=(s:number)=>marked.find(b=>s<b.entry+(b.linked?b.length/2:18));
export const guidePoint=(s:number,side:number)=>point(s,side*(rim(s,side)+1.62));
export const railHeight=.8;
// Meter boards use the same entry as the cockpit warning and chevrons.
// Only sharp turns get them. Keep the dry lines in the ford clear.
function brakeBoards(scene:T.Scene){
 const zones=marked.filter(b=>b.sharp);
 const panel=new T.PlaneGeometry(2.16,1.29),posts=new Props();
 for(const lead of [150,100,50]){
  const c=document.createElement('canvas');c.width=192;c.height=115;
  const ink=c.getContext('2d')!;
  ink.fillStyle='#ffefca';ink.fillRect(0,0,192,115);
  ink.fillStyle='#222e33';ink.fillRect(4,4,184,107);
  ink.fillStyle='#f6b13a';ink.fillRect(4,4,184,15);
  ink.textAlign='center';ink.font='bold 94px Arial';ink.fillStyle='#fff7da';
  ink.fillText(String(lead),96,99);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const signs=new T.InstancedMesh(panel,new T.MeshBasicMaterial({map}),zones.length);
  zones.forEach(({entry,right},i)=>{
   const s=entry-lead,side=right?-1:1,x=side*(rim(s,side)+1.22);
   const obj=new T.Object3D(),eye=point(s-44);
   obj.position.copy(point(s,x,2.35));obj.lookAt(eye.x,obj.position.y,eye.z);
   obj.updateMatrix();signs.setMatrixAt(i,obj.matrix);
   posts.put(point(s,x,.72),.14,2.15,.14,0x6a6c64,sample(s).h);
  });
  signs.computeBoundingSphere();scene.add(signs);
 }
 posts.flush(scene);
}
function ground(scene:T.Scene,land:Land,compose:boolean,floor?:T.Material,bluff?:T.Material,soil?:T.Material,forest?:ReturnType<typeof uplandForest>){
 const {height,station,near,nx,nz,x0,z0,step}=land,faces=new Faces();
 const tint=new T.Color(),stoneTint=new T.Color();
 const copses=new Props();
 for(let gz=0;gz<nz-1;gz+=66)for(let gx=0;gx<nx-1;gx+=66){
  const stride=min(66,nx-1-gx)+1;
  // Preserve the exact surface around the road. Each tile shares its boundaries.
  for(let j=gz;j<=min(gz+66,nz-1);j++)for(let i=gx;i<gx+stride;i++){
   const k=j*nx+i,s=station[k],y=height[k],x=x0+step*i,z=z0+step*j;
   const dx=i<nx-1?height[k+1]-y:y-height[k-1],dz=j<nz-1?height[k+nx]-y:y-height[k-nx];
   const slope=Math.hypot(dx,dz),direction=(6.8-.88*dx+.26*dz)/Math.hypot(dx,10,dz);
   const seam=sin(.16*y+.025*x+.044*z)+.51*sin(.27*y-.068*z);
   const rock=sm(slope,6,17);
   const light=.62+.76*max(0,direction)+.08*Math.tanh(direction*2)+.04*sin(.033*x+.029*z)+
    (.02+rock*.079)*seam;
   tint.copy(rgb(0x234b48)).lerp(rgb(0x738656),sm(direction,.03,1)*sm(y,550,1180));
   if(near[k]<158&&s>4070&&s<5110)tint.lerp(rgb(near[k]<44?0xb5ad94:0x8d9685),(1-sm(near[k],32+12*sin(x*.045),125+23*sin(z*.073)))*sm(s,4072,4200)*(1-sm(s,4950,5070)));
   else if(near[k]<80)tint.lerp(rgb(s<2180?0x849553:s>9400?(compose?0x748448:0xadba56):s>5000?0x476857:0x777c65),1-sm(near[k],26,80));
   stoneTint.copy(rgb(0x44565a)).lerp(rgb(0x968a77),sm(direction,-.13,.67));
   tint.lerp(stoneTint,rock);
   if(compose&&rock>0){
    const split=sin(.091*x+.135*z+.042*y)+.44*sin(.187*y-.35*z+.29*x);
    tint.lerp(rgb(split<-.55?0x313f3b:0x495658),rock*(.38+.21*cos(y*.109+.053*x)+.13*split));
   }
   if(s>9350&&s<9790&&near[k]<44&&y<sample(s).y-3)tint.lerp(rgb(0x574f45),.58);
   // Exposed gaps between shelves are fractured stone like the ledges,
   // including where the coarse hillside meets the back of the cutting.
   if(forest&&near[k]<155&&slope>5){
    const weight=max(windowAt(s,2200,3460,80),windowAt(s,9750,10275,84));
    tint.lerp(rgb(0x414c49),weight*sm(slope,5,16)*(1-sm(near[k],95,155))*.82);
   }
   forest?.paint(k,x,y,z,slope,direction,tint,i>gx&&j>gz);
   valleyMist(tint,x,y,z,slope);
   // Retain the H2 study for the in-game comparison.
   if(compose&&!forest&&near[k]>73&&y>604&&y<1300&&!cultivated(x,z)){
    const strand=sin(.012*x+.024*z+sin(.014*x))+.87*cos(.029*x-.008*z+.039*y)+.51*sin(.048*x+.063*z);
    const damp=sm(strand+.22*cos(k*7.14),-.69,1.6)*(1-sm(slope,7,15));
    tint.lerp(rgb(direction>.45?0x435a33:0x133637),damp*.56);
    if(i>gx&&j>gz&&strand+.81*sin(k*2.17)>.94&&slope<10.8){
     const dx=x+4.5*cos(k*6.83),dz=z+4.5*sin(k*3.64);
     const pine=sin(x*.024-z*.022)+.72*sin(.42*k)>.82;
     const h=(pine?17:13)+6*cos(13.5*k),r=(pine?7:13)+3*sin(5.13*k);
     const c=direction<.22?0x1d3e37:sin(k*2.86)>.23?0x4b6739:0x32543c;
     copses.put(new V(dx,land.at(dx,dz)+h*.22,dz),r,h,r*1.18,c,k,pine?spike:stone,.19*sin(k));
    }
   }
   if(!compose&&i>gx&&j>gz&&near[k]>82&&y>599&&y<1190&&slope<8&&
    sin(.016*x+.023*z)+cos(.029*x-.008*z)+.54*sin(k*2.17)>1.03){
    const h=14+7*cos(13.5*k),r=8+2*sin(5.13*k);
    copses.put(new V(x,y+h*.28,z),r,h,r,direction>.6?0x40613f:0x254540,k,spike);
   }
   const n=faces.vertex(new V(x,y,z),tint,light);
   if(i>gx&&j>gz)faces.pair(n-stride-1,n-stride,n-1,n);
  }
  const a=x0+gx*step,b=z0+gz*step;
  const nearCreek=a<2700&&a+66*step>1160&&b<2370&&b+66*step>1490;
  const nearSpan=a<3310&&a+66*step>1890&&b<1020&&b+66*step>0;
  const garden=b<550&&b+66*step> -920&&(a<1550||a+66*step>1990);
  if(forest)forest.flush(faces,nearCreek?floor:nearSpan?bluff:garden?soil:undefined);
  else {faces.flush(scene);copses.flush(scene);}
 }
 ranges(scene,compose);
}
function light(s:number){
 const wood=sm(s,5000,5300)*(1-sm(s,8070,8580));
 return galleryShade(s)*(.78+.24*sm(s,7800,9140)-wood*.17)*(1-(.14+wood*.26)*sm(sin(s*.26)+sin(s*.092),.25,1.21));
}
function highway(scene:T.Scene,land:Land,compose:boolean,wood?:T.Material,floor?:T.Material,loam?:T.Material){
 const f=new Faces(),p=new Props();
 const soil=new Faces(),bank=new Faces();
 const asphalt=new Faces(),ribbon:number[]=[];
 const pavement=compose?sunThroughPiers:light;
 for(let s=-30;s<ridgeEnd;){
  if(s===fordBed[0])s=fordBed[1];
  const span=deck(s)&&s<bridge[1];
  const t=s+2,a=width(s),b=width(t);
  const textured=!!wood;
  const lit=(at:number)=>textured&&at>1700&&at<1930?.64+.36*pavement(at):pavement(at);
  const strip=(x1:number,x2:number,x3:number,x4:number,color:number,y=0,shade=1,edgeA=a,edgeB=b)=>{
   const paint=y>0?1:0;
   if(textured)ribbon.push(x1,s,paint,edgeA,x2,s,paint,edgeA,x3,t,paint,edgeB,x4,t,paint,edgeB);
   (textured?asphalt:f).quad(point(s,x1,y),point(s,x2,y),point(t,x3,y),point(t,x4,y),color,lit(s)*shade,lit(t)*shade);
  };
  const from=laneLines(s),to=laneLines(t);
  const dash=(s+36)%12<6;
  // Build separate ribbons so paint follows the banking on either side.
  // Warm yellow picks out the same through line as each passing lane ends.
  const line=(u:number,v:number,r:number,color:number,light:number)=>
   strip(u-r,u+r,v-r,v+r,color,.029,light);
  const joint=span&&!wood&&s%10===0;
  if(dash)line(from.shift,to.shift,.092,0xffcb52,1.38);
  for(const side of [-1,1]){
   const u=from.edge*side,v=to.edge*side;
   strip(0,u,0,v,span?joint?0x89887f:0x787a78:0x6e757e);
   const outer=side*rim(s,side),next=side*rim(t,side);
   const shoulder=shoulderAt(s+1,side);
   if(!shoulder)strip(u,outer,v,next,span?joint?0x797971:0x696d6c:0x606770,0,1,abs(outer),abs(next));
   line(u,v,.105,0xfffbea,1.43);
   const l=from.shift+side*laneWidth,r=to.shift+side*laneWidth;
   if(dash&&side*(u-l)>.48&&side*(v-r)>.48)line(l,r,.087,0xfffae7,1.33);
   const edge=point(s,outer),end=point(t,next);
   if(!span){
    const shelf=point(s,outer+1.8*side,-.22),shelfEnd=point(t,next+1.8*side,-.22);
    const ledge=openSide(s,side)>.12;
    const tint=ledge?0xb6b19f:s>5000&&s<8500?0x686c53:s>1550&&s<4200?0x928c7c:0x95a457;
    const field=loam&&(s<1550||s>9550)?bank:f;
    if(shoulder){
     const mesh=textured?asphalt:f,attrs=textured?ribbon:undefined;
     const a=vergeBed(mesh,attrs,shoulder,s,u,outer,lit(s),tint);
     const b=vergeBed(mesh,attrs,shoulder,t,v,next,lit(t),tint);
     for(let j=0;j<b-a-1;j++)mesh.pair(a+j,a+j+1,b+j,b+j+1);
     vergeClumps(f,shoulder,s,(outer+next)*.5);
    }else field.quad(edge,shelf,end,shelfEnd,tint,.83);
    if(!(textured&&side<0&&hasFooting(s))){
     const retaining=(m:number,edge:number,top:T.Vector3)=>{
      if(!openSide(m,side))return top;
      return point(m,edge+side*4.6,-.22-10*openSide(m,side));
     };
     const foot=retaining(s,outer,shelf),footEnd=retaining(t,next,shelfEnd);
     if(foot!==shelf||footEnd!==shelfEnd){
      f.quad(shelf,foot,shelfEnd,footEnd,0x736f63,s%12===0?.72:.85);
     }
     const apron=floor&&side>0&&s>=3440&&s<4120?soil:field;
     apron.quad(foot,land.apron(s,side),footEnd,land.apron(t,side),ledge?0x776f66:tint,.83);
     if(ledge&&s%12===0){
      const support=point(s,outer+side*2.3);
      const depth=max(1,support.y-land.at(support.x,support.z)+5);
      support.y-=depth*.5+.28;
      p.put(support,1.3,depth,1.25,0x898277,sample(s).h);
     }
    }
   }
   const rail=(m:number,x:number,h:number)=>point(m,x,h);
   const top=railHeight;
   const paint=span?0xba4f32:0xd6dfdc;
   f.quad(rail(s,outer,top-.27),rail(s,outer,top),rail(t,next,top-.27),rail(t,next,top),paint,.81);
   f.quad(rail(s,outer,top),rail(s,outer+side*.17,top),rail(t,next,top),rail(t,next+side*.17,top),0xfff0c8);
   if(s%6===0){
    const h=sample(s).h,post=outer+side*.11;
    p.put(point(s,post,.36),.2,.94,.21,0x566064,h);
    if(s%18===0){
     p.put(point(s,post,.94),.23,.54,.23,0xfffbe6,h);
     p.put(point(s,post,1.01),.25,.22,.25,side>0?0xf37830:0xffc12c,h);
    }
   }
  }
  if(s%400===0){
   bank.flush(scene,loam);
   f.flush(scene);p.flush(scene);
   if(wood&&ribbon.length){
    const geometry=asphalt.geometry();
    geometry.setAttribute('ribbon',new T.Float32BufferAttribute(ribbon,4));
    const mesh=new T.Mesh(geometry,wood);
    mesh.receiveShadow=true;scene.add(mesh);
    ribbon.length=0;
   }
  }
  s=t;
 }
 soil.flush(scene,floor);bank.flush(scene,loam);
 const half=width(finish),size=half/15,post=half+1.18;
 for(let row=0;row<3;row++)for(let i=-15;i<15;i++){
  const s=finish+row*size;
  f.quad(point(s,i*size,.045),point(s,(i+1)*size,.045),point(s+size,i*size,.045),point(s+size,(i+1)*size,.045),
   (i+row)%2?0xfff6e1:0x233035);
 }
 if(wood){f.flush(scene);return;}
 const h=sample(finish).h;
 for(const side of [-1,1])p.put(point(finish,side*post,3.35),1.28,10.2,1.25,0xb54631,h);
 p.put(point(finish,0,8.35),post*2+1.28,1.8,1.25,0xb54631,h);
 for(let i=-12;i<=12;i++)p.put(point(finish,i*half/12,8.35),.79,.81,1.3,i%2?0xfff9da:0x303c40,h);
 f.flush(scene);p.flush(scene);
}
function crossing(scene:T.Scene,land:Land){
 const [a,b]=bridge,p=new Props(),h=sample(a).h;
 const offset=rim(a,1)+1.56;
 for(const s of bridge){
  const abutment=point(s),height=abutment.y-land.at(abutment.x,abutment.z)+13;
  p.put(point(s,0,-height/2-.25),2*offset+1,height,6,0x898578,h);
 }
 for(const side of [-1,1]){
  const x=side*offset;
  for(const s of [a+28,b-28]){
   p.put(point(s,x,4),2.05,53,2.52,0xc2553a,h);
   const v=point(s,x),deep=v.y-land.at(v.x,v.z)+12;
   p.put(point(s,x,-(deep+2)/2),3.6,deep-2,5,0xa29c8b,h);
   if(side>0)for(const y of [8.7,26.7])p.put(point(s,0,y),2*offset+2.24,1.75,2.6,0x9b3828,h);
  }
  const cable=(s:number)=>point(s,x,s<a+28?2+(s-a)*.98:s>b-28?2+(b-s)*.98:4.6+24.84*((s-(a+b)/2)/147)**2);
  for(let s=a;s<b;s+=7){
   p.beam(cable(s),cable(s+7),.51,0x9a3b25);
   p.beam(point(s,x,-1),cable(s),.205,0x693e32);
   p.beam(point(s,x,.47),point(s+7,x,.47),.24,0xb84f34);
   p.beam(point(s,x,-1),point(s+7,x,-1),1.15,0x543e37);
   // The lower chord and diagonal bracing keep the silhouette readable from the cedars.
   p.beam(point(s,x,-4.5),point(s+7,x,-4.5),.62,0x9a3b25);
   p.beam(point(s,x,-1),point(s+3.5,x,-4.5),.45,0x97361f);
   p.beam(point(s+3.5,x,-4.5),point(s+7,x,-1),.45,0x97361f);
   if(side>0)p.put(point(s+3.5,0,-.71),2*offset,1.36,7.01,0x5f5b50,h);
  }
 }
 p.flush(scene);
}
function buildings(scene:T.Scene,compose:boolean,land:Land,grove?:Grove,concrete?:T.Material){
 const props=new Props();
 if(compose){if(!grove)workYards(scene);feeders(scene);}
 // One working platform at each end, with space between the shed and the rail.
 if(!compose)for(const [s,x,w,l] of [[85,24,12,27],[128,31,15,22],[11876,31,24,52],[11941,30,22,35],[11980,38,15,22],[11932,70,33,85]]){
  const h=sample(s).h,scale=s<500?1:1.5;
  const base=point(s,Math.max(x,rim(s,1)+w*.5+12));
  base.y=sample(s).y+(x===70?14:0);
  const box=(dx:number,dy:number,dz:number,a:number,b:number,c:number,tint:number,roll=0)=>
   props.put(new V(base.x+dx*cos(h)+dz*sin(h),base.y+dy,base.z+dx*sin(h)-dz*cos(h)),a,b,c,tint,h,undefined,roll);
  const depth=x===70?36:12;
  box(-3,-depth/2,0,w+13,depth,l+6,0x968b78);
  box(0,2.8*scale,0,w,5.6*scale,l,0xe5cfaa);
  for(const sign of [-1,1])box(sign*w*.25,5.6*scale+w*.06,0,w*.57,.54,l+2,0xd55534,-sign*.245);
  for(let i=-l*.39;i<l*.43;i+=6)box(-w*.5,2.1*scale,i,.26,4.2*scale,4.6,0x425759);
  if(s===11876)box(8,12,13,2.6,26,2.6,0x994630);
 }
 // A truncated, higher approach and its exposed pier overlook the ford.
 if(grove&&concrete)oldCrossing(scene,land,grove,concrete);
 else for(const s of [4154,4184,4214]){
  const x=-25-(s-4154)*.54,h=sample(s).h+.43;
  props.put(point(s,x,5),9,1.6,30,0x9c9788,h);
  props.put(point(s,x,-3),4,15,4,0x817b6f,h);
 }
 props.flush(scene);
}
function plants(scene:T.Scene,land:Land,compose:boolean,forest:boolean,grove?:Grove,estate?:OrchardLight,cliff?:CliffLight){
 const crops=grove&&estate?grow(scene,land,grove,estate):undefined;
 if(compose){
  fruitTerraces(scene,land,crops);teaSlopes(scene,land,forest,crops);
  if(grove&&crops&&cliff)upperTeaGarden(scene,land,grove,crops,cliff);
  if(!forest){ravineGroves(scene,land);cedars(scene,land);}
  uplandFarms(scene,land,crops);
  crops?.verge();
  if(estate)teaRail(scene,land,estate);
 }
 const p=new Props();
 let seed=6341;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let s=0;s<finish;s+=6){
  if(s%480===0)p.flush(scene);
  const grove=s<2100,cedar=s>4990&&s<8470,tea=s>9470;
  // Advance the same seed even where the detailed bank replaces these props.
  const detailed=forest&&(s>=2100&&s<5000||s>=8400&&s<9600);
  if(compose&&(grove||tea||cedar||s>=3450&&s<fordBed[0]||s>=9210&&s<9470))continue;
  if(s>8666&&s<9210)continue;
  const h=sample(s).h;
  for(const side of [-1,1]){
   if((s<165||s>11800)&&side>0)continue;
   if(openSide(s,side)>.05||(side>0&&cut(s)>.03))continue;
   if(side>0&&headland(s)){
    const pos=point(s,rim(s,side)+24+3*sin(s*.19));
    const h=10+4*cos(.15*s);
    pos.y=land.at(pos.x,pos.z)+h*.31;
    if(!forest)p.put(pos,8,h,8,0x345440,s,spike);
    continue;
   }
   if(s>=2100&&s<=4990){
    const fordZone=ford(s)>.1;
    const d=rand()*16+6,r=2+rand()*4;
    const v=point(s,(rim(s,side)+d)*side);
    const high=rand()*r+1;
    v.y=land.at(v.x,v.z)+high*.16;
    const roll=rand()*.22-.11;
    if(!detailed&&(s<fordBed[0]||s>fordBed[1]))p.put(v,r,high,r*1.5,0x95948a,h,stone,roll);
    if(fordZone||rand()<.6)continue;
   }
   for(let row=0;row<(cedar?4:grove?3:2);row++){
    if(tea&&side===1&&s<11520)continue;
    if(tea&&row===0){
     for(let k=0;k<7;k++){
      const v=point(s,side*(rim(s,side)+7+3.1*k));
      const soil=land.at(v.x,v.z);
      const crown=k<3?v.y-.2-k*.38:soil;
      const root=max(0,crown-1.26-soil+.5);
      v.y=crown-root*.5;
      p.put(v,2.26,2.52+root,6.52,k%2?0x6e923a:0x8fa635,h);
     }
     continue;
    }
    if(!cedar&&!grove&&rand()<.72||grove&&s<520&&side<0&&row>0||cedar&&sin(s*.022+side*2)>.76&&row<2)continue;
    const at=s+rand()*4;
    // H1's low conical crowns need extra setback behind the hairpin boards.
    const behindGuide=cedar&&!row&&marked.some(b=>b.hairpin&&side===(b.right?-1:1)
      &&at>b.entry-35&&at<b.entry+52);
    const d=rim(at,side)+(behindGuide?9:5)+row*(grove?10:14)+rand()*4,v=point(at,d*side);
    if(d>25&&!land.clear(v,4))continue;
    const height=cedar?15+rand()*20:grove?4+rand()*3:7+rand()*7;
    const size=cedar?5+rand()*5:grove?5+rand()*2:7+rand()*3;
    if(detailed)continue;
    const soil=land.at(v.x,v.z),y=d<16?v.y-1.8:soil-.8;
    // Keep the canopy at the road edge, but root the trunk in the actual slope.
    const base=min(y-height*.08,soil-.5),top=y+height*.7;
    v.y=(base+top)/2;p.put(v,.5,top-base,.5,0x695646,h);
    v.y=y+height*.78;
    p.put(v,size,height*(cedar?.89:.72),size,cedar?rand()<.5?0x2e574a:0x355e4b:grove?0x778f40:0x526e43,h,cedar?spike:stone);
    if(cedar&&row<2){
     // Leave clearance for the low tier above the outside shoulder.
     v.x+=side*.55*cos(h);v.z+=side*.55*sin(h);
     v.y-=height*.23;p.put(v,size*1.18,height*.57,size*1.18,0x264d42,h,spike);
    }
   }
  }
 }
 // Glimpses of a second bend through the finish gate. Stagger the stand
 // at the back so the road disappears around the spur from both approaches.
 if(!forest)for(let s=finish;s<ridgeEnd;s+=4){
  const d=s-finish,h=sample(s).h;
  for(const side of [-1,1])for(let j=0;j<9;j++){
   const t=d+j*31+side*12;
   const hedge=j<5&&d<295+16*cos(.037*d+side);
   if(side>0&&d<48||!hedge&&d<92||side<0&&d>91&&d<212)continue;
   const off=hedge?6+j*4:9+6*j+3*cos(t*7);
   const v=point(s,side*(rim(s,side)+off));
   const y=land.at(v.x,v.z);
   if(hedge){
    const top=max(y+1.8,v.y+1.1-.26*j);
    v.y=(top+y-1)/2;
    p.put(v,3.2,top-y+1,5.7,j%2?0x6e923a:0x8fa635,h);
   }else if(d>355||side>0&&sin(t*5.49)<.33+.5*cos(.044*d+side)){
    const height=14+7*sin(.57*t)+3*cos(.42*t);
    v.y=y+height*.34;
    p.put(v,height*.52,height,height*.52,sin(t*1.3)<.4?0x284a3f:0x42603f,t,spike);
   }
  }
 }
 p.flush(scene);
 return crops?.update;
}

export function buildWorld(scene:T.Scene,compose=false,forest=false,handset=false,maps?:ReturnType<typeof prepareMaps>){
 const morning=compose?daybreak(handset?maps?.cloud??cloudNoise():undefined):undefined;
 const sky=new T.Mesh(new T.SphereGeometry(7800,40,20),morning?morningSky(morning):new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`varying vec3 ray;void main(){
   vec3 n=normalize(ray);float v=clamp(n.y*1.7,0.,1.);
   float d=distance(n,normalize(vec3(.94,.26,-.24)));
   vec3 sky=mix(vec3(.79,.86,.84),vec3(.095,.39,.68),pow(v,.58));
   gl_FragColor=vec4(mix(sky,vec3(1.25,1.07,.78),.57*exp(-d*5.)+.43*(1.-smoothstep(.026,.029,d))),1.);
   #include <colorspace_fragment>
  }`
 }));
 sky.renderOrder=10;scene.add(sky);
 if(!compose){
  scene.fog=new T.FogExp2(0xc4d8dd,.000326);
  const sun=new T.DirectionalLight(0xffecc9,2.25);sun.position.set(.94,.65,-.24);
  scene.add(sun,new T.HemisphereLight(0xe7f7ff,0xf5d5b4,1.64));
 }
 const first=scene.children.length;
 const land=makeLand();
 if(forest)shapeTeaSpur(land);
 const grain=forest&&morning?maps?.grain??forestGrain():undefined;
 const shower=grain&&morning?mountainShower(scene,morning):undefined;
 const cliff=grain&&morning?cliffLight(morning,grain):undefined;
 const estate=grain&&morning?orchardLight(morning,grain):undefined;
 const kit=grain&&morning?forestKit(morning,grain):undefined;
 const hillsAt=scene.children.length;
 const grove=grain&&morning&&kit?ravineGrove(scene,kit,morning,grain,handset):undefined;
 const upland=grove&&morning&&grain?uplandForest(scene,land,grove,morning,grain):undefined;
 ground(scene,land,compose,cliff?.floor,cliff?.bluff,estate?.soil,upland);
 const hills=scene.children.slice(hillsAt);
 watercourses(scene,land,compose,!!grain);
 const foam=grain?whitewater():undefined;
 const river=grain&&morning&&foam?creekLight(morning,grain,foam.map,maps?.pebbles):undefined;
 const splash=river?wheelSpray(scene):undefined;
 const waterClock=floodplain(scene,land,morning,river);
 if(river)fallMist(scene,land,river);
 const paving=grain&&morning?cedarPavement(morning,grain):undefined;
 const falls=grove&&morning&&cliff&&grain?windCliff(scene,land,grove,cliff,morning,grain):undefined;
 if(grove&&cliff&&foam){
  cliffGarden(scene,land,cliff,grove);valleyTrees(land,grove);sculptBanks(land,grove,foam.wake);
 }
 const paint=grain&&morning?cedarReflection(morning,grain):undefined;
 // Include the static carriageway and supports. Traffic, bend guides and
 // moving structures have their own visibility and are never in this list.
 const roadAt=scene.children.length;
 highway(scene,land,compose,paving,cliff?.floor,estate?.soil);
 if(cliff&&grove)roadFootings(scene,land,cliff,grove);
 hills.push(...scene.children.slice(roadAt));
 const wind=grain&&morning&&cliff?windBridge(scene,land,morning,grain,cliff.column):undefined;
 if(!wind)crossing(scene,land);
 rockCuts(scene,land,compose,cliff?.shale,grove);shelter(scene,land,cliff);
 buildings(scene,compose,land,grove,cliff?.concrete);
 const updateCrops=plants(scene,land,compose,!!grain,grove,estate,cliff);
 brakeBoards(scene);gorge(scene,land);
 if(estate)mountainYards(scene,estate);
 ancientTrail(scene,land,compose,grove,cliff?.stonework);
 if(handset)grove?.canopy();
 const cedarsAt=scene.children.length;
 const updateForest=kit?cedarForest(scene,land,kit,handset):undefined;
 hills.push(...scene.children.slice(cedarsAt));
 const light=morning&&morningLight(scene,first,morning);
 const shadowSun=handset&&morning?new V():undefined;
 const sight=handset&&forest?hillsideView(land,hills):undefined;
 const guides=bendGuides(scene,marked,guidePoint);
 const update=(s:number,camera:T.Camera,seconds=0,x=0,yaw=0,speed=0)=>{
  sky.position.copy(camera.position);guides.update(s);waterClock(seconds);
  shower?.(s);falls?.(seconds);wind?.(seconds);
  splash?.(s,x,yaw,speed,seconds);
  sight?.restore();
  updateForest?.(camera);grove?.update(camera);
  sight?.update(camera);
  updateCrops?.(camera);paint?.update(s);
  const moved=light?.(s);
  // Keep direct light, fog and reflections live. At 1,830 m from the
  // centre a 0.00045 rad turn shifts the projection by under one texel.
  // Compare to the last render so slow changes accumulate.
  if(moved&&shadowSun&&morning){
   if(shadowSun.distanceToSquared(morning.sun)<.00045**2)return false;
   shadowSun.copy(morning.sun);
  }
  return moved;
 };
 // A viewport change also redraws the grid or paused view. Keep distance
 // limits from the same eye and recompute just the camera-dependent mask.
 const reframe=sight?(camera:T.Camera)=>{sight.restore();sight.update(camera);}:undefined;
 return Object.assign(update,{finishCar:paint?.finishCar,reframe});
}
