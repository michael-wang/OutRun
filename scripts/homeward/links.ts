import {Vector3} from 'three';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {sample,point} from '../../src/homeward/route';
import {branches,junctions,rim,cycleway} from '../../src/homeward/network';
import {iron,pale,railway} from '../../src/homeward/places';
import {land,rand,shore} from './land';
import {person} from './street';

// Local streets are surveyed in the same frame as the houses and the rail yard.
// A slab pitches along its centre line. Small overlaps close the outside of a turn.
export function link(k:Kit,a:Vector3,b:Vector3,w:number,c=0x777776,depth=.48){
 const v=b.clone().sub(a),p=new Kit(k.write,a.clone().lerp(b,.5),Math.atan2(v.x,-v.z));
 const length=v.length();
 p.box(c,0,-depth/2,0,w,depth,length+.36,0,Math.asin(v.y/length));
 return p;
}
function stop(k:Kit,name:string){
 k.box(0xc9c5b5,0,-.21,0,3.9,.65,16);
 k.box(0x24837f,0,3.39,0,3.88,.33,14);
 for(const z of [-6,0,6])k.pole(iron,1.43,1.72,z,.19,3.5);
 k.box(iron,1.05,.6,0,.65,.2,10);
 k.sign(name,0x17615f,0,3.59,7.08,5.4,1.33);
 k.pole(iron,-1.18,2.6,7.69,.16,5.35);
 k.shape(1,0x1967a0,-1.18,4.58,7.69,1.8,.19,1.8,0,Math.PI/2);
 k.sign('公車',0x1967a0,-1.18,4.58,7.8,1.48,.8);
 k.box(pale,-1.18,2.53,7.69,.93,1.4,.17);
 for(let i=0;i<9;i++)person(k.child(rand()*1.2-1.05,.13,-5.4+i*1.31,1+rand()),i===6?'wave':'stand');
}
function station(k:Kit){
 const base=railway(k,1),pt=(x:number,z:number,h:number)=>base.at(x,h,z);
 stop(base.child(47,-.355,-87),'山海站・海濱線');
 // Follow the contour down beside the main viaduct, then climb over the wires beyond the platforms.
 const path=[point(14616,5.1,.03),point(14654,8.4,.04),point(14700,13.8,.05),
  point(14742,19,.12),pt(335,-121,24.75),pt(286,-113,21),pt(225,-96,16),
  pt(169,-76,11),pt(112,-57,5.9),pt(83,-49,3),pt(66,-49,1.38),
  pt(55,-59,.15),pt(52,-72,-.28),pt(52,-109,-.28),pt(52,-148,2.6),
  pt(49,-187,6.4),pt(39,-212,8.8),pt(20,-226,10.2),pt(-9,-229,10.4),
  pt(-34,-222,10),pt(-60,-202,9),pt(-75,-171,7.9),pt(-87,-132,6.1),
  pt(-103,-101,4.34),pt(-129,-77,2.6),point(15316,12.6,.02)];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  const p=link(k,a,b,7.3,0x676b6d,.71);
  for(const side of [-1,1]){
   const edge=side*3.42;
   const u=new Vector3(edge*Math.cos(p.h),.05,edge*Math.sin(p.h));
   if(i>=3)k.beam(pale,a.clone().add(u),b.clone().add(u),.12);
   if(i>=4&&i<=10||i>14&&i<path.length-1){
    u.y=.71;k.beam(iron,a.clone().add(u),b.clone().add(u),.26);
    p.pole(iron,edge,.35,0,.21,.77);
   }
  }
  if(i<3||i>=11&&i<=14)continue;
  const h=a.y-land(a.x,-a.z);
  if(h>1)k.pole(0xb1ac9c,a.x,a.y-h*.5-1,a.z,2.24,h+1);
  if(i===6||i===21)vehicle(p.child(1.1,.13,0),'van',0xc98b53);
 }
 const sign=onRoad(k,14598,10);
 sign.pole(iron,0,3.5,0,.29,7);
 sign.sign('山海車站 ↗',0x146451,0,6.2,.21,9.5,2.2);
}
function crossing(k:Kit,s:number){
 const r=rim(s),p=onRoad(k,s),w=s<2000?18:14;
 for(const off of [-9,9]){
  const zebra=onRoad(k,s+off);
  for(let x=-r+.54;x<r;x+=1.07)zebra.box(0xfff7e0,x,.061,0,.52,.022,4,0,Math.atan(sample(s+off).g));
 }
 for(const side of [-1,1]){
  const d=side>0?w+2.5:-r-2;
  const light=onRoad(k,s+13,d);
  light.pole(iron,0,3.68,0,.32,7.9);
  const offset=side*4.9-d;
  light.box(iron,offset*.5,7.55,0,Math.abs(offset),.24,.27);
  light.box(0x223337,offset,6.91,0,2.97,1.14,.58);
  for(let j=-1;j<2;j++)light.shape(1,j===1?0x35ff91:0x443e39,offset+j*.91,6.91,.32,.71,.18,.71,0,Math.PI/2);
  light.box(0x293337,0,4.8,0,.7,1,2.53);
  light.orb(0xff4c37,.31*side,4.82,-.77,.52,.68,.68);
  // Ramps toward the sand, lanes toward blocks, docks or a paved turn-out.
  let last=p.at(side*(side>0?19:15),.04,0);
  const length=side<0?(s<2100?102:s===3392?28:46):s<2100?122:83;
  for(let d=side>0?25:21;d<=length;d+=6){
   const a=p.at(side*d,0,0);if(shore(a.x,-a.z)<5)break;
   a.y=land(a.x,-a.z)+.18;
   if(s===3392&&side<0)a.y=Math.max(a.y,3.7);
   const beach=side<0&&s<2100;
   const way=link(k,last,a,beach?5:10,beach?0xd3b695:0x707474,.82);
   if(beach&&d%18===3)person(way.child(rand()*2-1,0,0),'walk');
   if(!beach&&d===37)vehicle(way.child(2,0,0),'scooter',0xb24c46);
   last=a;
  }
  if(s>=2100&&!(side<0&&s===3392))k.pole(0x77797a,last.x,last.y-.52,last.z,19,1);
 }
}
function footbridge(k:Kit){
 const a=onRoad(k,1424);
 a.box(0xb4c8ba,3.5,6.78,0,42,.86,4.3);
 for(const z of [-1.95,1.95]){
  a.box(0x347c80,3.5,8.35,z,42,.17,.18);
  for(let x=-17;x<24;x+=1.6)a.box(0x347c80,x,7.74,z,.14,1.25,.16);
 }
 for(const x of [-15.65,22]){
  a.pole(0xbfb9a8,x,2.81,0,1.07,8);
  for(let j=0;j<39;j++)a.box(0xcac6b4,x,6.92-j*.183,2+j*.37,3,.42,.4);
  for(const t of [-1.4,1.4])a.beam(0x347c80,a.at(x+t,8.3,2),a.at(x+t,1.24,16),.18);
  person(a.child(x,7.23,0,1.6),'walk');
 }
 a.sign('海風國小　通學步道',0x25696a,2,7.58,2.23,14,2.1);
}
function lights(k:Kit){
 for(const [lo,hi,pitch] of [[20,3775,42],[3800,4290,76],[4740,5550,92],[5990,6570,66],
  [11800,12100,60],[13530,15300,58],[15332,17500,65],[17616,18100,43],[20800,21705,34]]){
  for(let s=lo;s<hi;s+=pitch){
   if(junctions.some(a=>Math.abs(a-s)<20)||Math.abs(s-1424)<21||Math.abs(s-16746)<35)continue;
   for(const t of [-1,1]){
    if(t>0&&(s>365&&s<2100||s>5980&&s<6555||s>14600&&s<15520)||t<0&&s>2816&&s<3520)continue;
    const p=onRoad(k,s,(rim(s)+.94)*t);
    p.pole(0x647777,0,4.3,0,.23,9.2);
    p.beam(iron,p.at(0,8.61,0),p.at(-t*3,9.75,0),.19);
    p.box(iron,-t*3.24,9.71,0,1.58,.25,.58);
    p.shape(s>=17480?5:0,0xffefac,-t*3.24,9.54,0,1.27,.19,.56);
   }
  }
 }
}
export function links(far:Kit,k:Kit){
 for(const s of junctions)crossing(k,s);
 footbridge(k);lights(k);station(k);
 stop(onRoad(k,924,24.46),'海水浴場');
 for(const b of branches){
  for(const entry of [true,false]){
   const p=onRoad(k,entry?b.leave-72:b.join-32),t=b.side;
   if(entry)for(const distance of [16,54]){
    const s=b.leave-distance,a=onRoad(k,s,t*7.2,.067,.4*t);
    a.box(pale,0,0,0,.36,.035,5.5,0,Math.atan(sample(s).g));
    for(const x of [-1,1])a.box(pale,x*.52,0,-2,.37,.04,2.48,-x*.51,Math.atan(sample(s).g));
   }
   const offset=entry?12.55:rim(b.join)+.66;
   p.pole(iron,offset*t,4.49,0,.42,9);
   p.box(iron,(offset+5)*.5*t,8.54,0,offset-5,.28,.39);
   p.sign(entry?(t>0?b.destination+' ↗':'↖ '+b.destination):b.origin+' 匯入',entry?0x176654:0x935425,t*7.5,8,.3,10.7,2.53);
  }
 }
 // The old road peels away to a small bus turnaround on the valley floor.
 let prev=point(6552,14.55,.03);
 for(let i=1;i<=9;i++){
  const p=point(6552+i*8,14.55+i*i*.89);
  p.y=Math.max(prev.y-.74,Math.min(prev.y+.74,land(p.x,-p.z)+.18));
  link(k,prev,p,5.3,0x797975,1.2);prev=p;
 }
 k.pole(0x757573,prev.x,prev.y-2,prev.z,29,4.1);
 for(let j=0;j<6;j++){
  const a=new Kit(k.write,prev,j*.69-.6);
  a.box([pale,0xcd947e,0x9aaca6][j%3],0,1.24,-23,10,10,14);
  a.box(0x48747b,0,6.31,-23,11,.58,14);
  a.box(0x405459,0,3.27,-15.86,8,1.36,.33);
 }
 // Stagger crowns, raise branches over the full travel envelope.
 for(const side of [-1,1])for(let s=4750+rand()*13;s<5450;s+=8+rand()*8){
  const k=onRoad(far,s,side*(13.3+rand()*2.7));
  const h=11+rand()*4,u=5+rand()*4;
  k.pole(0x6b5341,0,h*.37,0,1+rand()*.46,h*.92);
  k.beam(0x67513d,k.at(0,6.64,0),k.at(-u*side,h,0),.74);
  k.orb(0x486a45,0,h+1,0,14,10,14);
  k.orb(s%3<1?0x577e44:0x78964b,-u*side,h,.41,13+rand()*6,6.6,11+rand()*5);
 }
}
