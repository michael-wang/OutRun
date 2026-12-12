import {Vector3} from 'three';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {sample} from '../../src/homeward/route';
import {pale,iron,red,railway} from '../../src/homeward/places';
import {rand,closest,creek,waterWidth,shore,land} from './land';

function ground(root:Kit,x:number,n:number,heading=0){
 return new Kit(root.write,new Vector3(x,land(x,n),-n),heading,root.label);
}
function people(k:Kit,coat:number){
 k.orb(0x986c4f,0,1.56,0,.34,.39,.33);
 k.orb(0x363334,0,1.66,-.045,.37,.25,.34);
 k.orb(coat,0,1.05,0,.56,.76,.37);
 for(const d of [-1,1]){
  k.box(0x324456,d*.116,.415,0,.155,.83,.195);
  k.orb(0xb9825b,d*.292,1.04,.012,.147,.64,.18);
 }
}
function palm(p:Kit,h:number){
 const tip=p.at(.16,h,0);
 p.beam(0x806242,p.at(0,-.72,0),tip,.38,.42);
 for(let j=0;j<8;j++){
  const a=p.child(.16,h,0,j*2.4);
  a.shape(2,j%2?0x658440:0x527344,1.24,.63,0,3.3,.34,.82,0,0,.47);
  a.shape(2,j%2?0x719348:0x456a42,3.19,.74,0,2.8,.22,1.23,0,0,-.35);
  a.shape(2,0x587832,4.32,.04,0,1.09,.17,.69,0,0,-.88);
 }
}
export function views(local:Kit,far:Kit){
 // Bike path, passenger queue, a coastal food stand, and off-street service lane.
 const station=onRoad(local,924,18,.08);
 for(let j=0;j<6;j++)people(station.child(rand()-.5,0,j*1.16-2.9,rand()+1),[0xcc5345,pale,0xd39e36,0x567985][j%4]);
 for(const [x,n] of [[-37,111],[-42,124],[-63,365],[48,1240],[83,1350],[120,1510],[98,1610],[213,866],[201,849],[193,835],[235,1840],[227,1813]]){
  if(closest(x,n).dist>18)palm(ground(local,x,n,rand()*3),7.8+rand()*4);
 }
 for(let i=0;i<84;i++){
  const x=94+rand()*36,n=1540+rand()*720;
  if(closest(x,n).dist<26||shore(x,n)<8)continue;
  if(i%3===0)people(ground(local,x,n,rand()*3),[0x3d8993,0xf19855,pale][i%5%3]);
  else ground(local,x,n).orb(i%2?0x688849:0x96a85b,0,.42,0,3+rand(),1.3,2.36);
 }
 for(const [s,side] of [[290,-1],[1520,-1],[2940,-1],[3460,1],[3540,1],[17760,1],[18540,-1],[21050,-1]]){
  const p=onRoad(local,s,side*23,0,side*Math.PI/2);
  p.p.y=land(p.p.x,-p.p.z);
  p.box(0xbca784,0,-.89,0,13,2.14,9);
  for(const x of [-4.8,4.8])for(const z of [-2.6,2.6])p.pole(iron,x,1.78,z,.15,3.5);
  p.box(s%3?0xe5803c:0x39797f,0,3.61,0,11.6,.38,7,0,.056);
  p.box(pale,0,.78,0,8.4,1.53,2.26);
  for(let j=-2;j<=2;j++){
   p.box(0xa57846,j*1.63,1.69,0,1.47,.49,1.74);
   p.orb(j%2?0x7e9f47:0xfdae35,j*1.63,1.96,0,1.48,.48,1.42);
  }
  p.sign(s<3000?'現切水果':'漁獲直送',0x9c4435,0,3.42,3.6,5.36,1.21);
  people(p.child(1,.17,2.72),0x468d86);
 }
 // Place shade by catchments, not at constant gaps along the centreline.
 for(const [cx,cn,rx,rn,amount] of [
  [597,4250,465,218,27],[1910,4120,568,295,39],[2990,4850,810,340,53],
  [3760,5500,384,534,42],[4350,5020,407,455,47],[3530,3980,464,400,72],
  [2750,3550,640,235,102],[2230,3400,474,320,51],[1760,3290,420,200,31],
  [-1520,3040,527,259,19],[-2210,2700,557,272,32],[-2610,3020,218,219,13]]){
  for(let c=0;c<amount;c++){
   const x0=cx+(rand()-.5)*2*rx,n0=cn+(rand()-.5)*2*rn;
   for(let i=0;i<16;i++){
    const x=x0+(rand()+rand()-1)*65,n=n0+(rand()+rand()-1)*48;
    const {s,side,dist}=closest(x,n);
    if(dist<18||dist>195||s<4000||s>10700&&s<12150&&side>0||s>14530&&s<17600||s>19000&&side<0)continue;
    if(Math.abs(n-creek(x))<waterWidth(x)+4||shore(x,n)<8)continue;
    const k=ground(local,x,n,rand()*6);
    const fir=s>7850&&s<14700;
    const h=(fir?11:6)+rand()*(fir?12:9),radius=h*(fir?.47:.76);
    k.pole(0x654f3c,0,h*.23,0,h*.044,h*.78);
    if(fir){
     k.cone(i%2?0x2c5140:0x426348,0,h*.55,0,radius,h*.74);
     k.cone(i%3?0x4c674d:0x547052,0,h*.78,0,radius*.66,h*.6);
    }else k.orb(i%2?0x4a7846:0x73964c,0,h*.66,0,radius,.67*h,radius*.82);
   }
  }
 }
 // Tea parcels on the lower shoulders, broken by farm accesses.
 for(const [s,d,yaw] of [[6680,-42,.67],[7220,48,.45],[7470,-43,.84],[8100,-45,1.83],
  [10020,43,1.99],[11050,50,-1.34],[11450,-42,.89],[11770,42,.26],[13730,-58,1.16]]){
  const a=onRoad(local,s,d);const start=ground(local,a.p.x,-a.p.z,yaw);
  for(let row=-8;row<=8;row++)for(let j=-11;j<12;j++){
   if(j===5||j===-6||Math.abs(j)+Math.abs(row)*.7>14)continue;
   const p=start.child(row*3.38+4*Math.cos(j*.21),0,j*4.7,.176*Math.sin(j*.21));
   const x=p.p.x,n=-p.p.z;
   if(closest(x,n).dist<16)continue;
   const end=p.at(0,0,-2.36),base=p.at(0,0,2.36);
   const rise=land(end.x,-end.z)-land(base.x,-base.z);
   p.p.y=land(x,n);
   p.box(row%2?0x658336:0x89a243,0,-.06,0,2.35,2.1,Math.hypot(rise,4.88),0,Math.atan(rise/4.72));
  }
 }
 // Stone outcrops and ground cover on the inside of the road cut. Keep the ocean side open.
 for(let j=0;j<620;j++){
  const s=4550+rand()*16500;
  if(s>14620&&s<17650||s>11080&&s<12040||s>6450&&s<8150)continue;
  const side=s>19000?-1:rand()>.44?-1:1;
  const p=onRoad(local,s,side*(17+rand()*17));
  if(shore(p.p.x,-p.p.z)<8)continue;
  const wall=s>8450&&s<10300||s>12500&&s<14600;
  for(let q=0;q<7;q++){
   const k=p.child(rand()*5-2,0,rand()*15-7.5,rand());
   const x=k.p.x,n=-k.p.z,at=closest(x,n);
   if(at.dist<15||Math.abs(n-creek(x))<waterWidth(x)+10)continue;
   k.p.y=land(x,n);
   const r=(wall?2.7:1.1)*(.55+rand());
   k.shape(2,q%3===1?0x677c43:q%3===2?0x888459:0x837764,0,r*.11,0,1.4*r,.95*r,2*r,rand(),.24,.18);
  }
 }
 // The receiving side of the station stays visible while the waiting hall passes on the right.
 const depot=railway(local,1).child(-29,0,131);
 depot.box(0xb6b19b,0,-2,0,55,4.8,97);
 depot.box(0xa77956,-8,4,0,25,8,64);
 depot.box(0x3f7374,-8,9,0,34,2,70);
 depot.sign('山海農會　集貨場',0x236440,9.15,8,0,23,4.74,-Math.PI/2);
 for(let i=-4;i<=4;i++){
  depot.box(0xc9914a,6,2.41,i*6.5,4,4,5.36);
  depot.box(0x50665a,6,2.63,i*6.5,4.12,.29,5.4);
 }
 for(const z of [-22,-6,19])vehicle(depot.child(16,.41,z,.27),'van',0xbcd9c2);
 // Finish quay. The sails are on the water; flags and mooring posts occupy a paved forecourt.
 for(const side of [-1,1])for(let i=0;i<13;i++){
  const s=21300+i*24;const p=onRoad(local,s,side*14.22);
  p.pole(iron,0,3.48,0,.15,7.56);
  p.box(i%2?red:pale,.95*side,6,0,1.84,1.74,.09);
 }
 for(let s=21200;s<=21660;s+=54){
  const p=onRoad(local,s,23);p.p.y=land(p.p.x,-p.p.z);
  p.box(0xb0a68d,0,-1,0,17,2.32,54.6,0,Math.atan(sample(s).g));
  p.pole(iron,-5.5,3.78,0,.27,7.62);
  p.box(iron,-6.75,7.49,0,3.42,.26,.35);
 }
 for(let i=0;i<10;i++){
  const p=onRoad(far,21400+i*32,250+12*Math.sin(i*.86));
  if(shore(p.p.x,-p.p.z)>0)continue;
  p.p.y=0;
  p.orb(pale,0,1,0,7,3.4,19);p.pole(iron,0,14.7,0,.28,31);
  p.shape(4,i%3?pale:0xe3955b,0,2,0,11,26,1,.72);
 }
}
