import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {pale,iron,red,ropeway,cable} from '../../src/homeward/places';
import {land,rand,creek,waterWidth,closest,shore} from './land';
import {point} from '../../src/homeward/route';
import {link} from './links';
import {person,tin} from './street';

function ground(k:Kit,s:number,d:number,h=0){
 const a=onRoad(k,s,d,0,h);
 a.p.y=land(a.p.x,-a.p.z);
 return a;
}

function estuary(far:Kit,k:Kit){
 // Work yards on the landward side of the railway, then the drying grounds on the north bank.
 // Group the two north-bank yards behind a single gate on each bank.
 // There is no turning off the elevated estuary crossing.
 let coldStore,slipway;
 for(const [s,d,yaw,gate,floor] of [[3620,-47,.09,3620,10.2],[3722,-54,.23,3724,11.92],
  [3780,57,-.32,3768,13.6],[4200,56,-.12,0,19.22],[4315,76,-.2,4336,15.42],[4450,-75,.44,4512,15.7]]){
  const a=ground(far,s,d,Math.sign(d)*Math.PI/2+yaw);
  a.p.y=floor-.2;
  const drive=(x:number)=>a.at(x,.24,21.6);
  if(gate)link(k,point(gate,Math.sign(d)*15.12,.046),drive(s===4450?16:s===4315?-23:0),6.6,0x85847d,3.4);
  if(s===4200)coldStore=a.at(-33.9,.31,18);
  if(s===4315&&coldStore){
   const turn=point(4246,36).lerp(coldStore.clone().lerp(drive(32),.3),.53);
   turn.y=coldStore.y-.86;
   link(k,coldStore,turn,6.6,0x85847d,3.4);
   link(k,turn,drive(32),6.6,0x85847d,3.4);
  }
  if(s===4450)slipway=drive(-24);
  const b=new Kit(k.write,a.p,a.h,k.label);
  a.box(0xb1aaa0,0,-3.2,0,68,6.8,45);
  for(let j=-1;j<2;j++){
   const h=j===1?9:6.5;
   a.box(j?0xb3c1b7:0xf1ddbf,j*20,h/2,-6,19,h,23);
   const shed=b.child(j*20,0,-6);
   tin(shed,20,25,h+.9,j===0?0xb75e42:0x358486);
   shed.box(0x365961,0,2.77,11.6,13,4.7,.4);
   for(let i=-2;i<3;i++)shed.box(iron,i*3.26,3.01,11.86,.13,5.21,.17);
   for(let i=0;i<7;i++)shed.box(i%3?0x438fa7:0xe5af56,7+i%2*1.45,.91+.89*Math.floor(i/2),14,1.43,.87,1.2);
   if(j===0)shed.sign(s<4000?'製冰冷藏':'漁會加工場',0x1b5f72,0,h,12.1,12,2);
   vehicle(shed.child(0,.43,21,.08),'van',j===0?pale:0x4489a7);
   person(shed.child(3,.43,18),'work');
  }
 }
 // Travel lift and a fishing boat hauled clear of the water for hull maintenance.
 const yard=ground(far,4300,-44,-.26);
 if(slipway)link(k,yard.at(0,.345,-43.5),slipway,6.6,0x85847d,3.4);
 yard.box(0xb8ac90,0,-2.65,0,42,5.9,88);
 for(const t of [-1,1]){
  for(const z of [-10,10]){
   yard.pole(0x31363c,10*t,1.36,z,2.3,2.2);
   yard.box(0xe69a35,10*t,11,z,1.75,19,1.68);
   yard.box(0x478c90,0,19.78,z,22,2.7,2);
   yard.beam(iron,yard.at(8*t,18,z),yard.at(t*3,3,z),.26);
  }
  yard.box(0xe6a232,t*10,16,0,1.41,1.73,22);
 }
 yard.orb(0x904739,0,5,0,13,8,39);
 yard.box(0x246886,0,7.6,0,12,3.1,33);
 yard.box(pale,0,11,4,9,5.3,13);
 yard.box(0x2e5260,0,12,4,9.2,1.88,13.4);
 for(const t of [-1,1])yard.box(iron,t*3,1.53,0,1.8,2.6,27);
 for(let i=0;i<12;i++){
  const rack=ground(k,4370+rand()*82,27+rand()*16,rand()*.27);
  rack.box(0xa28b63,0,.41,0,2.8,1.2,5.2);
  rack.box(0xd9cdaa,0,1.09,0,2.6,.18,5);
  if(i%3===0)person(rack.child(-2.2,0,0,-1.4),'work');
 }
 // Vegetation following both banks rather than the road.
 for(let i=0;i<380;i++){
  const x=-222+rand()*580,n=creek(x)+(i%2?1:-1)*(waterWidth(x)+5+rand()*25);
  if(closest(x,n).dist<24||shore(x,n)<4)continue;
  const y=land(x,n),h=1.7+rand()*4;
  k.shape(6,i%3===0?0x818f49:0x527345,x,y+h*.37,-n,h*2,h,h*1.4);
 }
}

function grove(k:Kit){
 // Unequal clumps from the verge into the slopes. A few clearings show the trunks further in.
 const greens=[0x264c3b,0x3e683b,0x4f7539,0x618044,0x385f47,0x486f48];
 for(const side of [-1,1]){
  for(let i=0;i<96;i++){
   const s=4490+rand()*1130,d=22+rand()*149;
   const count=5+rand()*12;
   for(let j=0;j<count;j++){
    const u=s+(rand()+rand()-1)*64,v=d+(rand()+rand()-1)*42;
    if(v<18||v>176||u<4550&&side<0||u>5510&&v<45||v<64&&Math.abs(u-(side<0?4810:5130))<34)continue;
    const a=ground(k,u,v*side);
    const x=a.p.x,n=-a.p.z;
    if(closest(x,n).dist<17||Math.abs(n-creek(x))<waterWidth(x)+7||a.p.y<4)continue;
    const h=9+rand()*16,w=h*(.49+rand()*.43);
    const c=greens[Math.floor(rand()*greens.length)];
    a.box(0x66503a,0,h*.29,0,.36+h*.027,h*.72,.63,0,rand()*.18-.09,rand()*.14-.07);
    a.shape(6,c,0,h*.75,0,w,h*.7,w*.91,rand()*4);
    if(v<51){
     a.shape(6,greens[i%6],side*2,h*.57,1,w*.74,.4*h,w*.78);
     a.shape(6,greens[(i+j)%6],side*(rand()*7+.3),.62,0,4+rand()*8,2+rand()*3,6);
    }
   }
  }
  for(let s=4620+rand()*40;s<5460;s+=6+rand()*16){
   const inset=rand()*5,base=14+inset;
   const a=ground(k,s,side*base,rand()*.38-.19);
   const h=12+rand()*6,reach=side*(rand()*6-base*.88);
   a.pole(0x594537,0,h*.31,0,.73+rand()*.87,h*.78);
   for(const dir of [-1,1]){
    const x=dir===1?reach:side*4,y=h+rand()*3;
    a.beam(0x694d38,a.at(0,6.1,0),a.at(.42*x,h*.78,dir),.71);
    a.beam(0x69503a,a.at(.42*x,h*.78,dir),a.at(x,y,3*dir),.47);
    a.orb(greens[Math.floor(rand()*6)],x,y,dir*3,12+rand()*7,7.4+rand()*3,11+rand()*8);
   }
   a.orb(greens[Math.floor(rand()*6)],0,h+3,0,13,12,15);
   for(let i=0;i<6;i++)a.shape(6,greens[i],side*(rand()*10+1),.61,i*3-7,3+rand()*3,1+rand()*4,4+rand()*3);
  }
 }
}

function reservoir(far:Kit,k:Kit){
 // A flared municipal water tower with an observation ring inside the long right bend.
 const a=ground(far,9510,60);
 const b=new Kit(k.write,a.p,a.h,k.label);
 a.pole(0x938673,0,-5,0,49,12);
 a.pole(0xf1dfbf,0,17,0,11,34);
 for(let j=0;j<12;j++){
  const leg=a.child(0,0,0,j*Math.PI/6);
  leg.beam(0xe9e2ca,leg.at(13,0,0),leg.at(8,19,0),1.48,1.63);
  leg.beam(0xe9e2ca,leg.at(8,19,0),leg.at(17,37,0),1.52,1.8);
 }
 for(let j=0;j<7;j++)a.pole(0x398e9c,0,31+j,0,20+j*3.2,1.14);
 a.pole(pale,0,45,0,39,16);
 for(const y of [36,49,53])a.pole(y===49?0x158390:0xdf6336,0,y,0,40.2,y===49?3:1.32);
 a.pole(iron,0,39,0,44,1.37);
 a.cone(0x358891,0,55.7,0,42,5.6);
 a.pole(pale,0,59,0,7,4);a.pole(iron,0,65,0,.43,12);a.shape(5,0xff4930,0,71,0,.86,1,.86);
 for(let i=0;i<32;i++){
  const t=b.child(0,0,0,i*Math.PI/16);
  t.box(0x325865,0,42,19.57,3.31,3.42,.54);
  t.box(pale,0,40.95,21.62,4.33,.13,.15);t.pole(pale,2,40.19,21.62,.16,1.63);
 }
 const sign=b.child(0,0,0,-.81);
 sign.sign('雲頂水塔',0x146f78,0,46.72,19.75,12,2.36);
 for(let t=0;t<3;t++){
  const p=ground(k,9408+t*24,30+rand()*8);
  p.box(0xd0bea2,0,.35,0,19,3.74,19);
  p.box(0x527b72,0,4.72,0,12,5.32,14);p.box(pale,0,7.53,0,13,.58,15);
 }
}
function rope(k:Kit){
 for(const endpoint of [0,1]){
  const d=endpoint?ropeway.right:ropeway.left;
  const a=ground(k,ropeway.at,d);
  const h=cable(endpoint,0).y-a.p.y;
  for(const side of [-1,1]){
   a.beam(iron,a.at(0,0,side*5),a.at(0,h,side*2),1.21);
   a.box(0xd14a35,0,h*.71,0,2.61,1.01,7);
  }
  a.box(iron,0,h,0,2,1.17,11);
  a.box(0x447668,0,2,0,19,6,22);
  a.box(pale,0,5.33,0,21,.71,24);
 }
 for(const track of [-1,1])for(let j=0;j<28;j++)k.beam(iron,cable(j/28,track),cable((j+1)/28,track),.155);
}
export function uplands(far:Kit,k:Kit){
 estuary(far,k);grove(k);reservoir(far,k);rope(k);
}
