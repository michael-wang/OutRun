import {MathUtils} from 'three';
import {half,laneWidth,turns} from './route';

// Edge lane leaves for a local destination. Its return can be many kilometres later.
// All surfaces, traffic offsets and the racing boundary use the same transitions.
export const branches=[
 {leave:368,drop:548,join:1912,back:2112,side:1,destination:'學區・海水浴場',origin:'海濱里'},
 {leave:2816,drop:3024,join:3312,back:3520,side:-1,destination:'白帆漁港',origin:'漁市'},
 {leave:5984,drop:6200,join:6680,back:6900,side:1,destination:'溪谷舊街',origin:'爬坡增道'},
 {leave:14616,drop:14744,join:15316,back:15512,side:1,destination:'山海車站',origin:'山海車站'},
] as const;
export const junctions=[444,854,1372,1752,2600,3392,3540,17664,18012];
// Auxiliary passing lanes on the two open spans. The four through lanes keep their axes.
export const passing=[[5460,5612,5808,5980],[15520,15720,17296,17572]] as const;
export function lanes(s:number){
 for(const b of branches){
  if(s<b.leave||s>b.back)continue;
  const t=MathUtils.smoothstep(s,b.leave,b.drop)-MathUtils.smoothstep(s,b.join,b.back);
  return {edge:half-laneWidth*.5*t,shift:laneWidth*.5*t*b.side,t,extra:0,branch:b};
 }
 let extra=0;
 for(const [a,b,c,d] of passing)if(s>a&&s<d)
  extra=MathUtils.smoothstep(s,a,b)-MathUtils.smoothstep(s,c,d);
 return {edge:half+laneWidth*extra,shift:0,t:0,extra,branch:null};
}
// The high side of each bend has loose earth beyond the full paved shoulder.
// Taper the exit further downstream than the entry to catch a late slide.
export const runoffs=[[7230,5],[8450,6],[9540,7],[10910,7],[18830,5],[19350,6],[19800,7],[20610,5]]
 .map(([s,width])=>({s,width,side:-Math.sign(turns.find(t=>t[0]===s)![2])}));
export function dirt(s:number,side:number){
 for(const b of runoffs)if(b.side===side&&s>b.s-112&&s<b.s+212)
  return b.width*(MathUtils.smoothstep(s,b.s-112,b.s-16)-MathUtils.smoothstep(s,b.s+100,b.s+212));
 return 0;
}
export const rim=(s:number,side=0)=>lanes(s).edge+(side?dirt(s,side):0);
export const bridgePath={start:15316,end:17664};
// Branch off the station approach, before motor traffic merges back into the through lanes.
export const bridgeCycle=(s:number)=>s<15496?
 14.78+2.72*MathUtils.smoothstep(s,15316,15392)-2.72*MathUtils.smoothstep(s,15400,15496):rim(s)+2.78;
export const pathWidth=(s:number)=>MathUtils.smoothstep(s,bridgePath.start,15380);
export const pathHeight=(s:number)=>.54*(MathUtils.smoothstep(s,15496,15560)-MathUtils.smoothstep(s,17572,bridgePath.end));
// Bridge gantries span both services. On land each foot follows its own
// outside barrier, so a wider catch area never contains a checkpoint post.
export const gateFoot=(s:number,side:number)=>rim(s,side)+(s>=15520&&s<=17485?5.57:.78);
export const urbano=(s:number)=>s>=0&&s<=3780||s>=17608&&s<=18124;
export function guard(s:number,side:number){
 if(urbano(s))return false;
 if(side>0&&(s>=5984&&s<=6500||s>=14616&&s<14748||s>=15316&&s<=15512))return false;
 return s<finishBarrier;
}
const finishBarrier=21672;
// One measured axis drives the paved branch, the hillside cut and the local scooters.
export const valley={fork:6360,end:6672,offset:78};
export function oldStreet(s:number){
 return MathUtils.lerp(14.55,valley.offset,MathUtils.smoothstep(s,valley.fork,valley.end));
}
export function access(s:number,side:number){
 const b=lanes(s).branch;
 if(!b||b.side!==side||b.drop===6200&&s>valley.end||b.drop===14744&&s<15316)return;
 const t=MathUtils.smoothstep(s,b.leave,b.drop)-MathUtils.smoothstep(s,b.join,b.back);
 const distance=b.side<0?16.15:b.drop===6200&&s<b.join?oldStreet(s):12.6;
 return 1.5*laneWidth+(distance-1.5*laneWidth)*t;
}
export function laneOffset(s:number,nominal:number){
 const {t,extra}=lanes(s);
 // Traffic is authored in the original 4.8 m lane frame, including staggered riders.
 const x=nominal*laneWidth/4.8,outer=MathUtils.smoothstep(Math.abs(nominal),4,7.2);
 return x+Math.sign(x)*laneWidth*(extra*outer-.5*t);
}
export const crossingOpen=(s:number)=>junctions.some(a=>Math.abs(s-a)<12);
export const bikeway={start:444,end:2072};
export const cycleway=(s:number)=>17.35+3.6*(MathUtils.smoothstep(s,756,892)-MathUtils.smoothstep(s,966,1080));
export const cycleWidth=(s:number)=>MathUtils.smoothstep(s,bikeway.start,524)-MathUtils.smoothstep(s,1980,bikeway.end);
export const canopy=(s:number)=>MathUtils.smoothstep(s,4740,4840)-MathUtils.smoothstep(s,5320,5460);

// Shared by the baked fixtures and the wet-road highlights, including gaps at crossings.
export function* streetLights(){
 for(const [lo,hi,pitch] of [[20,3775,42],[3800,4290,76],[4740,5550,92],[5990,6570,66],
  [11800,12100,60],[13330,15300,42],[15332,17500,65],[17592,18100,38],[20800,21705,34]]){
  for(let s=lo;s<hi;s+=pitch){
   if(junctions.some(a=>Math.abs(a-s)<20)||Math.abs(s-1424)<21||Math.abs(s-16746)<35)continue;
   for(const side of [-1,1]){
    if(side>0&&(s>365&&s<2100||s>5980&&s<6555||s>14600&&s<15520)||side<0&&s>2816&&s<3520)continue;
    const span=s>15496&&s<17664;
    const x=(rim(s,side)+(span?.51:.94))*side;
    yield {s,x,arm:-side*(span?5.3:4.3),on:s>=13330};
   }
  }
 }
}
