import * as T from 'three';
import {bendGuides} from '../arcade/bend-guides';
import {bridge,deck,finish,ford,point,rim,sample,turns,water,width} from './route';
import {Faces,Props,rgb,spike,stone} from './mesh';
import {makeLand,type Land} from './land';

const {sin,cos,abs,min,max,PI}=Math;
const {smoothstep:sm}=T.MathUtils;
const V=T.Vector3;
export const marked=turns.filter(([,l,d])=>abs(d)/l>.14).map(([s,l,d])=>({
 entry:s-l/2,right:d>0,length:l,sharp:abs(d)/l>.4,hairpin:abs(d)>145
}));
function ground(scene:T.Scene,land:Land){
 const {height,station,near,nx,nz,x0,z0,step}=land,faces=new Faces();
 for(let gz=0;gz<nz-1;gz+=66)for(let gx=0;gx<nx-1;gx+=66){
  const stride=min(66,nx-1-gx)+1;
  // Preserve the exact surface around the road. Each tile shares its boundaries.
  for(let j=gz;j<=min(gz+66,nz-1);j++)for(let i=gx;i<gx+stride;i++){
   const k=j*nx+i,s=station[k],y=height[k],x=x0+step*i,z=z0+step*j;
   const dx=(height[k+1]??y)-y,dz=(height[k+nx]??y)-y;
   const light=.85+.32*Math.tanh((dx-dz)/9)+.10*sin(.029*x+.014*z);
   let tint=y<660?0x638679:y>940?0x9caf6f:0x587d67;
   if(near[k]<115&&s>4080&&s<5020)tint=near[k]<44?0xb5ad94:0x8d9685;
   else if(max(abs(dx),abs(dz))>7)tint=s>=2100&&s<4170?0x847e71:0x667673;
   else if(near[k]<80)tint=s<2180?0x849553:s>9400?0xadba56:s>5000?0x476857:0x777c65;
   const n=faces.vertex(new V(x,y,z),tint,light);
   if(i>gx&&j>gz)faces.pair(n-stride-1,n-stride,n-1,n);
  }
  faces.flush(scene);
 }
 // Distant folds outside the driveable valley.
 for(let ring=0;ring<3;ring++){
  const r=3750+ring*990;
  for(let i=0;i<240;i++){
   const ridge=(j:number,h:number)=>{
    const a=j*PI/120;
    const y=1510+ring*325+214*sin(7*a+ring)+137*sin(21*a+ring*3)+49*sin(53*a);
    return new V(1680+r*sin(a),h?y:260,420+r*cos(a));
   };
   faces.quad(ridge(i,0),ridge(i,1),ridge(i+1,0),ridge(i+1,1),[0x56737c,0x688397,0x8d9eac][ring],.82+.09*sin(i),.9);
  }
  faces.flush(scene);
 }
}
function light(s:number){
 const wood=sm(s,5000,5300)*(1-sm(s,8070,8580));
 return (.72+.28*sm(s,7800,9140)-wood*.17)*(1-(.14+wood*.26)*sm(sin(s*.26)+sin(s*.092),.25,1.21));
}
// The drivable shallows and adjacent channel meet at the exact same wetted edge.
function stream(f:Faces,s:number,side:number){
 const shoreline=(u:number)=>{
  const wet=water(u,side*width(u));
  const gap=(1-sm(wet,0,.18))*(9+4*sin(u*.04+side));
  const breadth=(15+4*cos(u*.07+side))*sm(u,4204,4300)*(1-sm(u,4840,4976));
  const land=point(u,side*(width(u)+gap),-.11*gap+.012);
  const far=point(u,side*(width(u)+gap+breadth),-1.9);
  const rim=point(u,side*(width(u)+gap+breadth+4),-3.6);
  return {land,far,rim};
 };
 const a=shoreline(s),b=shoreline(s+1);
 f.quad(a.land,a.far,b.land,b.far,0x5ea9ae,.82+.08*sin(.48*s));
 f.quad(a.far,a.rim,b.far,b.rim,0xa5beb1);
}
function gravelBar(f:Faces,s:number){
 const vertex=(u:number,i:number)=>{
  const x=i*width(u)/11,w=water(u,x);
  const mixed=rgb(0xd7c6ac).clone().lerp(rgb(0x68b4bb),sm(w,0,.33)).lerp(rgb(0x54a6b5),w);
  const crest=sm(sin(u*.85+x*.57+.3*sin(x*3)),.84,1);
  return f.vertex(point(u,x),mixed,.73+.04*sin(u*.26+i)+w*(.12+.41*crest));
 };
 for(let i=-11;i<11;i++)f.pair(vertex(s,i),vertex(s,i+1),vertex(s+1,i),vertex(s+1,i+1));
 stream(f,s,-1);stream(f,s,1);
}
function highway(scene:T.Scene,land:Land){
 const f=new Faces(),p=new Props();
 for(let s=-30;s<finish+170;){
  const gravel=s>=4204&&s<4976,span=deck(s)&&s<bridge[1];
  const t=s+(gravel?1:2),a=width(s),b=width(t);
  const strip=(x1:number,x2:number,x3:number,x4:number,color:number,y=0,shade=1)=>
   f.quad(point(s,x1,y),point(s,x2,y),point(t,x3,y),point(t,x4,y),color,light(s)*shade,light(t)*shade);
  if(gravel){
   gravelBar(f,s);
  }else{
   strip(-a,a,-b,b,span?0x797a77:0x737882);
   if(!span&&s%12>=0&&s%12<6)strip(-.087,.087,-.087,.087,0xffce56,.028,1.35);
   if(span&&s%10===0)strip(-a,a,-b,b,0x8c8b82,.006);
  }
  for(const side of [-1,1]){
   const outer=side*rim(s,side),next=side*rim(t,side);
   const edge=point(s,outer),end=point(t,next);
   if(!span){
    strip(a*side,outer,b*side,next,0xbba98d);
    const shelf=point(s,outer+1.8*side,-.22),shelfEnd=point(t,next+1.8*side,-.22);
    const tint=gravel?0xbdafa0:s>5000&&s<8500?0x686c53:s>2050&&s<4200?0x928c7c:0x95a457;
    f.quad(edge,shelf,end,shelfEnd,tint,.83);
    f.quad(shelf,land.apron(s,side),shelfEnd,land.apron(t,side),tint,.83);
   }
   if(!gravel)strip((a-.31)*side,(a-.105)*side,(b-.31)*side,(b-.105)*side,0xfffcdf,.029,1.48);
   const rail=(m:number,x:number,h:number)=>point(m,x,h);
   const top=span?1.13:gravel?.36:.8;
   const paint=span?0xba4f32:gravel?0x8b7763:0xd6dfdc;
   f.quad(rail(s,outer,top-.27),rail(s,outer,top),rail(t,next,top-.27),rail(t,next,top),paint,.81);
   if(!gravel)f.quad(rail(s,outer,top),rail(s,outer+side*.17,top),rail(t,next,top),rail(t,next+side*.17,top),0xfff0c8);
   if(s%6===0){
    const h=sample(s).h,post=outer+side*.11;
    p.put(point(s,post,.36),.2,.94,.21,gravel?0xa67b4f:0x566064,h);
    if(s%18===0||gravel){
     p.put(point(s,post,.94),.23,.54,.23,0xfffbe6,h);
     p.put(point(s,post,1.01),.25,.22,.25,side>0?0xf37830:0xffc12c,h);
    }
   }
  }
  if(s%400===0){f.flush(scene);p.flush(scene);}
  s=t;
 }
 for(let row=0;row<3;row++)for(let i=-8;i<8;i++){
  const s=finish+row*.78;
  f.quad(point(s,i*.78,.035),point(s,(i+1)*.78,.035),point(s+.78,i*.78,.035),point(s+.78,(i+1)*.78,.035),
   (i+row)%2?0xfff6e1:0x233035);
 }
 for(const side of [-1,1])p.put(point(finish,side*7.55,3.7),1,8,1,0xb54631,sample(finish).h);
 p.put(point(finish,0,7.35),16.2,1.4,1,0xb54631,sample(finish).h);
 for(let i=-8;i<=8;i++)p.put(point(finish,i*.87,7.35),.65,.68,1.03,i%2?0xfff9da:0x303c40,sample(finish).h);
 f.flush(scene);p.flush(scene);
}
function crossing(scene:T.Scene){
 const [a,b]=bridge,p=new Props(),h=sample(a).h;
 for(const side of [-1,1]){
  const x=side*5.15;
  for(const s of [a+28,b-28]){
   p.put(point(s,x,4),2.05,53,2.52,0xc2553a,h);
   p.put(point(s,x,-16),3.6,29,5,0xa29c8b,h);
   if(side>0)for(const y of [8.7,26.7])p.put(point(s,0,y),12.6,1.75,2.6,0x9b3828,h);
  }
  const cable=(s:number)=>point(s,x,s<a+28?2+(s-a)*.98:s>b-28?2+(b-s)*.98:4.6+24.84*((s-(a+b)/2)/147)**2);
  for(let s=a;s<b;s+=7){
   p.beam(cable(s),cable(s+7),.32,0x873e2b);
   p.beam(point(s,x,-1),cable(s),.116,0x633934);
   p.beam(point(s,x,.47),point(s+7,x,.47),.24,0xb84f34);
   p.beam(point(s,x,-1),point(s+7,x,-1),1.15,0x543e37);
   if(side>0)p.put(point(s+3.5,0,-.71),10.4,1.36,7.01,0x5f5b50,h);
  }
 }
 p.flush(scene);
}
function buildings(scene:T.Scene){
 const props=new Props();
 // One working platform at each end, with space between the shed and the rail.
 for(const [s,x,w,l] of [[85,24,12,27],[128,31,15,22],[11876,31,24,52],[11941,30,22,35],[11980,38,15,22],[11932,70,33,85]]){
  const h=sample(s).h,scale=s<500?1:1.5;
  const base=point(s,x);base.y=sample(s).y+(x===70?14:0);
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
 for(const s of [4154,4184,4214]){
  const x=-25-(s-4154)*.54,h=sample(s).h+.43;
  props.put(point(s,x,5),9,1.6,30,0x9c9788,h);
  props.put(point(s,x,-3),4,15,4,0x817b6f,h);
 }
 props.flush(scene);
}
function plants(scene:T.Scene,land:Land){
 const p=new Props();
 let seed=6341;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let s=0;s<finish+130;s+=6){
  if(s%480===0)p.flush(scene);
  const grove=s<2100,cedar=s>4990&&s<8470,tea=s>9470;
  if(s>8775&&s<9210)continue;
  const h=sample(s).h;
  for(const side of [-1,1]){
   if(s>12000||(s<165||s>11800)&&side>0)continue;
   if(s>=2100&&s<=4990){
    const fordZone=ford(s)>.1,cliff=!fordZone&&side>0&&s<3970&&sin(.011*s)>.08;
    const d=cliff?7:rand()*16+6,r=cliff?9+rand()*5:2+rand()*4;
    const v=point(s,(rim(s,side)+d)*side);
    const high=cliff?14+rand()*13:rand()*r+1;
    v.y=(cliff?v.y-1.9:land.at(v.x,v.z))+high*.16;
    p.put(v,r,high,cliff?20:r*1.5,cliff?0x736f68:0x95948a,h,stone,rand()*.22-.11);
    if(fordZone||cliff||rand()<.6)continue;
   }
   for(let row=0;row<(cedar?4:grove?3:2);row++){
    if(tea&&side===1&&s<11520)continue;
    if(tea&&row===0){
     for(let k=0;k<7;k++){
      const v=point(s,side*(rim(s,side)+7+3.1*k));
      if(k<3)v.y-=.2+k*.38;
      else v.y=land.at(v.x,v.z);
      p.put(v,2.26,2.52,6.52,k%2?0x6e923a:0x8fa635,h);
     }
     continue;
    }
    if(!cedar&&!grove&&rand()<.72||grove&&s<520&&side<0&&row>0||cedar&&sin(s*.022+side*2)>.76&&row<2)continue;
    const at=s+rand()*4,d=rim(at,side)+5+row*(grove?10:14)+rand()*4,v=point(at,d*side);
    if(d>25&&!land.clear(v,4))continue;
    const height=cedar?15+rand()*20:grove?4+rand()*3:7+rand()*7;
    const size=cedar?5+rand()*5:grove?5+rand()*2:7+rand()*3;
    v.y=d<16?v.y-1.8:land.at(v.x,v.z)-.8;
    const y=v.y;
    v.y=y+height*.31;p.put(v,.5,height*.78,.5,0x695646,h);
    v.y=y+height*.78;
    p.put(v,size,height*(cedar?.89:.72),size,cedar?rand()<.5?0x2e574a:0x355e4b:grove?0x778f40:0x526e43,h,cedar?spike:stone);
    if(cedar&&row<2){v.y-=height*.23;p.put(v,size*1.18,height*.57,size*1.18,0x264d42,h,spike);}
   }
  }
 }
 p.flush(scene);
}

export function buildWorld(scene:T.Scene){
 const sky=new T.Mesh(new T.SphereGeometry(7800,40,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`varying vec3 ray;void main(){
   vec3 n=normalize(ray);float v=clamp(n.y*1.7,0.,1.);
   float d=distance(n,normalize(vec3(.94,.26,-.24)));
   vec3 sky=mix(vec3(1.,.88,.68),vec3(.19,.56,.84),pow(v,.55));
   gl_FragColor=vec4(mix(sky,vec3(1.25,1.07,.78),.57*exp(-d*5.)+.43*(1.-smoothstep(.026,.029,d))),1.);
   #include <colorspace_fragment>
  }`
 }));
 sky.renderOrder=10;scene.add(sky);
 scene.fog=new T.FogExp2(0xd9e1ce,.00043);
 const sun=new T.DirectionalLight(0xffecc9,2.25);sun.position.set(.94,.65,-.24);
 scene.add(sun,new T.HemisphereLight(0xe7f7ff,0xf5d5b4,1.64));
 const land=makeLand();
 ground(scene,land);highway(scene,land);crossing(scene);buildings(scene);plants(scene,land);
 const guides=bendGuides(scene,marked,(s,side)=>point(s,side*(rim(s,side)+.62)));
 return (s:number,camera:T.Camera)=>{sky.position.copy(camera.position);guides.update(s);};
}
