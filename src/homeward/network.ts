import {MathUtils} from 'three';
import {half} from './route';

// Edge lane leaves for a local destination. Its return can be many kilometres later.
// All surfaces, traffic offsets and the racing boundary use the same transitions.
export const branches=[
 {leave:368,drop:548,join:1912,back:2112,side:1,destination:'學區・海水浴場',origin:'海濱里'},
 {leave:2816,drop:3024,join:3312,back:3520,side:-1,destination:'白帆漁港',origin:'漁市'},
 {leave:5984,drop:6200,join:15316,back:15512,side:1,destination:'溪谷舊街',origin:'山海車站'},
] as const;
export const junctions=[444,854,1372,1752,2600,3392,3540,17664,18012];
export function lanes(s:number){
 for(const b of branches){
  if(s<b.leave||s>b.back)continue;
  const t=MathUtils.smoothstep(s,b.leave,b.drop)-MathUtils.smoothstep(s,b.join,b.back);
  return {edge:half-2.4*t,shift:2.4*t*b.side,t,branch:b};
 }
 return {edge:half,shift:0,t:0,branch:null};
}
export const rim=(s:number)=>lanes(s).edge;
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
 if(!b||b.side!==side||b.drop===6200&&s>valley.end&&s<15316)return;
 const t=MathUtils.smoothstep(s,b.leave,b.drop)-MathUtils.smoothstep(s,b.join,b.back);
 const distance=b.side<0?16.15:b.drop===6200&&s<b.join?oldStreet(s):12.6;
 return 7.2+(distance-7.2)*t;
}
export function laneOffset(s:number,nominal:number){
 const {t}=lanes(s);
 return nominal*(1-t/3);
}
export const crossingOpen=(s:number)=>junctions.some(a=>Math.abs(s-a)<12);
export const bikeway={start:444,end:2072};
export const cycleway=(s:number)=>17.35+3.6*(MathUtils.smoothstep(s,756,892)-MathUtils.smoothstep(s,966,1080));
export const cycleWidth=(s:number)=>MathUtils.smoothstep(s,bikeway.start,524)-MathUtils.smoothstep(s,1980,bikeway.end);
export const canopy=(s:number)=>MathUtils.smoothstep(s,4740,4840)-MathUtils.smoothstep(s,5320,5460);
