import {MathUtils,type Scene,Vector3} from 'three';
import {Faces,Props,stone} from './mesh';
import {point,rim,sample} from './route';
import type {Land} from './land';
import type {Crops} from './ridge-crops';

const {sin,cos,min,max}=Math;
const {lerp,smoothstep:sm}=MathUtils;

// Follow the earth apron down to the field rather than floating the
// roadside hedges above the coarser 10 m terrain.
export function plot(land:Land,s:number,side:number,d:number){
 const edge=rim(s,side),v=point(s,(edge+d)*side);
 const soil=land.at(v.x,v.z);
 if(d<16){
  const y=point(s,side*(edge+1.8),-.22).y;
  v.y=max(soil,lerp(y,land.apron(s,side).y,(d-1.8)/14.2));
 }else v.y=soil;
 return v;
}

// Bundles of orchard crowns and windbreaks. Keep fruit below the sightline
// from the starting straight towards the mill across the valley.
function crown(p:Props,v:Vector3,h:number,w:number,k:number,fruit:boolean){
 const at=(x:number,y:number,z:number)=>new Vector3(v.x+x,v.y+y,v.z+z);
 const trunk=at(.075*w*cos(k),h*.53,.074*w*sin(k));
 p.beam(at(0,-1.2,0),trunk,max(.28,h*.046),0x58463d);
 p.put(at(0,h*.61,0),w,h*.66,w*.96,fruit?0x284932:0x1c4137,k,stone,.25);
 const n=fruit?4:6;
 for(let j=0;j<n;j++){
  const a=k+2.4*j,r=w*(.52+.13*sin(a*.85));
  const x=.32*w*sin(a),z=.3*w*cos(a),y=h*(.67+.16*sin(3*a));
  p.put(at(x,y,z),r,.45*h,.97*r,fruit?(j%2?0x637c37:0x496b33):(j%2?0x426943:0x33573b),a,stone,.4*sin(a*5));
  if(j<2)p.beam(trunk,at(x,y,z),h*.033,0x685341);
  if(fruit&&j%2===0){
   const t=at(x*1.7,y*.93,z*1.69);
   p.put(t,.38,.4,.42,0xf49327,a,stone);
  }
 }
}

export function fruitTerraces(scene:Scene,land:Land,crops?:Crops){
 const p=new Props();
 for(let s=0;s<1500;s+=8){
  for(const side of [-1,1]){
   if((s<168&&side>0)||(side<0&&s<320&&s%48>10)||s>1400&&side>0)continue;
   for(let j=0;j<5;j++){
    const k=s*3.11+j*5+side,a=s+2*sin(k*.8);
    const r=7+8.2*j+(1.6+.63*j)*sin(.02*s+side)+.77*cos(k)+(crops&&j===0?1.5:0);
    const v=plot(land,a,side,r);
    if(r>19&&!land.clear(v,1))continue;
    const depth=sm(r,8,40);
    const windbreak=j===3&&sin(.034*s+side)>.36;
    const height=(windbreak?12:5.3)+1.2*sin(k*.9)+2.1*depth;
    if(j>0&&sin(.048*s+side*1.23)+.26*cos(k)<-.7)continue;
    if(crops){
     if(windbreak)crops.shelter(v,height,k);
     else crops.citrus(v,k,height,r<12?side:0,sample(a).h);
    }else crown(p,v,height,windbreak?9:6.71+.88*cos(k),k,!windbreak);
   }
  }
  if(s%248===0){p.flush(scene);crops?.flush();}
 }
 p.flush(scene);crops?.flush();
}

export function ravineGroves(scene:Scene,land:Land){
 const p=new Props();
 // On the descent the entire left bank stays open to the creek. Leave
 // the old bridge head, inland stair and the waterfall axis unobstructed.
 for(const [a,b,side] of [[3460,3970,1],[4020,4110,1],[9212,9460,1]]){
  for(let s=a;s<b;s+=6){
   if(sin(s*.058)+.5*cos(.143*s)<-.46)continue;
   for(const r of [9,23,31]){
    const v=plot(land,s,side,r+2*sin(s));
    if(r>10&&!land.clear(v,2))continue;
    crown(p,v,7+2.7*sin(s*1.52)+r*.18,7+2.6*cos(s*.7+r),s+r,false);
   }
  }
 }
 p.flush(scene);
}

// Each band is a small planted terrace, bent around a spur. Width, row
// direction, access gaps and end points change between strips of land.
function teaStrip(f:Faces,land:Land,side:number,a:number,b:number,count:number,phase:number,crops?:Crops){
 for(let j=0;j<count;j++){
  const start=a+j*(.7+sin(phase)*1.5),end=b-j*(.6+cos(phase));
  const c=sin(j*2.78+phase);
  const top=c<-.2?0x83a63c:c>.6?0xabb745:0x99b33f;
  let last:Vector3[]|undefined;
  for(let s=start;s<=end;s+=crops?1.42:3){
   const base=(s-a)/(b-a);
   const roll=sin(phase+base*3.64)+.4*sin(.041*s+phase);
   const r=5.7+3.53*j+(1.5+j*.37)*roll+2.6*sm(j,4,6);
   const v=plot(land,s,side,r);
   let gap=Math.abs(s-(a*.41+b*.59)+j*1.12+4*sin(.56*j+phase));
   if(crops&&side===1)gap=min(gap,crops.railGap(s,r));
   if((gap<3.3&&j>1)||(r>18&&!land.clear(v,1))){last=undefined;continue;}
   const {h}=sample(s);
   const grade=(plot(land,s,side,r+1.4).y-plot(land,s,side,r-1.4).y)/2.8;
   if(Math.abs(grade)>.95+.08*sin(s*.027+phase)||j>count-2+2*sin(phase+s*.032)){last=undefined;continue;}
   const high=1.4+.11*c+.17*sin(s*.12+j)-.73*(1-sm(min(gap,s-start,end-s),0,5));
   const at=(d:number,y:number)=>new Vector3(v.x+side*d*cos(h),v.y+y+d*grade*.64,v.z+side*d*sin(h));
   if(crops){
    const k=4.36*s+2*j;
    const radius=1.33+.068*sin(2.6*s+j)+.043*cos(k);
    const y=high+.12*sin(s*1.63+j)+.07*cos(k);
    const row=[at(-.79,-.74),at(-radius,.43*y),at(-.9*radius,.81*y),at(-.41*radius,y),at(.26*radius,y+.066*cos(k)),at(.88*radius,.84*y),at(radius,.36*y),at(.74,-.76)];
    crops.hedge(f,row,!last,j,s,phase);
    last=row;
    continue;
   }
   const row=[at(-1.27,-1.3),at(-1.24,high*.53),at(-.81,high*.88),at(.53,high),at(1.22,.71*high),at(1.23,-1.3)];
   if(last){
    const shade=.83+.084*sin(.067*s+.54*j)+.08*cos(.031*s+phase);
    for(let k=0;k<5;k++){
     const tone=k===2?top:k===1?0x608631:k===3?0x728d2d:0x365626;
     f.quad(last[k],last[k+1],row[k],row[k+1],tone,shade);
    }
   }
   last=row;
  }
 }
}
export function teaSlopes(scene:Scene,land:Land,wind=false,crops?:Crops){
 const f=new Faces(),p=new Props();
 for(const [side,start,end,rows] of [
  [1,9510,9690,8],[1,9820,10020,9],[1,10032,10212,12],
  [1,10238,10492,11],[-1,10315,10575,9],[-1,10595,10880,16],
  [1,10540,10723,14],[1,10730,10980,17],[-1,10914,11134,11],
  [1,10994,11244,18],[1,11250,11496,17],[-1,11280,11505,8],
  [1,11505,11760,13],[-1,11542,11749,11],[-1,11760,11995,11]
 ]){
  teaStrip(f,land,side,start,end,rows,start*.035,crops);
  if(crops)crops.flushRows(f);
  else f.flush(scene);
  // A windbreak punctuates the footpaths. Keep the approach to the factory open.
  if(side===1&&start>10300&&start<11600)for(let i=0;i<rows/2;i++){
   const r=28+3.28*i,a=start*.41+end*.59-i*1.12;
   const v=plot(land,a,side,r);
   if(!land.clear(v,5))continue;
   if(crops)crops.shelter(v,8.6+2*sin(i+start),i+end);
   else crown(p,v,9+3*sin(i+start),7+cos(i),i+end,false);
  }
  // The H3 exit bank already supplies the first windbreak.
  if(start>11500&&side<0||wind&&start===9510)continue;
  for(let i=0;i<4;i++){
   // Look across the inside of the first right to the 100 m board for
   // the short left. Keep the windbreak behind the tea rows here.
   const setback=side>0&&start===9820?34:12;
   const v=plot(land,start-5+i*3,side,setback+i*7.1);
   if(i>1&&!land.clear(v,4))continue;
   if(crops)crops.shelter(v,8.1+3*cos(i+end),start+i);
   else crown(p,v,8.1+3*cos(i+end),6.62+i,start+i,false);
  }
  crops?.flush();
 }
 if(crops){
  teaStrip(f,land,-1,11992,12273,5,.9,crops);
  teaStrip(f,land,1,12052,12291,6,1.63,crops);
  crops.flushRows(f);
  return;
 }
 // Anchor the high pad on a planted bank seen side-on after the last bend.
 for(let i=0;i<19;i++){
  const v=plot(land,11770+i*4.6,1,28+11*(i%4));
  crown(p,v,8+6*(i%3)+2.6*cos(i),10+i%3,i*3.8,false);
 }
 p.flush(scene);
}
