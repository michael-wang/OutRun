// One local itinerary. Distances continue from the tangent of the R0 turn.
// A station here is never an odometer reading on the coastal highway.
import {MathUtils,Vector3} from 'three';
import {arcLength,bend,exitU,height,radius,routePoint,streetHalf,worldPoint} from './town-road';

const {PI,cos,sin}=Math,quarter=PI/2;
export const seam=Math.ceil(arcLength+155-exitU);
export const pickupX=7.7,pickupHalf=2.2,pickupSpan=14,drop=2118,dropX=3.15,dropHalf=2.36,dropSpan=16,parkEnd=drop+dropSpan;
export const atDrop=(t:number,x:number)=>Math.abs(t-drop)<=dropSpan&&Math.abs(x-dropX)<=dropHalf;
const arcs=[
 [280,346,-quarter],[488,568,quarter],[690,788,quarter],
 [940,1030,.465],[1130,1220,-.465],[1330,1450,-.38],[1520,1640,.38],
 [1830,1932,quarter],
 // Through traffic continues out of sight beyond the dropping-off point.
 [2164,2230,-quarter],
];
function extend(p:ReturnType<typeof bend>,length:number,k:number){
 const {angle:a,u,v}=p,b=a+k*length;
 return {u:u+(k?(cos(a)-cos(b))/k:sin(a)*length),v:v+(k?(sin(b)-sin(a))/k:cos(a)*length),angle:b};
}
let last=bend(seam),end=seam;
export const corners=arcs.map(([from,to,yaw])=>{
 const k=yaw/(to-from),entry=extend(last,from-end,0);
 last=extend(entry,to-from,k);end=to;
 return {from,to,k,entry,exit:last};
});
export const parkApproach=corners.filter(c=>c.to<drop).at(-1)!.to;
export function plan(t:number,x=0){
 if(t<corners[0].from)return bend(t,x);
 let c=corners[0];
 for(const arc of corners){if(t<arc.from)break;c=arc;}
 const p=t<c.to?extend(c.entry,t-c.from,c.k):extend(c.exit,t-c.to,0);
 return {u:p.u+x*cos(p.angle),v:p.v-x*sin(p.angle),angle:p.angle};
}
export function curvature(t:number){
 if(t<arcLength)return 1/radius;
 return corners.find(c=>t>=c.from&&t<c.to)?.k??0;
}
const smooth=MathUtils.smoothstep;
// Hold the right three lanes through both tapers. The fourth opens on
// the left after the last houses and returns before the ballpark turn.
export function streetLanes(t:number){
 const passing=smooth(t,792,902)-smooth(t,1660,1804);
 const width=3.5+.25*passing,shift=width*.5*passing;
 const stripe=width*1.5+shift;
 const edge=stripe+(streetHalf-5.25)+.32*smooth(t,seam,245)+.14*smooth(t,1940,1990);
 return {passing,width,shift,stripe,edge};
}
export const halfRoad=(t:number)=>streetLanes(t).edge;
export const level=(t:number)=>10.08+.46*smooth(t,seam,252)
 +2.7*smooth(t,811,984)-2.7*smooth(t,1050,1250)
 +4.2*smooth(t,1300,1480)-4.2*smooth(t,1505,1720);
export function practicePoint(t:number,x:number,out=new Vector3()){
 if(t<=seam)return routePoint(t,x,out);
 const p=plan(t,x);
 return worldPoint(p.u,p.v,level(t),out);
}
// Wheel contacts are at most one wheelbase from the known route frame.
// Project there, not onto the nearest piece of main road (which may curve away).
export function practiceGround(q:ReturnType<typeof plan>&{t:number;x:number},u:number,v:number){
 if(q.t<seam-6)return height(u,v);
 const ds=((u-q.u)*sin(q.angle)+(v-q.v)*cos(q.angle))/(1-curvature(q.t)*q.x);
 return q.t+ds<=seam?height(u,v):level(q.t+ds);
}
