import {MathUtils,Vector3} from 'three';

// Horizontal station in metres. X east, -Z north. Heading clockwise from north.
import {finish,sections,starts} from './stages';
export {finish,sections,starts};
export const bridge=[8810,9160] as const;
export const sectionAt=(s:number)=>sections.reduce<number>((n,[at],i)=>s>=at?i:n,0);
export const retryAt=(s:number)=>starts.reduce<number>((last,[at])=>s>=at?at:last,0);
export const gates=sections.map((_,i)=>({at:sections[i+1]?.[0]??finish,seconds:0}));

// Centre, length, total angle, optional rate change across the turn.
// Resolve the angle of each group back onto the existing valley, bridge
// and mill tangents. Leave the creek and the long bridge approach intact.
export const turns:[number,number,number,number?][]=[
 [380,270,36.312],[895,345,-50.679],[1520,164,109.889,.12],[2010,284,50.359],
 // Back off the first left early to set up the right under the rock shelf.
 [2430,132,-109.007],[2760,128,94.48],[3200,156,-110.354,.08],
 // Hold a diagonal view up the entire creek between the two gentle arcs.
 [3525,178,23.5],[3835,178,23.5],[4100,233,-81],
 [4390,166,26],[4620,175,-49],[4870,180,34],
 // The second switchback tightens; the last opens onto the fast traverse.
 [5240,227,-3.369],[5740,219,-155.482,.10],[6220,240,8.862],
 [6760,203,163.335,.27],[7180,224,-9.105],[7740,253,-159.242],
 // See both towers to the right, follow the spur, then turn onto the deck.
 [8040,267,6],[8360,229,-22],[8642,326,97],
 [9360,245,-81],
 // Cross the tea spur via a short left between the two sweeping rights.
 [9780,151,124.174,.10],[10010,106,-60.191,-.11],[10250,168,134.599,-.18],
 [10740,184,-32.572],[11220,163,-131.484,.12],[11620,225,-38.526]
];
export const isSharp=(length:number,angle:number)=>Math.abs(angle)/length>.4;
const {smoothstep:sm,clamp,lerp}=MathUtils;
const {sin,cos,PI}=Math;
// Fractions of the signed bend's length. From release onward, progressively
// shed curvature under throttle. The final easing can run a few metres into
// the existing bank transition. The tea S and the unmarked arcs stay stock.
type ExitProfile={rise:number;release:number;drop:number;fade:number;tail:number};
const exits:Partial<Record<number,ExitProfile>>={
 1520:{rise:.32545,release:.40,drop:.42,fade:.18547,tail:.05},
 2430:{rise:.22459,release:.28,drop:.32,fade:.18011,tail:0},
 2760:{rise:.22842,release:.33,drop:.30,fade:.17288,tail:0},
 3200:{rise:.28271,release:.40,drop:.38,fade:.19413,tail:.04},
 5740:{rise:.26552,release:.42,drop:.40,fade:.19749,tail:.04},
 6760:{rise:.24921,release:.63,drop:.48,fade:.19958,tail:.04},
 7740:{rise:.21580,release:.29,drop:.37,fade:.18154,tail:0},
 11220:{rise:.30519,release:.40,drop:.43,fade:.19001,tail:.05},
};
function arcWeight(u:number,r:ExitProfile){
 return sm(u,0,r.rise)*(1-r.drop*sm(u,r.release,1))*sm(1+r.tail-u,0,r.fade);
}
// The service road carries on up the ridge, beyond the timed course. Keep
// these bends out of the driving turn list, HUD, gates and braking zones.
export const ridgeEnd=finish+476;
const count=ridgeEnd+2;
const X=new Float64Array(count),Z=new Float64Array(count),H=new Float64Array(count);
const K=new Float64Array(count),B=new Float64Array(count);
for(const [c,l,deg,skew=0] of turns){
 const peak=deg*PI/180/(l*.78);
 const bank=-Math.sign(deg)*Math.min(.157,Math.abs(peak)*13)*(c>4200&&c<5000?.12:1);
 const start=Math.floor(c-l/2)-48,end=c+l/2+48,exit=exits[c];
 // Match the sampled heading change exactly. Rise and fade were fitted
 // together to meet the original road in X/Z at the end of each bend.
 let scale=peak;
 if(exit){
  let reference=0,weight=0;
  for(let i=start;i<=end;i++){
   const t=(i-c)/l;
   reference+=sm(.5-Math.abs(t),0,.22);
   weight+=arcWeight(.5+t,exit)*(1+skew*t*2);
  }
  scale*=reference/weight;
 }
 for(let i=start;i<=end;i++){
  const t=(i-c)/l;
  K[i]+=scale*(exit?arcWeight(.5+t,exit):sm(.5-Math.abs(t),0,.22))*(1+skew*t*2);
  B[i]+=bank*sm(l/2+44-Math.abs(i-c),0,Math.min(105,l/2));
 }
}
// Run out the crossfall on the approach. The level deck has a solid underside.
for(let i=bridge[0]-68;i<=bridge[1];i++)B[i]*=sm(bridge[0]-i,0,68);
H[0]=PI/2;
const beyond=[[40,0],[102,19],[151,7],[229,-32],[314,2],[411,41],[478,52]];
for(let i=1;i<count;i++){
 H[i]=H[i-1]+(K[i-1]+K[i])/2;
 if(i>finish){
  const d=i-finish;
  const j=beyond.findIndex(([m])=>m>=d);
  if(j>0){
   const [a,u]=beyond[j-1],[b,v]=beyond[j];
   H[i]=H[finish]+lerp(u,v,sm(d,a,b))*PI/180;
   K[i]=H[i]-H[i-1];
  }
 }
 X[i]=X[i-1]+(sin(H[i-1])+sin(H[i]))/2;
 Z[i]=Z[i-1]-(cos(H[i-1])+cos(H[i]))/2;
}
// Height and grade at vertical curve boundaries. Straight, level deck and finish apron.
const profile=[
 [0,850,0],[250,845,-.03],[720,824,-.047],[1190,814,0],[1550,800,-.073],
 [2200,760,-.05],[2730,718,-.076],[3170,691,-.055],[3470,676,-.079],
 [3630,659,-.116],[3980,618.4,-.116],[4200,600,0],[4490,603,.014],[4780,609,.026],[5000,620,.074],
 [5500,668,.092],[5750,685,.045],[6300,730,.101],[6770,763,.044],[7350,808,.091],
 [7750,835,.047],[8400,870,.061],[8730,888,0],[9220,888,0],[9600,900,.063],
 [10050,937,.066],[10500,959,.038],[11000,988,.071],[11520,1015,.035],
 [11820,1020,0],[12008,1020,0],[12088,1022.3,.018],[12156,1022.8,.021],
 [12216,1027.1,.108],[12296,1035.7,.084],[12477,1048,.046],
];
const Y=new Float64Array(count),G=new Float64Array(count);
for(let j=1;j<profile.length;j++){
 const [a,y,g]=profile[j-1],[b,v,w]=profile[j],l=b-a;
 for(let i=a;i<=b;i++){
  const t=(i-a)/l;
  Y[i]=lerp(y,v,t*t*(3-2*t))+l*t*(1-t)*((1-t)*g-t*w);
  G[i]=6*t*(1-t)*(v-y)/l+g*(1-t)*(1-3*t)+w*t*(3*t-2);
 }
}
export function sample(s:number){
 s=clamp(s,-30,count-1.01);
 const i=Math.max(0,Math.floor(s)),t=s-i;
 const at=(a:Float64Array)=>lerp(a[i],a[i+1],t);
 return {s,x:at(X),y:at(Y),z:at(Z),h:at(H),g:at(G),k:at(K),bank:at(B)};
}
export function point(s:number,x=0,lift=0,out=new Vector3()){
 const p=sample(s);
 return out.set(p.x+x*cos(p.h),p.y+p.bank*x+lift,p.z+x*sin(p.h));
}
export const road=(s:number,x:number,out:Vector3)=>point(s,x,0,out);
function band(s:number,a:number,b:number,fade:number){
 return sm(s,a-fade,a)*(1-sm(s,b,b+fade));
}
export const fordBed=[4204,4976] as const;
export const ford=(s:number)=>band(s,4260,4920,56);
export const deck=(s:number)=>s>=bridge[0]&&s<=bridge[1];
export const gallery=[1728,1920] as const;
export const laneWidth=4,pavedShoulder=4;
// A lane ends on the right before the gallery and the wind gap. Only the
// span drops a second lane, on the left. Tapers move both rails symmetrically.
const taper=(s:number,a:number,b:number,c:number,d:number)=>sm(s,a,b)-sm(s,c,d);
export function laneEdge(s:number){
 const galleryDrop=taper(s,1624,gallery[0],gallery[1],2056);
 const approach=taper(s,8400,8560,9400,9560);
 const span=taper(s,8620,bridge[0],bridge[1],9340);
 const beyond=sm(s,finish+46,finish+126)+sm(s,finish+132,finish+220);
 return laneWidth*.5*(4-galleryDrop-approach-span-beyond);
}
// Keep the through lanes 4 m wide while the outermost lane tapers out.
// The creek has no paint, posts or lane assignments.
export function laneLines(s:number){
 const edge=laneEdge(s),shift=Math.min(2*laneWidth-edge,edge-laneWidth);
 return {edge,shift};
}
// Nominal road formation, including the shoulder. Only laneEdge marks
// the white line. The two open banks in the ford have no shoulder.
export function width(s:number){
 const paved=laneEdge(s)+pavedShoulder;
 return lerp(paved,10.9,band(s,4340,4840,76));
}
const vergeNames={grass:'草地',sand:'砂土',soil:'黃土',gravel:'碎石'} as const;
export type Verge=keyof typeof vergeNames;
// Fast sweeps only. Start and end on the same 2 m stations as the mesh.
// Keep the gallery, bridge, hairpin braking zones and dry creek lines clear.
// Extra formation width in metres, measured out from the usual barrier
// line. Broad on the cultivated benches, shallow on the exposed cuts.
type WidthKey=[station:number,metres:number];
const sweeps:[number,number,number,Verge,...WidthKey[]][]=[
 [380,262,504,'grass',[334,.95],[412,1.75]],
 [895,744,1058,'grass',[822,1.7],[892,1.25],[966,1.95]],
 [2010,1950,2148,'gravel',[2002,.46],[2076,.97]],
 [3525,3448,3608,'soil',[3490,.32],[3548,1.18]],
 [3835,3756,3918,'gravel',[3810,.62],[3860,1.26]],
 // The existing flare supplies most of the fan into the stream bed.
 [4100,3992,4204,'sand',[4064,.24],[4146,.64]],
 [8360,8264,8448,'grass',[8334,.53],[8396,1.12]],
 [10740,10660,10830,'grass',[10724,1.87],[10778,1.16]],
 [11620,11522,11728,'soil',[11582,.84],[11648,1.63]],
];
export const shoulders=sweeps.map(([turn,start,end,kind,...keys])=>{
 const side=-Math.sign(turns.find(([c])=>c===turn)![2]);
 keys.unshift([start,0]);keys.push([end,0]);
 return {turn,start,end,side,kind,keys};
});
export type Shoulder=typeof shoulders[number];
export function shoulderAt(s:number,side:number){
 for(const b of shoulders)if(s>=b.start&&s<b.end&&side===b.side)return b;
}
// Preserve the established barrier line on the switchbacks. Its entire
// width between paint and rail is a single paved shoulder there.
const flares=turns.filter(([s,l,d])=>isSharp(l,d)||s===4100)
 .map(([s,,d])=>({s,side:-Math.sign(d)}));
export function rim(s:number,side:number){
 let extra=0;
 for(const b of flares)if(side===b.side&&Math.abs(s-b.s)<220){
  extra=2.8*band(s,b.s-66,b.s+96,112);break;
 }
 const sweep=shoulderAt(s,side);
 if(sweep){
  const keys=sweep.keys;
  for(let i=1;i<keys.length;i++){
   const [b,y]=keys[i];
   if(s>b)continue;
   const [a,x]=keys[i-1];
   extra+=lerp(x,y,sm(s,a,b));break;
  }
 }
 const flat=band(s,4300,4820,96);
 if(flat)extra+=flat*(3.5+2*sin(.023*s+side*1.82)+1.1*sin(.044*s+side*.3)+
  (side<0?5*band(s,4450,4530,86):4.2*band(s,4678,4770,78)));
 return width(s)+extra;
}
export function water(s:number,x:number){
 // Two diagonal tongues; a dry shelf alternates from left to right.
 const a=1-sm(Math.abs(s-4430-1.65*x),13,21);
 const b=1-sm(Math.abs(s-4730+1.85*x),15,24);
 return Math.max(a*sm(x,-6.4,-2),b*(1-sm(x,2,6.4)));
}
export function surface(s:number,x:number){
 const wet=water(s,x),loose=ford(s);
 const shoulder=shoulderAt(s,Math.sign(x));
 const edge=shoulder?sm(Math.abs(x)-laneEdge(s),0,1.4):0;
 return {wet,loose,edge,material:wet>.12?'淺溪':loose>.15?'礫灘':shoulder&&Math.abs(x)>laneEdge(s)?vergeNames[shoulder.kind]:deck(s)?'橋面':'柏油'};
}
export const timeLabel=(t:number)=>Math.floor(t/60)+'′'+(Math.floor(t*100)%6000/100).toFixed(2).padStart(5,'0')+'″';
