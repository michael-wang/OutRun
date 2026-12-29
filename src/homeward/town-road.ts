// D12, 1.752 km. u goes into the block, v runs along the boulevard.
// The mainline station is a geographic reference, never the trip odometer.
import {MathUtils,Vector3} from 'three';
import {access,accessHalf} from './network';
import {point,sample} from './route';

export const start=1100,junction=1752,stop=1484;
export const lane=access(junction,1)!,divider=lane-accessHalf+.23,outer=lane+accessHalf;
export const streetHalf=5,fillet=6,cornerU=outer+fillet,cornerV=streetHalf+fillet;
export const mouth=19,parking=116,limit=134;
export const origin=sample(junction);
const {sin,cos,hypot}=Math,cs=cos(origin.h),sn=sin(origin.h);
// The mainline arcs to the right. In the fixed junction frame the lane
// boundary is almost 20 cm farther east 16 m before the lights.
const radius=1/origin.k-outer;
export const bendOffset=(v:number)=>radius-Math.sqrt(radius*radius-v*v);
export function block(x:number,z:number){
 return {u:(x-origin.x)*cs+(z-origin.z)*sn,v:(x-origin.x)*sn-(z-origin.z)*cs};
}
export function worldPoint(u:number,v:number,y=height(u,v)){
 return new Vector3(origin.x+cs*u+sn*v,y,origin.z+sn*u-cs*v);
}
// Project the actual world position for the district's mainline actors and sky.
// Here the boulevard has constant curvature and the projection is single valued.
export function boulevard(u:number,v:number){
 const s=junction+Math.atan2(origin.k*v,1-origin.k*u)/origin.k;
 const p=sample(s),pos=worldPoint(u,v,0);
 return {s,x:(pos.x-p.x)*cos(p.h)+(pos.z-p.z)*sin(p.h),h:p.h};
}

// Height and tangent on the existing ten-metre street. Bridge the first
// steep slab and crest above the intersecting grid road at x=228 m.
const grade=[
 [17,8.204,0],[20.5,8.25,0],[32,7.57,-.016],[40,7.83,.079],
 [51,9.01,.129],[62,10.37,.1],[71,10.94,.021],[80,11.01,0],
 [91,10.97,-.009],[106,10.68,-.024],[120,10.43,-.014],
 [141,10.26,-.007],[155,10.08,-.005],
];
export function deck(u:number){
 if(u<=grade[0][0])return grade[0][1];
 for(let i=1;i<grade.length;i++){
  const [b,y,m]=grade[i];
  if(u>b)continue;
  const [a,x,n]=grade[i-1],t=(u-a)/(b-a);
  return x+(y-x)*t*t*(3-2*t)+(b-a)*t*(1-t)*(n*(1-t)-m*t);
 }
 return grade[grade.length-1][1];
}
export function height(u:number,v:number){
 const flat=origin.y+.024+origin.g*v/(1-origin.k*lane);
 return MathUtils.lerp(flat,deck(u),MathUtils.smoothstep(u,outer,20));
}
export function ground(x:number,z:number,s:number){
 const {u,v}=block(x,z);
 if(s>junction-19&&(s>junction-16||u>outer))return height(u,v);
 const p=sample(s),along=(x-p.x)*sin(p.h)-(z-p.z)*cos(p.h);
 return p.y+along*p.g/(1-p.k*lane)+.016;
}

export type CarPlan={u:number;v:number;yaw:number};
// Signed gap to the divider and the two rounded pavement corners. Resolve
// the corners of the body AND the nearest points on its long edges.
export function clearance({u,v,yaw}:CarPlan,halfX:number,halfZ:number){
 const a=sin(yaw),b=cos(yaw);
 let gap=u-divider-halfX*Math.abs(b)-halfZ*Math.abs(a),du=1,dv=0;
 function check(x:number,z:number){
  const y=v-x*a+z*b,k=cornerV-Math.abs(y);
  const h=cornerU+bendOffset(y)-(u+x*b+z*a);
  const dx=Math.max(0,h),dz=Math.max(0,k),dist=hypot(dx,dz);
  if(dist-fillet>=gap)return;
  if(dist<1e-8){
   gap=Math.max(h,k)-fillet;du=h>k?-1:0;dv=h>k?0:-Math.sign(y);return;
  }
  gap=dist-fillet;du=-dx/dist;dv=-Math.sign(y)*dz/dist;
 }
 for(const x of [-halfX,halfX]){
  check(x,-halfZ);check(x,halfZ);
  for(const side of [-1,1]){
   const z=(cornerU-u)*a+(side*cornerV-v)*b;
   if(Math.abs(z)<halfZ)check(x,z);
  }
 }
 for(const side of [-1,1]){
  const x=(cornerU-u)*b-(side*cornerV-v)*a;
  if(Math.abs(x)<halfX){check(x,halfZ);check(x,-halfZ);}
 }
 return {gap,du,dv};
}
