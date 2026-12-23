import * as T from 'three';
import {bridgePoint,cut,gorgeBed,gorgeZ,riverX,waterY,windowAt,type Land} from './land';
import {gallery,point,rim,sample} from './route';
import {Faces,Props,rgb,spike,stone} from './mesh';

const V=T.Vector3;
const {cos,sin,abs,max,min,PI}=Math;
const {smoothstep:sm,lerp,clamp}=T.MathUtils;

// A folded ridgeline has a foreground slope facing the valley, a shoulder and
// a broken summit. The three ranges have independent depths and silhouettes.
export function ranges(scene:T.Scene){
 const faces=new Faces();
 const n=448;
 for(let band=0;band<3;band++){
  const summit=(a:number)=>{
   const w=a+band*2.71+.021*sin(13*a);
   const teeth=abs(sin(7*w+sin(3*w)))+.24*abs(sin(23*w))+.094*abs(sin(58*w));
   return 1320+band*448+125*cos(w*6)+205*sin(3*w+1.8)-260*teeth;
  };
  const at=(i:number,j:number)=>{
   const a=i*PI*2/n,t=j/18,w=a+band*1.83;
   const r=1780+band*785+1550*t+188*sin(6*w)+96*cos(12*w+t)+24*sin(w*31);
   const fold=abs(sin(w*16+sin(w*5)-t*1.9))+.25*abs(cos(w*49+t*3));
   const h=lerp(215,summit(a),Math.pow(t,.72))-sin(t*PI)*(fold*142+29*sin(21*w+t));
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
   const k=faces.vertex(v,tone,.69+.32*j/18);
   if(j&&i)faces.pair(k-n-2,k-n-1,k-1,k);
  }
  faces.flush(scene);
 }
}

// Carve alternating seams and ledges into the uphill side. The lower face is
// always outside the collision envelope. Only high rock may cantilever over it.
export function wallPoint(land:Land,s:number,j:number){
 const weight=cut(s),foot=rim(s,1),wave=sin(.081*s)+.46*sin(.237*s)+.21*sin(.52*s);
 const wall=windowAt(s,2840,2970,92);
 const rise=weight*(46+14*sin(.024*s)+5*wave+23*windowAt(s,2030,2250,90));
 const seam=sin(.016*s)*1.65+wave*.64;
 const lip=wall*10+windowAt(s,1780,1930,100)*3;
 const offsets=[1,1.4,2.8,1.9,3.1,2.25,1.1-lip,3.4-lip,2.7-lip,5.8-lip*.7,5.1-lip*.72,10,17,26,33];
 const heights=[-4,.2,4,4.35,7.5,7.95,10.5,13.5,14,19,19.7,25,32,39,44];
 const base=offsets[j]+(1.7+sin(.16*s+j*.07))*(1+.39*wave);
 const d=foot+(j===14?36:base+(1-weight)*1.8);
 const p=point(s,d);
 const ground=land.at(p.x,p.z);
 const y=sample(s).y+sample(s).bank*foot;
 const v=heights[j];
 const local=v<=0?v:v+seam*min(1,v/8)+(rise-44)*max(0,(v-20)/24);
 p.y=lerp(min(ground-1,y-3),y+local,weight);
 if(j>10)p.y=lerp(p.y,ground-3,sm(j,10,14));
 return p;
}

export function rockCuts(scene:T.Scene,land:Land,compose=false){
 const f=new Faces(),trees=new Props();
 const seams=[0x514e48,0x867e6f,0x484648,0x99917d,0x696154,0x706454,0x9b937f,0x565146,0xb0a48a,0x615a4f,0xa79d87,0x665f51,0x697458,0x4b6449];
 let prev:T.Vector3[]=[];
 for(let s=1528;s<=3624;s+=4){
  const row=Array.from({length:15},(_,j)=>wallPoint(land,s,j));
  if(prev.length){
   for(let j=0;j<14;j++){
    const crinkle=.10*sin(s*.066+j*.21)+.05*cos(s*.32-j*.17);
    const slant=row[j].clone().sub(prev[j]).normalize();
    const light=.79+.26*slant.z+crinkle;
    const shadow=windowAt(s,gallery[0],gallery[1],6)*(1-sm(j,2,6))*.67;
    const seep=compose?sm(sin(.057*s-.16*j)+.63*sin(.18*s+.57*j)+.4*cos(.43*s+.15*j),.5,1.75):0;
    const value=(j<6?.73:1)*(1-shadow)*light*(1-.35*seep);
    f.quad(prev[j],prev[j+1],row[j],row[j+1],seams[j],value,value*(.94+.12*sin(.39*s+j*.12)));
   }
  }
  if(s%12===0&&cut(s)>.85&&sin(.033*s)>.13){
   const x=row[12].clone();x.y+=3;trees.put(x,6,12+3*sin(s),6,0x345440,s*.41,spike);
  }
  if(compose&&cut(s)>.94){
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
  if(s%360===0){f.flush(scene);trees.flush(scene);}
  prev=row;
 }
 f.flush(scene);trees.flush(scene);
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
export function shelter(scene:T.Scene,land:Land){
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
   p.put(point(s,out,1.62),1.1,.38,1.29,0xe1ae50,h);
   p.put(point(s,rim(s,1)-2.1,6.94),.33,.08,2.74,0xffdda0,h);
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
 p.flush(scene);f.flush(scene);
}

// The visible river runs from the ford down the valley. On the north wall
// overlapping narrow sheets follow the triangulated surface into the tributary.
export function watercourses(scene:T.Scene,land:Land){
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
 for(const [axis,radius,top] of [[131,6.8,126],[145,3.9,127],[116,1.8,138],[156,1.4,151]]){
  for(let z=top;z<476;z+=3){
   function edge(u:number,side:number){
    const span=sm(u,top,top+40)+.18*sm(u,188,252)+.25*sm(u,310,442);
    const x=axis+3*sin(u*.032)+side*radius*span*(1+.045*sin(u*.42+axis));
    const toe=463-u,rock=bridgePoint(toe,x);
    const v=bridgePoint(toe-4-6*sm(u,145,183)*(1-sm(u,205,248)),x);
    v.y=land.at(rock.x,rock.z)+lerp(3.8,.6,sm(u,432,466));
    return v;
   }
   for(const [lo,hi,tint] of [[-1,-.91,0xdaf2eb],[-.91,-.32,0x92c6ce],[-.32,.28,0xc6e5e4],[.28,.47,0xe6f6ee],[.47,1,0xa8d4d8]]){
    const shade=(u:number)=>.92+.07*cos(u*.19+axis+lo)+.14*sm(u,220,258)*(1-sm(u,275,310));
    f.quad(edge(z,lo),edge(z,hi),edge(z+3,lo),edge(z+3,hi),tint,shade(z),shade(z+3));
   }
  }
 }
 f.flush(scene);
}
