// D12 school turn. u points into town, v follows the boulevard at 1,752 m.
// t is distance along the turning route, zero at the first tangent point.
import {MathUtils,Vector3} from 'three';
import {lanes} from './network';
import {laneWidth,point,sample} from './route';

export const start=1100,junction=1752,stop=1484,guideStart=1598,turnStart=1718;
export const stopLane=laneWidth,centre=laneWidth,streetHalf=lanes(turnStart).edge-centre;
export const mouth=19,parking=116,limit=134;
export const origin=sample(junction);
const {sin,cos,atan2,hypot,PI}=Math,cs=cos(origin.h),sn=sin(origin.h);
export function block(x:number,z:number){
 return {u:(x-origin.x)*cs+(z-origin.z)*sn,v:(x-origin.x)*sn-(z-origin.z)*cs};
}
export function worldPoint(u:number,v:number,y=height(u,v),out=new Vector3()){
 return out.set(origin.x+cs*u+sn*v,y,origin.z+sn*u-cs*v);
}
// The boulevard has constant curvature over the junction. Keep the actual
// car in its geographic frame for the original traffic, camera and sky.
export function boulevard(u:number,v:number){
 const s=junction+atan2(origin.k*v,1-origin.k*u)/origin.k;
 const p=sample(s),pos=worldPoint(u,v,0);
 return {s,x:(pos.x-p.x)*cos(p.h)+(pos.z-p.z)*sin(p.h),h:p.h};
}

const at=point(turnStart,centre),entry=block(at.x,at.z);
const heading=sample(turnStart).h-origin.h;
export const radius=-entry.v/(1-sin(heading)),exitU=entry.u+radius*cos(heading);
export const arcLength=radius*(PI/2-heading);
export const approachLeft=(s:number)=>MathUtils.lerp(-lanes(s).edge,centre-streetHalf,MathUtils.smoothstep(s,guideStart,turnStart));
export function bend(t:number,x=0){
 if(t<0){
  const pos=point(turnStart+t,centre+x);
  return {...block(pos.x,pos.z),angle:sample(turnStart+t).h-origin.h};
 }
 if(t>=arcLength)return {u:exitU+t-arcLength,v:-x,angle:PI/2};
 const angle=heading+t/radius;
 return {u:exitU-(radius-x)*cos(angle),v:(radius-x)*sin(angle)-radius,angle};
}
export function project(u:number,v:number){
 if(u>=exitU)return {t:arcLength+u-exitU,x:-v,angle:PI/2};
 const angle=atan2(v+radius,exitU-u);
 return {t:(angle-heading)*radius,x:radius-hypot(exitU-u,v+radius),angle};
}
export function routePoint(t:number,x:number,out=new Vector3()){
 if(t<0)return point(turnStart+t,centre+x,0,out);
 const {u,v}=bend(t,x);
 return worldPoint(u,v,height(u,v),out);
}

// Keep the crossing flush with the through lanes, then meet the existing
// street above the overlapping terrain and grid road at x=228 m.
const grade=[
 [19,8.21,0],[36,7.85,.002],[43,8.16,.085],[54,9.33,.119],
 [62,10.37,.1],[71,10.94,.021],[80,11.01,0],
 [91,10.97,-.009],[106,10.68,-.024],[120,10.43,-.014],
 [141,10.26,-.007],[155,10.08,-.005],
];
export function deck(u:number){
 if(u<=grade[0][0])return grade[0][1];
 for(let i=1;i<grade.length;i++){
  const [b,x,n]=grade[i];
  if(u>b)continue;
  const [a,y,m]=grade[i-1],t=(u-a)/(b-a);
  return y+(x-y)*t*t*(3-2*t)+(b-a)*t*(1-t)*(m*(1-t)-n*t);
 }
 return grade[grade.length-1][1];
}
export function height(u:number,v:number){
 const s=atan2(origin.k*v,1-origin.k*u)/origin.k;
 const flat=origin.y+origin.g*s+.043*MathUtils.smoothstep(u,8,10.2)*MathUtils.smoothstep(s,turnStart-junction,turnStart-junction+6);
 return MathUtils.lerp(flat,deck(u),MathUtils.smoothstep(u,19,29));
}
export function ground(x:number,z:number,s:number){
 const {u,v}=block(x,z);
 if(s>=turnStart)return height(u,v);
 const p=sample(s),along=(x-p.x)*sin(p.h)-(z-p.z)*cos(p.h);
 return p.y+along*p.g;
}
