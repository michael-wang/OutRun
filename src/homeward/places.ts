import {Kit} from './kit';
import {point,sample} from './route';
import {CubicBezierCurve3,Vector3} from 'three';
import {access} from './network';
// Festival lawn anchor, flight elevation, half-span, colours and lateral flight offset.
export const rays=[
 [20442,-32,35,10,0xfab447,0xed5934,-30],[20521,-52,57,17,0x27c4c6,0x1f4585,3],
 [20673,-37,42,10,0xf16b58,0x8b2869,-17],[20817,-47,48,14,0xf8c045,0xe24c37,-31],
 [20931,-35,53,12,0x42cbd7,0x28559b,-10],
] as const;
export const pale=0xf0e4c7,iron=0x57696b,red=0xc74a31;
export const berths=[-51,-8,32,88,132,168,222,265,307];
export const stationWalk=15087;
export const rails=[
 {s:3910,h:Math.atan2(-.8,.6),y:25.8},
 {s:15150,h:Math.atan2(-.8,.6),y:64.5},
];
// Rail coordinates are along the outbound train, with positive x to the right.
export function railway(root:Kit,i:number){
 const r=rails[i],p=point(r.s);p.y=r.y;
 return new Kit(root.write,p,r.h,root.label);
}
// Each ribbon runs from the highway towards the valley. Its first tangent
// follows the auxiliary lane and the last follows the next surveyed slab.
export function stationRamps(){
 const base=railway(new Kit(()=>{}),1);
 const out=base.at(335,24.75,-121),back=base.at(-75,7.9,-171);
 return [
  {at:14740,dir:1,end:out,next:base.at(286,21,-113),reach:21,tail:16},
  {at:15316,dir:-1,end:back,next:base.at(-60,9,-202),reach:74,tail:43}
 ].map(({at,dir,end,next,reach,tail})=>{
  const start=point(at,access(at,1)!, .016);
  const along=dir>0?start.clone().sub(point(at-1,access(at-1,1)!, .016)):
   start.clone().sub(point(at+1,access(at+1,1)!, .016));
  const curve=new CubicBezierCurve3(start,start.clone().addScaledVector(along.normalize(),reach),
   end.clone().addScaledVector(next.sub(end).normalize(),-tail),end);
  return {at,dir,curve};
 });
}
export const spans=[[3810,4300],[5500,5940],[14940,15280],[15520,17485]];
export const promenade=[700,1360] as const;
export const busStop=924;
// Valley cableway in route coordinates. Cars and support heads share the same sag.
export const ropeway={at:8240,left:-106,right:134};
export function cable(t:number,track:number,out=new Vector3()){
 const {left,right,at}=ropeway;
 return point(at+track*3.2,left+(right-left)*t,30+17*t-10*4*t*(1-t),out);
}
// The same ship seen from the school bend comes broadside off the finish harbour.
export function cruise(k:Kit){
 k.orb(0x183c56,0,.5,0,37,21,234);
 k.box(pale,0,8,0,33,7,196);
 for(let j=0;j<7;j++){
  const length=174-5*j;
  k.box(0xfff3d4,0,13+j*3.4,4,30,3.46,length);
  k.box(0x2b5a67,0,13.5+j*3.4,4,30.5,1.94,length+.4);
  for(let i=0;i<25;i++)k.shape(5,(j+i)%5?0xffde89:0xff9d54,0,13.45+j*3.4,4+length*(i-12)/26,30.64,1.18,4);
 }
 for(const t of [-1,1]){
  k.box(red,0,37,t*38,12,11,14,0,.18);
  k.box(iron,0,42,t*38+1,12,3,14,0,.18);
  for(let j=-5;j<=5;j++)k.orb(0xe78d39,t*16,14,j*14,4,3,11);
 }
 k.orb(pale,0,38,-58,10,10,10);
 k.pole(pale,0,42,-50,.7,18);
 k.shape(5,0xff7455,0,51,-50,1.5,1.5,1.5);
}
export function shipPosition(s:number,out=new Vector3()){
 const t=Math.min(1,Math.max(0,(s-1700)/18700));
 return out.set(-409-186*t,0,-2070+400*t);
}
export const lamp=point(21728,100);
export function lantern(k:Kit){
 const t=new Kit(k.write,new Vector3(lamp.x,0,lamp.z));
 // Thick masonry base and two gallery rings read above the finish gantry.
 t.pole(0x847966,0,8,0,46,25);
 t.pole(pale,0,22,0,24,7);
 for(let i=0;i<10;i++)t.pole(i===7||i===6?red:pale,0,27.5+4.9*i,0,18.4-i*.68,5.05);
 t.pole(iron,0,74,0,20,1.6);
 t.pole(0xffcd58,0,78,0,12,7);
 t.pole(pale,0,81.4,0,15,.82);
 t.cone(red,0,85,0,18,7);
 t.pole(iron,0,89,0,.47,4);
 for(let i=0;i<12;i++){
  const a=t.child(0,0,0,i*Math.PI/6);
  a.pole(iron,6.13,78,0,.38,7.2);
  a.box(iron,0,76.2,9.2,5,.2,.2);
  a.pole(iron,2.45,75.5,9.2,.15,1.68);
 }
}
