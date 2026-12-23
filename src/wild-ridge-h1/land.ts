import {MathUtils,Vector3} from 'three';
import {bridge,finish,point,rim,sample} from './route';

const {sin,cos,abs,sqrt,floor,max,min}=Math;
const {lerp,smoothstep:sm}=MathUtils;
const step=10,x0=-720,z0=-1430,nx=510,nz=450;
const key=(x:number,z:number)=>z*nx+x;
const ix=(x:number)=>floor((x-x0)/step),iz=(z:number)=>floor((z-z0)/step);
export const windowAt=(s:number,a:number,b:number,l:number)=>sm(s,a-l,a)*(1-sm(s,b,b+l));
export const cut=(s:number)=>windowAt(s,1640,3510,110);
export const openSide=(s:number)=>max(windowAt(s,1550,3490,130),windowAt(s,7940,8720,65),windowAt(s,9300,10200,105));
export const gallery=[1728,1920] as const;
export const riverX=(z:number)=>1610+.145*z+52*sin(.006*z)+23*cos(.011*z);
export const waterY=(z:number)=>412+z*.088;
const mid=sample((bridge[0]+bridge[1])/2);
export const gorgeZ=(x:number)=>mid.z+Math.tan(mid.h)*(x-mid.x)+16*sin((x-mid.x)*.009);
const ridge=(v:number)=>1-abs(sin(v));
// Vary the length and steepness of the spurs. The west bluff overlooks the
// lower road; on the opposite wall the bridge cuts across a tributary.
function mountain(x:number,z:number){
 const u=x-riverX(z),q=abs(u);
 const fold=sin(z*.0041+x*.0016+.38*sin(x*.003-z*.003))+.28*sin(.0067*x+.0098*z);
 const peaks=44*fold+24*ridge(x*.011+z*.006+fold)+7*sin(x*.015-z*.023)+1.9*cos(x*.05+z*.043);
 const crag=sm(z,240,710)*(1-sm(z,1530,2220))*(1-sm(x,585,1110+90*fold));
 const west=824-.099*z-.035*x+max(0,-x)*.45+crag*(443+116*fold+141*ridge(x*.005-z*.004));
 const east=968-.157*z+.08*(x-2530)+sm(x,3220,4280)*(333+180*fold+147*ridge(x*.002+z*.004));
 const floor=waterY(z)-8;
 const orchard=windowAt(x,0,1020,440)*windowAt(z,-100,260,380);
 const mass=(u<0?west:east)+peaks*(1-.91*orchard);
 const g=gorgeZ(x);
 const gully=abs(z-g),base=lerp(floor,mass,sm(q,20,360+fold*77));
 const bed=waterY(g)-8+.15*(x-1690);
 const rock=lerp(base,min(base,bed),sm(x,1690,1940)*(1-sm(x,3140,3630))*(1-sm(gully,19,210+fold*30)));
 // The exposed flank above the bridge feeds the falls. Keep the tea road
 // on the far side of the spur and leave a notch for its approach.
 const rim=122+24*sin(.013*x)+15*ridge(.025*x);
 const spur=sm(x,2310+.31*z,2650+.14*z)*(1-sm(x,2890,3650))*sm(z,-167,34)*(1-sm(z,rim,rim+124));
 return lerp(rock,1325+116*fold+67*ridge(.009*x+.002*z),spur);
}

export function makeLand(){
 const height=new Float32Array(nx*nz),station=new Int16Array(nx*nz),near=new Float32Array(nx*nz).fill(Infinity);
 const stamps=new Float32Array(nx*nz);
 for(let s=-30;s<=finish+200;s+=4){
  const {x,z}=sample(s),gx=ix(x),gz=iz(z);
  const onDeck=s>bridge[0]+10&&s<bridge[1]-10;
  for(let j=gz-16;j<=gz+16;j++)for(let i=gx-16;i<=gx+16;i++){
   const k=key(i,j),d=(x-x0-i*step)**2+(z-z0-j*step)**2;
   if(d<near[k]){
    station[k]=s;near[k]=d;stamps[k]=onDeck?0:1;
   }
  }
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const k=key(i,j),x=x0+i*step,z=z0+j*step,s=station[k],d=near[k]=sqrt(near[k]);
  let y=mountain(x,z);
  if(d<160&&stamps[k]){
   const p=sample(s),side=Math.sign((x-p.x)*cos(p.h)+(z-p.z)*sin(p.h));
   const pad=rim(s,side),gravel=s>4120&&s<4990;
   const margin=d-pad;
   const abutment=windowAt(s,bridge[0]+18,bridge[1]-18,33)*(1-sm(d,14,74));
   const bench=p.y+p.bank*side*min(pad,d)-2.95;
   const drop=side<0?openSide(s):0,bluff=side>0?cut(s):0;
   // Keep the outside lip thin and the inside cut backed by real ground.
   // Taper both back into the continuous height field at adjoining spurs.
   const face=sm(margin,8,64)*bluff*(1-sm(margin,64,155));
   y=lerp(bench,y,sm(margin,gravel?41:14,gravel?120:113));
   y=lerp(y,max(y,bench+92+28*sin(.026*s)),face);
   y=lerp(y,min(y,bench-84-19*sin(s*.019)),drop*sm(margin,1.5,48)*(1-sm(margin,58,152)));
   y=lerp(y,min(y,bench-28),abutment);
  }
  if(!stamps[k]&&d<95)y=lerp(y,min(y,sample(s).y-37),1-sm(d,21,95));
  height[k]=y;
 }
 function at(x:number,z:number){
  const i=ix(x),j=iz(z),k=key(i,j);
  if(i<0||i>=nx-1||j<0||j>=nz-1)return mountain(x,z);
  const a=(x-x0)/step-i,b=(z-z0)/step-j;
  // Interpolate the very same two triangles as the rendered ground.
  return a+b<=1?height[k]+a*(height[k+1]-height[k])+b*(height[k+nx]-height[k]):
   height[k+nx+1]+(1-a)*(height[k+nx]-height[k+nx+1])+(1-b)*(height[k+1]-height[k+nx+1]);
 }
 function clear(v:Vector3,r:number){
  const k=key(ix(v.x+5),iz(v.z+5));
  return near[k]>r+20;
 }
 function apron(s:number,side:number){
  const v=point(s,side*(rim(s,side)+16));
  v.y=at(v.x,v.z)-.5;return v;
 }
 return {at,clear,apron,height,station,near,nx,nz,x0,z0,step};
}
export type Land=ReturnType<typeof makeLand>;
