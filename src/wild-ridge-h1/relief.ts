import * as T from 'three';
import type {CliffLight} from './cliff-light';
import {galleryHardware} from './gallery-hardware';
import {bridgePoint,cut,gorgeBed,gorgeZ,riverX,waterY,windowAt,type Land} from './land';
import {gallery,point,rim,sample} from './route';
import {Faces,Props,rgb,spike,stone} from './mesh';
import type {Grove} from './ravine-grove';

const V=T.Vector3;
const {cos,sin,abs,max,min,PI}=Math;
const {smoothstep:sm,lerp,clamp}=T.MathUtils;

// A folded ridgeline has a foreground slope facing the valley, a shoulder and
// a broken summit. The three ranges have independent depths and silhouettes.
export function ranges(scene:T.Scene,compose=false){
 const faces=new Faces();
 const n=compose?672:448;
 for(let band=0;band<3;band++){
  const summit=(a:number)=>{
   const w=a+band*2.71+.021*sin(13*a);
   const teeth=abs(sin(7*w+sin(3*w)))+.24*abs(sin(23*w))+.094*abs(sin(58*w));
   const spur=compose?78*sin(w*17+band)+36*sin(w*38)+17*cos(w*97)-80:0;
   return 1320+band*448+125*cos(w*6)+205*sin(3*w+1.8)-260*teeth+spur;
  };
  const at=(i:number,j:number)=>{
   const a=i*PI*2/n,t=j/18,w=a+band*1.83;
   const r=1780+band*785+1550*t+188*sin(6*w)+96*cos(12*w+t)+24*sin(w*31);
   const fold=abs(sin(w*16+sin(w*5)-t*1.9))+.25*abs(cos(w*49+t*3));
   const split=compose?76*abs(sin(44*w+t*3+.82*sin(12*w-t))):0;
   const h=lerp(215,summit(a),Math.pow(t,.72))-sin(t*PI)*(fold*142+29*sin(21*w+t)+split);
   const bearing=a+.15*(1-t)*sin(w*3+1.6);
   return new V(1700+r*sin(bearing),h,620+r*cos(bearing));
  };
  for(let j=0;j<=18;j++)for(let i=0;i<=n;i++){
   const v=at(i,j);
   const m=at(i+1,j).sub(at(i-1,j)).cross(at(i,j+1).sub(at(i,max(0,j-1)))).normalize();
   if(m.y<0)m.negate();
   const shade=clamp(.47*m.x+.42*m.y-.14*m.z,.0,1);
   const tone=rgb([0x204147,0x254161,0x335678][band]).clone()
    .lerp(rgb([0x779677,0x86a69e,0x8eb1b8][band]),shade*sm(j,2,19));
   if(compose)tone.lerp(rgb([0x244352,0x53677e,0x768291][band]),.31);
   const k=faces.vertex(v,tone,.69+.32*j/18);
   if(j&&i)faces.pair(k-n-2,k-n-1,k-1,k);
  }
  faces.flush(scene);
 }
}

// Carve alternating seams and ledges into the uphill side. The lower face is
// always outside the collision envelope. Only high rock may cantilever over it.
export function wallPoint(land:Land,s:number,j:number,compose=false,detailed=false){
 const weight=cut(s),foot=rim(s,1),wave=sin(.081*s)+.46*sin(.237*s)+.21*sin(.52*s);
 const wall=windowAt(s,2840,2970,92);
 const rise=weight*(46+14*sin(.024*s)+5*wave+23*windowAt(s,2030,2250,90));
 const seam=sin(.016*s)*1.65+wave*.64;
 const lip=wall*10+windowAt(s,1780,1930,100)*3;
 const offsets=[1,1.4,2.8,1.9,3.1,2.25,1.1-lip,3.4-lip,2.7-lip,5.8-lip*.7,5.1-lip*.72,10,17,26,33];
 const heights=[-4,.2,4,4.35,7.5,7.95,10.5,13.5,14,19,19.7,25,32,39,44];
 const base=offsets[j]+(1.7+sin(.16*s+j*.07))*(1+.39*wave);
 // Fractures tilt across adjacent seams. Keep the extra depth on the
 // mountain side of the original rock at driver and camera height.
 const seamS=s+1.25*j+.68*sin(.2*s+.3*j);
 const fissure=compose?weight*sm(s,1910,1965)*(1-sm(j,10,14)):0;
 const slice=1.1-.95*cos(.17*seamS)-.46*sin(.64*seamS)+.28*sin(1.41*s-j*.76);
 // Weather out selected seams into sloping flutes. Material is only
 // removed on the mountain side, retaining the underside of the overhang.
 const weathering=detailed&&j>1&&j<11?weight*windowAt(s,1940,3470,36):0;
 const scar=sm(sin(s*.089+j*.46)+.56*sin(.226*s-.1*j)+.38*cos(.64*s+j*.3),-.33,.97);
 const erode=weathering*scar*(1.8+.58*cos(s*.131+j))*((j===3||j===5||j===8)?1.51:.72);
 const d=foot+(j===14?36:base+(1-weight)*1.8)+fissure*max(.04,slice)+erode;
 const p=point(s,d);
 const ground=land.at(p.x,p.z);
 const y=sample(s).y+sample(s).bank*foot;
 const v=heights[j];
 const local=v<=0?v:v+seam*min(1,v/8)+(rise-44)*max(0,(v-20)/24);
 p.y=lerp(min(ground-1,y-3),y+local,weight);
 p.y+=fissure*sm(j,1,6)*(1.18*sin(.097*s)+.75*cos(.203*s)+.42*sin(.61*s+.25*j));
 if(weathering){
  const shift=sin(s*.073)+.64*sin(s*.169)+.28*cos(s*.547);
  const strata=sin(s*.227+j*.12)+.62*cos(s*.613-j*.28);
  p.y+=weathering*(1.48*shift+.51*strata)*sm(j,1,5)*(1-wall*.94)*(1-sm(j,8,11));
 }
 if(j>10)p.y=lerp(p.y,ground-3,sm(j,10,14));
 return p;
}

export function rockCuts(scene:T.Scene,land:Land,compose=false,slateFinish?:T.Material,grove?:Grove){
 const f=new Faces(),trees=new Props();
 const seams=[0x514e48,0x867e6f,0x484648,0x99917d,0x696154,0x706454,0x9b937f,0x565146,0xb0a48a,0x615a4f,0xa79d87,0x665f51,0x697458,0x4b6449];
 const slate=[0x465052,0x7b7870,0x394346,0x8f8878,0x605c53,0x707464,0x8d8b7e,0x415054,0xa99a86,0x485047,0x93867a,0x5a625b,0x68684f,0x405439];
 let prev:T.Vector3[]=[];
 for(let s=1528;s<=3624;s+=compose?2:4){
  const row=Array.from({length:15},(_,j)=>wallPoint(land,s,j,compose,!!slateFinish));
  if(prev.length){
   for(let j=0;j<14;j++){
    const crinkle=.10*sin(s*.066+j*.21)+.05*cos(s*.32-j*.17);
    const slant=row[j].clone().sub(prev[j]).normalize();
    const light=.79+.26*slant.z+crinkle;
    const shadow=windowAt(s,gallery[0],gallery[1],6)*(1-sm(j,2,6))*.67;
    const seep=compose?sm(sin(.057*s-.16*j)+.63*sin(.18*s+.57*j)+.4*cos(.43*s+.15*j),.5,1.75):0;
    const value=(j<6?.73:1)*(1-shadow)*light*(1-.35*seep);
    const face=sin(.168*s+.22*j)+.72*sin(.42*s+.76*j);
    const lit=compose?value*(.9+.26*face):value;
    const pigment=slateFinish&&j<11?(face<-.27?0x747069:0x87867b):compose?slate[j]:seams[j];
    f.quad(prev[j],prev[j+1],row[j],row[j+1],pigment,lit,lit*(.94+.12*sin(.39*s+j*.12)));
   }
  }
  if(!slateFinish&&s%12===0&&cut(s)>.85&&sin(.033*s)>.13){
   const x=row[12].clone();x.y+=3;trees.put(x,6,12+3*sin(s),6,0x345440,s*.41,spike);
  }
  if(compose&&!slateFinish&&cut(s)>.94&&s%4===0){
   // Pockets in the low seams collect water and trailing plants.
   if(s>1950)for(const j of [3,5,7,10]){
    const t=s+j*1.64,u=sin(t*.073)+.71*sin(t*.245)+.31*cos(.58*s);
    if(u<.52||j>5&&s>=2760&&s<=3030)continue;
    const v=row[j].clone(),b=sin(1.56*t),r=1.6+.36*b;
    trees.put(v,r*1.57,r*.93,5.5,0x4b5640,sample(s).h,stone,.19*b);
    v.y+=.51;
    trees.put(v,r*1.38,1.05+.43*u,5.85,b>.3?0x6a803b:0x355638,sample(s).h,stone,.31*b);
    if(u>1.09){
     const a=sample(s).h;v.x-=.7*cos(a);v.z-=.7*sin(a);v.y-=.98;
     trees.put(v,1.42,2.74+b,.97,0x465f34,t,stone,.14*b);
    }
   }
   // Exposed strata break up above the gallery and the camera.
   for(const j of [9,11,12]){
    const a=.022*s+j*2.23;
    if(sin(a)+.64*cos(s*.12+j)<.03||s<1938&&j===9)continue;
    const v=row[j].clone(),h=sample(s).h,k=sin(.62*s-j);
    const r=(j===9?2.2:4.4)+k;
    trees.put(v,1.77*r,r,3.34*r,k>0?0x78766b:0x605d52,h+.12*k,stone,.45*k);
    if(k<.36){
     v.y+=.51*r;
     trees.put(v,r*1.14,r*.73,r*2.15,0x3e5735,h,stone,-.37);
    }
   }
  }
  if(s%360===0){f.flush(scene,slateFinish);trees.flush(scene);}
  prev=row;
 }
 f.flush(scene,slateFinish);trees.flush(scene);
 if(compose)upperCuts(scene,land,slateFinish,grove);
}

// Above the cut, a rough upper face catches light when viewed across
// the next switchback. Sample in the land grid, not along a wide road
// offset, which would fold inside the small right-hand radius at 2.76 km.
function upperCuts(scene:T.Scene,land:Land,slateFinish?:T.Material,grove?:Grove){
 const f=new Faces(),p=new Props();
 const {step,nx,x0,z0,station,near}=land;
 const veining=(x:number,y:number,z:number)=>sin(.089*x+.163*z-.021*y)+
  .54*sin(.248*x+.118*z+.041*y)+.32*cos(.417*x-.36*z);
 for(let k=0;k<station.length;k++){
  const s=station[k],d=near[k];
  if(s<1760||s>3510||d<16||d>132)continue;
  const x=x0+step*(k%nx),z=z0+step*Math.floor(k/nx);
  // Lift at grid vertices, interpolate at the half-step. Adjacent tiles
  // share every border point, and the unlifted rim is buried in the slope.
  const lift=(i:number,u:number,v:number)=>{
   const at=station[i],road=sample(at),y=land.height[i];
   if((u-road.x)*cos(road.h)+(v-road.z)*sin(road.h)<0)return 0;
   const height=windowAt(y-road.y,49,106,28);
   const grain=veining(u,y,v),ridge=abs(sin(.036*u+.024*v-.004*y+sin(.05*v)));
   return height*(7+13*ridge+3.8*grain)*windowAt(at,1980,3330,140)*windowAt(near[i],42,88,19);
  };
  const sw=lift(k,x,z),se=lift(k+1,x+step,z);
  const nw=lift(k+nx,x,z+step),ne=lift(k+nx+1,x+step,z+step);
  if(max(sw,se,nw,ne)<=2)continue;
  const spot=(a:number,b:number)=>{
   const u=x+a*step*.5,v=z+b*step*.5;
   const offset=lerp(lerp(sw,se,a*.5),lerp(nw,ne,a*.5),b*.5);
   const tooth=sin(u*.56+v*.34)*(a%2+b%2)*1.91;
   return new V(u,land.at(u,v)+offset-2.8+tooth*sm(offset,2,6),v);
  };
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const a=spot(i,j),b=spot(i+1,j),c=spot(i,j+1),e=spot(i+1,j+1);
   const side=b.clone().sub(a).cross(c.clone().sub(a)).normalize().negate();
   const g=veining(a.x,a.y,a.z),sun=max(0,.94*side.x+.38*side.y-.24*side.z);
   const moss=sin(a.x*.062+a.z*.087)+cos(a.y*.129-a.z*.036);
   const tint=side.y>.51&&moss>-.28?0x3f5940:g<-.34?0x394849:g>.8?0x706e66:0x4e5959;
   const seam=(q:T.Vector3)=>.9+.19*sin(q.y*.41+.084*q.x-.03*q.z)+.14*sin(q.y*.23+.15*q.z);
   const light=.64+.55*sun+.13*g;
   f.quad(a,b,c,e,tint,light*seam(a),light*seam(c));
   if(a.y<=land.at(a.x,a.z)||side.y<.54||moss<-.66)continue;
   const r=7.8+2.32*cos((a.x+a.z)*.33);
   if(grove){
    grove.crown(a,.79*r,a.x);
    if(g>.23&&moss>.12&&sin(a.x*.25+a.z*.4)>.26)grove.pine(a,2*r,a.z);
    continue;
   }
   p.put(a,r*1.9,r,r*2.3,0x264636,a.x,stone,g*.24);
   if(g>.1){
    a.y+=.35*r;
    p.put(a,r*1.5,r*.97,r*1.38,sun>.39?0x506733:0x365641,a.z,stone);
    if(moss>.06&&sin(a.x*.25+a.z*.4)>.26){
     a.y+=.3*r;
     p.put(a,r*.77,1.85*r,r*.76,0x25453b,a.z,spike,.15*g);
    }
   }
  }
 }
 f.flush(scene,slateFinish);p.flush(scene);grove?.flush();
}

// A rockfall shelter on the first descent. Use the same stations for the
// sunlight bands, column bases, and the actual edges of its sloping roof.
export function galleryShade(s:number){
 const inside=windowAt(s,gallery[0],gallery[1],4);
 const stripe=sm(Math.cos((s-gallery[0])*PI/8),.46,.94);
 return 1-inside*(.54+.13*stripe)-.36*windowAt(s,2840,2970,60);
}
export function sunThroughPiers(s:number){
 const inside=windowAt(s,gallery[0],gallery[1],4);
 const slot=sm(cos((s-gallery[0]-6)*PI/8),-.46,.6);
 return 1-inside*(.67-.45*slot)-.44*windowAt(s,2840,2970,60);
}
export function shelter(scene:T.Scene,land:Land,art?:CliffLight){
 const p=new Props(),f=new Faces();
 const [start,stop]=gallery;
 // Reserve an unobstructed sightline to the exit chevrons between
 // the rail and the outer columns, even from the left shoulder.
 const column=(s:number)=>-rim(s,-1)-3.9;
 const left=(s:number)=>column(s)-1.45;
 const right=(s:number)=>rim(s,1)+6;
 for(let s:number=start;s<=stop;s+=4){
  const h=sample(s).h;
  const out=column(s);
  if((s-start)%16===0){
   const foot=point(s,out),depth=Math.max(3,foot.y-land.at(foot.x,foot.z)+3);
   p.put(point(s,out,-depth*.5),1.8,depth,2.1,0x777666,h);
   p.put(point(s,out,3.65),1.03,8.4,1.21,0xb1aa97,h);
   p.put(point(s,out,.48),1.5,2.3,1.67,0x878474,h);
   // The beams slope with the road, from the outer column into the cut.
   p.beam(point(s,out-.66,7.42),point(s,right(s),7.42),.91,0x8a8577);
   p.beam(point(s,out,5.3),point(s,out+2.4,7.43),.77,0x979481);
   if(!art){
    p.put(point(s,out,1.62),1.1,.38,1.29,0xe1ae50,h);
    p.put(point(s,rim(s,1)-2.1,6.94),.33,.08,2.74,0xffdda0,h);
   }
  }
  if(s===stop)break;
  const t=s+4;
  const top=(at:number,y:number)=>point(at,left(at),y);
  for(const y of [7.8,8.85]){
   f.quad(top(s,y),point(s,right(s),y),top(t,y),point(t,right(t),y),y===7.8?0x4b4944:0xa8a081);
  }
  f.quad(top(s,7.8),top(s,8.85),top(t,7.8),top(t,8.85),0xddd6c3);
 }
 for(const s of [start,stop]){
  f.quad(point(s,left(s),7.8),point(s,right(s),7.8),point(s,left(s),8.85),point(s,right(s),8.85),0xb0a68d);
 }
 if(art){
  const shell=new T.Group();shell.name='明隧道';scene.add(shell);
  p.flush(shell,art.column);f.flush(shell,art.concrete);
  galleryHardware(scene,column,left,right,art);
 }else{p.flush(scene);f.flush(scene);}
}

// The visible river runs from the ford down the valley. On the north wall
// overlapping narrow sheets follow the triangulated surface into the tributary.
export function watercourses(scene:T.Scene,land:Land,compose=false,detailed=false){
 const f=new Faces(),p=new Props();
 for(let z=-1400;z<1945;z+=5){
  const edge=(v:number,side:number,row:number)=>{
   const w=(20+5*sin(.027*v)+1.1*sin(.168*v))*sm(1984-v,0,74);
   const span=w+11+8*sin(.055*v+.8*side)+7*cos(.025*v+1.5*side);
   const x=riverX(v)+side*[0,w,span,span+12][row];
   const y=waterY(v)-3;
   if(row===3)return new V(x,land.at(x,v)-1.3,v);
   return new V(x,row<2?y:y+.75+.52*cos(.19*v+side),v);
  };
  for(const side of [-1,1]){
   const a=[0,1,2,3].map(i=>edge(z,side,i)),b=[0,1,2,3].map(i=>edge(z+5,side,i));
   f.quad(a[0],a[1],b[0],b[1],0x459eaa,.88+.13*sin(.054*z));
   f.quad(a[1],a[2],b[1],b[2],0xaeaa91,.76+.08*sin(.073*z*side));
   f.quad(a[2],a[3],b[2],b[3],0x898d6e,.75);
   if(z>1520){
    const v=a[1].clone().lerp(a[2],.56+.42*cos(z*3+side));
    const r=3.9+2.4*cos(z+side)+1.2*sin(z*.27);
    p.put(v,r*1.3,r,1.5*r,0x696f69,z*.3,stone);
   }
  }
 }
 p.flush(scene);
 for(let x=1730;x<3180;x+=5){
  const p=(u:number,side:number)=>{
   const z=gorgeZ(u);
   return new V(u,gorgeBed(u)+3,z+side*(16+3*sin(.065*u)));
  };
  f.quad(p(x,-1),p(x,1),p(x+5,-1),p(x+5,1),0x579d9b);
 }
 if(detailed){f.flush(scene);return;}
 if(compose)cascadeWall(scene,land);
 for(const [axis,radius,top] of [[131,6.8,126],[145,3.9,127],[116,1.8,138],[156,1.4,151]]){
  for(let z=top;z<476;z+=3){
   function edge(u:number,side:number){
    const span=sm(u,top,top+40)+.18*sm(u,188,252)+.25*sm(u,310,442);
    const fan=compose?1+.27*sin(.045*u+axis)+.33*sm(u,268,342):1;
    const x=fallsAxis(u,axis,compose)+side*radius*span*fan*(1+.045*sin(u*.42+axis));
    const toe=463-u,rock=bridgePoint(toe,x);
    const fall=sm(u,145,183)*(1-sm(u,205,248));
    const cleft=compose?sm(u,top,top+14):1;
    const v=bridgePoint(toe-cleft*(4+6*fall+(compose?4.2*sm(u,152,238):0)),x);
    v.y=land.at(rock.x,rock.z)+lerp(3.8,.6,sm(u,432,466));
    if(compose)v.y-=4.8*(1-cleft);
    return v;
   }
   for(const [lo,hi,tint] of [[-1,-.91,0xdaf2eb],[-.91,-.32,0x92c6ce],[-.32,.28,0xc6e5e4],[.28,.47,0xe6f6ee],[.47,1,0xa8d4d8]]){
    const shade=(u:number)=>.92+.07*cos(u*.19+axis+lo)+.14*sm(u,220,258)*(1-sm(u,275,310))
      +(compose?.12*sin(u*.69+axis+lo*2)-.21*sm(u,242,375):0);
    f.quad(edge(z,lo),edge(z,hi),edge(z+3,lo),edge(z+3,hi),tint,shade(z),shade(z+3));
   }
  }
 }
 f.flush(scene);
}

export function fallsAxis(u:number,axis:number,compose:boolean){
 const main=axis+3*sin(u*.032);
 if(!compose)return main;
 const split=sm(u,172,227)*(1-sm(u,304,377));
 return main+split*(axis<140?-8:9)+.76*cos(.128*u+axis)+4.7*cos(.049*u);
}

// Use the same gorge coordinates for the exposed flanks and the waterfall
// seen from the orchard. Stepped buttresses run down past bridge level.
function cascadeWall(scene:T.Scene,land:Land){
 const p=new Props(),f=new Faces();
 const level=bridgePoint(0,0).y,rows=87;
 for(let x=40;x<=300;x+=4){
  for(let j=0;j<rows;j++){
   const u=133+3*j;
   const a=463-u,w=sin(.14*x+.053*u)+.56*cos(.28*x-.11*u)+.41*sin(x*.45+.117*u);
   const q=bridgePoint(a,x),y=land.at(q.x,q.z);
   const coverage=sm(a,82,137)*(1-sm(a,271,330))*sm(x,40,86)*(1-sm(x,228,300));
   const d=abs(x-fallsAxis(u,134,true));
   const wet=1-sm(d,12,45);
   const out=coverage*(5.9+3.8*w+1.75*cos(u*.29+x*.13))*(1-.92*wet);
   const v=bridgePoint(a-out,x,y-level-6*(1-coverage));
   const k=f.vertex(v,d<32?0x314449:w>.03?0x57615c:0x435151,.77+.24*w+.12*cos(.033*x+.51*u));
   if(x>40&&j)f.pair(k-rows-1,k-rows,k-1,k);
   if(coverage<.26||j%2===0||d<37||w<.48||cos(u*7+x*3.42)<.21)continue;
   // Embed the long axis into the face. Keep the throat of both falls open.
   const r=(11+5*cos(u*.21+x*.38))*coverage;
   const rock=bridgePoint(a-out*.43,x,y-level);
   p.put(rock,r*2.53,3.32*r,r*1.74,0x434f51,.4*w,stone,.22*w);
   if(w>1&&d>44){
    rock.y+=r*.87;
    p.put(rock,1.94*r,1.03*r,1.83*r,u>290?0x1c3839:0x294631,w,stone,-.28*w);
    rock.y+=r*.41;
    p.put(rock,1.33*r,.84*r,r,u>290?0x305654:0x476139,w+.19,stone,.29*w);
   }
  }
 }
 f.flush(scene);p.flush(scene);
 spray(scene,land);
}

// Wisps at two breaks in the fall. Feather the edges in world space, so
// the plume stays alongside the outlet when the car rounds the headland.
function spray(scene:T.Scene,land:Land){
 const xyz:number[]=[],rgba:number[]=[],indices:number[]=[];
 const color=rgb(0xc9ecf1);
 for(const [along,width,height] of [[157,49,54],[123,78,86]]){
  const center=bridgePoint(along,134),y=land.at(center.x,center.z);
  for(let i=0;i<6;i++){
   const theta=i*2.4;
   for(let j=-5;j<=5;j++)for(let l=-6;l<=6;l++){
    const u=l/6,t=j/5;
    const puff=sin(3.8*t+theta)+.33*sin(11*u+theta);
    const at=along-17-i*3.8+u*width*cos(theta)+5*puff;
    const cross=134+u*width*sin(theta)+9*sin(i*2)+3*puff;
    const q=bridgePoint(at,cross);
    q.y=y+height*t+9*cos(2.61*i)-7*abs(u)+6*puff;
    const fade=(1-sm(u*u+t*t,0,1))*(.13+.057*puff);
    const k=xyz.length/3;
    xyz.push(q.x,q.y,q.z);rgba.push(color.r,color.g,color.b,fade);
    if(j> -5&&l> -6)indices.push(k-14,k-13,k-1,k-13,k,k-1);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));g.setIndex(indices);
 const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
 m.forceSinglePass=true;scene.add(new T.Mesh(g,m));
}
