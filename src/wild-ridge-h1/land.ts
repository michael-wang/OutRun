import {MathUtils,Vector3} from 'three';
import {bridge,finish,point,ridgeEnd,rim,sample} from './route';

const {sin,cos,abs,sqrt,floor,max,min}=Math;
const {lerp,smoothstep:sm}=MathUtils;
const step=10,x0=-720,z0=-1430,nx=510,nz=450;
const key=(x:number,z:number)=>z*nx+x;
const ix=(x:number)=>floor((x-x0)/step),iz=(z:number)=>floor((z-z0)/step);
export const windowAt=(s:number,a:number,b:number,l:number)=>sm(s,a-l,a)*(1-sm(s,b,b+l));
export const cut=(s:number)=>windowAt(s,1640,3420,96);
export const openSide=(s:number,side:number)=>side>0?windowAt(s,7978,8380,85):
 max(windowAt(s,1550,3815,135),windowAt(s,8490,8720,65),windowAt(s,9300,10200,105));
export const headland=(s:number)=>windowAt(s,8500,8610,56);
export const gallery=[1728,1920] as const;
export const riverX=(z:number)=>1610+.145*z+52*sin(.006*z)+23*cos(.011*z);
export const waterY=(z:number)=>412+z*.088;
const mid=sample((bridge[0]+bridge[1])/2);
const east=sin(mid.h),north=cos(mid.h);
// Local to the span: positive along towards the tea fields, across towards the falls.
export function bridgeFrame(x:number,z:number){
 return {along:(x-mid.x)*east-(z-mid.z)*north,across:(x-mid.x)*north+(z-mid.z)*east};
}
export function bridgePoint(along:number,across:number,lift=0){
 return new Vector3(mid.x+east*along+north*across,mid.y+lift,mid.z-north*along+east*across);
}
export const gorgeZ=(x:number)=>mid.z+Math.tan(mid.h)*(x-mid.x)+16*sin((x-mid.x)*.009);
const confluence=waterY(gorgeZ(1690))-8;
export const gorgeBed=(x:number)=>lerp(confluence,mid.y-321,(x-1690)/(mid.x-1690));
const ridge=(v:number)=>1-abs(sin(v));
// Vary the length and steepness of the spurs. The west bluff overlooks the
// lower road; on the opposite wall the bridge cuts across a tributary.
function mountain(x:number,z:number){
 const u=x-riverX(z),q=abs(u);
 const fold=sin(z*.0041+x*.0016+.38*sin(x*.003-z*.003))+.28*sin(.0067*x+.0098*z);
 const peaks=37*fold+15*ridge(x*.011+z*.006+fold)+7*sin(x*.015-z*.023)+1.9*cos(x*.05+z*.043);
 const crag=sm(z,134,790)*(1-sm(z,1190,2270))*(1-sm(x,325,1280+90*fold));
 const west=824-.099*z-.035*x+max(0,-x)*.45+crag*(357+61*fold+54*ridge(x*.0043-z*.0037));
 // Beyond the factory, let the tea fields fall back towards the main valley.
 const saddle=sm(-z,115,502)*sm(x,1460,1810)*(1-sm(x,2660,3260));
 const east=968-.157*z+.08*(x-2530)+sm(x,3080,4380)*(295+103*fold+74*ridge(x*.002+z*.0035))
  -saddle*(154+64*sm(-z,420,905));
 const floor=waterY(z)-8;
 const orchard=windowAt(x,0,1020,440)*windowAt(z,-100,260,380);
 const mass=(u<0?west:east)+peaks*(1-.91*orchard);
 const g=gorgeZ(x);
 const bench=sm(z,1570,2040)*(1-sm(z,2250,2980))*sm(x,810,1240)*(1-sm(x,1690,2130));
 const heel=sm(z-x,292,590);
 const back=650-.021*(z-1740)+76*heel+21*fold+13*sin(.014*x-.016*z);
 const gully=abs(z-g),base=lerp(floor,max(mass,lerp(mass,back,bench)),sm(q,20,360+fold*77));
 const bed=gorgeBed(x);
 const rock=lerp(base,min(base,bed),sm(x,1690,1940)*(1-sm(x,3140,3630))*(1-sm(gully,19,210+fold*30)));
 // The exposed flank above the bridge feeds the falls. Keep the tea road
 // on the far side of the spur and leave a notch for its approach.
 const {along,across}=bridgeFrame(x,z);
 // Keep the steep lip over the water. Run two longer ridges back into the tea country.
 const crest=285+38*sin(across*.012)+30*ridge(.013*across+.48);
 const share=sm(across,4,192)*(1-sm(across,720,1460))*sm(along,118,crest)*(1-sm(along,crest,835));
 const head=1150+83*(1-sm(across,230,570))+29*fold+24*ridge(.018*along+.01*across)+46*sin(across*.009+along*.006);
 const tail=sm(across,300,950)*(1-sm(across,1030,1830))*sm(along,12,400)*(1-sm(along,420,1140));
 const hillside=max(rock,lerp(rock,head,share));
 return max(hillside,lerp(hillside,1184+72*fold+24*ridge(.014*x+.023*z),tail));
}

// Keep the terrace carrying the exit road, but recess the slope beneath it.
// Across the channel, leave the line from the cedar opening to both towers clear.
function ravine(x:number,y:number,z:number,s:number,d:number,onLand:boolean){
 const {along,across}=bridgeFrame(x,z);
 if(along<0&&along>-540&&across>0&&across<840){
  const opening=windowAt(across,95,580,95)*sm(along,-505,-282)*(1-sm(along,-115,-14));
  const keep=onLand?sm(d,16,108):1;
  const shelf=mid.y-219+across*.074+18*cos(across*.03+along*.023);
  return lerp(y,min(y,shelf),opening*keep);
 }
 if(along<12||along>500||across>85||across< -730)return y;
 const weight=sm(along,12,96)*sm(across,-730,-505)*(1-sm(across,26,85))*(1-sm(along,436,500));
 const rift=sin(across*.093+along*.027)+.54*cos(across*.143-along*.094)+.27*sin(along*.54+across*.32);
 const foot=589+along*.145+across*.064+18*rift;
 let cap=foot;
 if(onLand&&s>=9140&&s<9820&&d<160){
  const m=d-rim(s,-1);
  const depth=sm(m,4,52)*(117+31*rift)+sm(m,5,109+rift*8)*(160+19*cos(along*.018+across*.02));
  cap=lerp(sample(s).y-2.8-depth,foot,sm(d,132,160));
 }
 const gap=max(sm(-across,14,56),1-sm(along,135,180));
 return lerp(y,min(y,cap),weight*gap);
}

export function makeLand(){
 const height=new Float32Array(nx*nz),station=new Int16Array(nx*nz),near=new Float32Array(nx*nz).fill(Infinity);
 const stamps=new Float32Array(nx*nz);
 for(let s=-30;s<=ridgeEnd;s+=4){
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
   const drop=openSide(s,side),bluff=side>0?cut(s):0;
   // Keep the outside lip thin and the inside cut backed by real ground.
   // Taper both back into the continuous height field at adjoining spurs.
   const face=sm(margin,8,64)*bluff*(1-sm(margin,64,155));
   const factory=s>11600&&side>0?windowAt(s,11853,12012,112):0;
   y=lerp(bench,y,sm(margin,gravel?41:14+64*factory,gravel?120:113+36*factory));
   if(s>finish){
    // Keep the valley open on the left and lift the terraces on the right.
    const turn=s-finish;
    const flank=side>0?.46+.16*sin(turn*.041):-.23+.09*sin(turn*.037);
    const field=bench+margin*flank*sm(margin,5,37)+sm(margin,21,75)*5*sin(x*.031+z*.021);
    y=lerp(y,field,sm(turn,10,84)*(1-sm(margin,54,150)));
   }
   y=lerp(y,max(y,bench+92+28*sin(.026*s)),face);
   y=lerp(y,min(y,bench-84-19*sin(s*.019)),drop*sm(margin,1.5,48)*(1-sm(margin,58,152)));
   y=lerp(y,min(y,bench-28),abutment);
   if(side>0&&s>3380&&s<4090){
    const foot=windowAt(s,3520,3840,108)*sm(margin,4,52)*(1-sm(margin,61,151));
    y=lerp(y,max(y,bench+19+9*sin(.038*s)+7*cos(d*.11+s*.052)),foot);
   }
   if(side>0&&headland(s)){
    const crown=headland(s)*sm(margin,12,25)*(1-sm(margin,25,48));
    y=lerp(y,bench+16+4*cos(.084*s),crown);
   }
  }
  if(!stamps[k]&&d<95)y=lerp(y,min(y,sample(s).y-37),1-sm(d,21,95));
  // Keep a clear, falling line of sight across the floodplain to the cedar ravine.
  if(z>1490&&z<2110&&x>1260&&x<2490){
   const field=(1-sm(z-x,285,380))*sm(z,1490,1700)*(1-sm(z,1965,2090))*sm(x,1260,1530)*(1-sm(x,2240,2490));
   const fit=d<160&&stamps[k]?sm(d,12,s<4210?64:81):1;
   const delta=x-riverX(z);
   const shelf=waterY(z)-5+min(delta*delta*.00071,19+14*sm(x,2160,2450)+5*sin(x*.021+z*.044));
   y=lerp(y,min(y,shelf),field*fit);
  }
  height[k]=ravine(x,y,z,s,d,!!stamps[k]);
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
