import {MathUtils,Vector3} from 'three';
import {bridge,finish,point,rim,sample} from './route';

const {sin,cos,abs,sqrt,floor,max,min}=Math;
const {lerp,smoothstep:sm}=MathUtils;
const step=10,x0=-720,z0=-1430,nx=510,nz=450;
const key=(x:number,z:number)=>z*nx+x;
const ix=(x:number)=>floor((x-x0)/step),iz=(z:number)=>floor((z-z0)/step);
const valley=(x:number,z:number)=>abs(x-1740-.165*z);
function mountain(x:number,z:number){
 const q=valley(x,z);
 const peaks=48*sin(.004*x+.001*z)*cos(z*.005)+14*sin(x*.018+z*.013)+8*cos(x*.025-z*.033);
 const west=826-.106*z-.041*x+max(0,-x)*.51;
 const east=976-.157*z+.09*(x-2550);
 const floor=536+z*.021+3*sin(.026*z);
 const open=sm(x,-270,0)*(1-sm(x,1030,1560))*(1-sm(abs(z),240,700));
 const mass=lerp(west,east,sm(x-1740-.165*z,-80,80))+peaks*(1-.91*open);
 const rock=lerp(floor,mass,sm(q,15,525));
 // The second ravine runs down towards the main stream. Do not stamp the deck into it.
 const gorge=abs(z-545+.25*(x-2540));
 return rock-158*(1-sm(gorge,15,176))*sm(x,1900,2260)*(1-sm(x,3120,3700));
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
   const abutment=sm(s,bridge[0]-49,bridge[0]+11)*(1-sm(s,bridge[1]-11,bridge[1]+49));
   const bench=p.y+p.bank*side*min(pad,d)-2.95;
   y=lerp(bench,y,sm(margin,gravel?41:14,gravel?120:117));
   if(margin>14&&!gravel)y+=min(9,max(-18,(y-bench)*.5))*sm(margin,14,39)*(1-sm(margin,39,145));
   y=lerp(y,min(y,bench-72),abutment);
  }
  if(!stamps[k]&&d<45)y=min(y,860);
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
