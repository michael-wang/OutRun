import {Vector3} from 'three';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {sample,point,laneWidth} from '../../src/homeward/route';
import {valley,oldStreet,branches,junctions,rim,passing,streetLights} from '../../src/homeward/network';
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
 const path=[point(14616,1.5*laneWidth,.03),point(14654,8.4,.04),point(14700,13.8,.05),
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
 for(const {s,x,arm,on,mounted} of streetLights()){
  const p=onRoad(k,s,x);
  if(!mounted)p.pole(0x647777,0,4.3,0,.23,9.2);
  p.beam(iron,p.at(0,8.61,0),p.at(arm,9.75,0),.19);
  p.box(iron,arm,9.71,0,1.8,.25,.71);
  p.shape(on?7:0,0xffe3a6,arm,9.49,0,1.66,.25,.68);
 }
}
function arrow(k:Kit,s:number,x:number,dir:number){
 const a=onRoad(k,s,x,.067,.4*dir);
 a.box(pale,0,0,0,.36,.035,5.5,0,Math.atan(sample(s).g));
 for(const t of [-1,1])a.box(pale,t*.52,0,-2,.37,.04,2.48,-t*.51,Math.atan(sample(s).g));
}
export function links(far:Kit,k:Kit){
 for(const s of junctions)crossing(k,s);
 footbridge(k);lights(k);station(k);
 stop(onRoad(k,924,24.46),'海水浴場');
 for(const b of branches){
  for(const entry of [true,false]){
   const p=onRoad(k,entry?b.leave-72:b.join-32),t=b.side;
   if(entry)for(const distance of [16,54])arrow(k,b.leave-distance,t*1.5*laneWidth,t);
   const offset=!entry&&b.drop!==6200?rim(b.join)+.31:rim(entry?b.leave-72:b.join-32,t)+.74;
   p.pole(iron,offset*t,4.49,0,.42,9);
   p.box(iron,(offset+5)*.5*t,8.54,0,offset-5,.28,.39);
   p.sign(entry?(t>0?b.destination+' ↗':'↖ '+b.destination):b.drop===6200?b.origin:b.origin+' 匯入',entry?0x176654:0x935425,t*7.5,8,.3,10.7,2.53);
  }
 }
 for(const [,start,end] of passing){
  for(const t of [-1,1])for(const ds of [22,74])arrow(k,end-ds,t*2.5*laneWidth,-t);
  const sign=onRoad(k,end-114,-rim(end-114)-.51);
  sign.pole(iron,0,3.68,0,.24,7.54);
  sign.sign('兩側車道匯入',0xa64a26,2.55,7.38,.22,9,1.95);
  const approach=start-40;
  const span=onRoad(k,approach,-rim(approach)-.51);
  span.pole(iron,0,3.5,0,.27,7.5);
  span.sign('橋面六車道',0x176654,2,7.21,.22,8,1.95);
 }
 // The old road peels away to a small bus turnaround on the valley floor.
 const prev=point(valley.end,valley.offset,.03);
 onRoad(k,valley.end,valley.offset).shape(1,0x757573,0,-2,0,30,4.1,30,0,Math.atan(sample(valley.end).g));
 const market=onRoad(k,valley.end,valley.offset);
 vehicle(market.child(3,.08,-5,1.36),'van',0x488691);
 for(let j=0;j<7;j++)vehicle(market.child(7+j*.64,.09,4-j,1.41),'scooter',0x987b65);
 const guide=onRoad(k,6410,oldStreet(6410)+4.8);
 guide.pole(iron,0,2.74,0,.24,6.22);
 guide.sign('溪谷老街 ↗',0x155e55,0,5.36,.25,8.1,2.13);
 for(let s=6480;s<6600;s+=16){
  const a=onRoad(k,s,oldStreet(s)-3.24);
  a.pole(0xffcc5a,0,.61,0,.18,1.28);
 }

 for(let j=0;j<6;j++){
  const a=new Kit(k.write,prev,sample(valley.end).h+j*.71-1.69);
  const h=5.4+2.7*(j%3);
  a.box([pale,0xcd947e,0x9aaca6][j%3],0,h/2-3,-23,10,h+6,14);
  a.box(j%2?0x48747b:0x94493b,0,h,-23,11,.58,14,0,.07);
  for(let y=2.7;y<h;y+=3.1)a.box(0x405459,0,y,-23,10.21,1.36,14.31);
  a.pole(iron,2,h+1.4,-24,1.6,2.5);
  a.box(j%2?0xcc6836:0x478681,0,3.22,-15.44,11,.31,2.33,0,.16);
  if(j%2===0)person(a.child(2,0,-13.88,1));
 }
 for(let s=6504;s<6640;s+=14){
  const a=onRoad(k,s,oldStreet(s)-9);
  a.p.y=land(a.p.x,-a.p.z);
  a.pole(0x6f5749,0,2,0,.45,5);
  a.orb(0x547e42,0,5,0,7.3,6.8,8.3);
 }
}
