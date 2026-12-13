import {Kit,onRoad} from '../../src/homeward/kit';
import {point,sample,crossing} from '../../src/homeward/route';
import {pale,red,iron} from '../../src/homeward/places';
import {driveway,junctions} from '../../src/homeward/network';
import {land,closest,shore,creek,waterWidth,pastureWeight} from './land';

const navy=0x103950,teal=0x07777b,saffron=0xfdb12e,frost=0xf6f1dc;
const tau=2*Math.PI;
function ground(k:Kit,s:number,d:number,a=0){
 const p=onRoad(k,s,d,0,a);p.p.y=land(p.p.x,-p.p.z);return p;
}
// Tide-stained timber, scored rings, then two whorls of split pinnae.
function coconut(k:Kit,h:number,sway:number){
 const tip=(u:number)=>k.at(sway*u*(2-u),h*u,-.53*sway*u*u);
 for(let j=-1;j<7;j++){
  k.beam(j%2?0x81573c:0x916e48,tip(j/7),tip((j+1)/7),.21+h*.019-.031*j);
  k.beam(0xb79362,tip(j/7),tip((j+.06)/7),.23+h*.019-.031*j);
 }
 const head=new Kit(k.write,tip(1),k.h);
 for(let i=0;i<13;i++){
  const a=head.child(0,0,0,i*2.4),b=i<8?.048:.56;
  a.shape(2,i%2?0x49733c:0x6b893f,2.12,.12+b,0,5.42,.58,1.31,0,0,b);
  a.beam(0x587130,a.at(0,0,0),a.at(3.39,.12+3.1*b,0),.083);
 }
 for(let j=-1;j<=1;j++)head.orb(0x708029,j*.39,-.29,j*-.162,.57,.74,.56);
}
function coast(k:Kit){
 // Break up the promenade around crossings and the tide-pool stairways.
 for(const [s,d,h] of [[24,-20,12],[37,-24,9],[56,-21,14],[121,-26,11],[168,-23,12],[203,-25,14],
  [317,-25,14],[353,-21,10],[519,-21,13],[626,-22,16],[697,-24,12],[802,-26,14],[916,-21,15],
  [1041,-24,13],[1094,-25,16],[1190,-22,12],[1251,-27,14],[1310,-22,10],[1440,-24,12],[1604,-23,13],
  [1831,-27,13],[1970,-26,11],[2064,-23,14],[2268,-21,13],[2310,-22,12],[2430,-16,10]]){
  const p=ground(k,s,d,s*.526);
  if(p.p.y>1.12&&closest(p.p.x,-p.p.z).dist>18)coconut(p,h,1.47*Math.sin(s));
 }
 for(const [s,side] of [[25,1],[83,-1],[230,-1],[563,-1],[971,-1],[1516,-1],[1713,-1],[1901,-1],[2201,1],[2252,1],[2332,-1]]){
  for(let i=0;i<12;i++){
   const u=s+3.72*i;
   if(junctions.some(v=>Math.abs(v-u)<23))continue;
   const a=ground(k,u,side*(18.91+.35*Math.sin(u)));
   if(a.p.y<1.96)continue;
   a.orb(i%2?0x598638:0x738b34,0,.39,0,2.34,1.52,4.89);
   for(let j=-2;j<=2;j++){
    a.orb(i%4===0?0xff9361:j%2?0xd63c68:0xff6781,-side*.51,.92+.27*Math.sin(j+i),j*.73,.67,.47,.77);
   }
  }
 }
 // Rescue lookouts keep a low sight line towards the swimmers.
 for(const [i,s] of [325,671,1219,1575,1998].entries()){
  const p=ground(k,s,-39-i%2*9,-.96+.14*i);
  if(p.p.y<1)continue;
  const c=i%2?teal:0xe64c32;
  for(const x of [-2,2])for(const z of [-1.5,1.5])p.pole(iron,x,1.26,z,.24,6);
  p.box(frost,0,3.68,0,7,.32,5.7);
  p.box(c,0,4.51,-.38,4.5,1.62,3.5);
  p.box(navy,0,5.87,-.38,4.49,1.16,3.46);
  for(const x of [-2,-1,1,2])p.box(frost,x,5.81,1.37,.13,1.41,.1);
  p.box(pale,0,6.42,0,6.4,.26,5.3);p.box(c,0,6.68,0,6.68,.26,5.6);
  p.box(frost,0,4.52,1.39,1.03,.32,.07);p.box(frost,0,4.52,1.4,.32,1.01,.075);
  p.pole(iron,-2,7.2,0,.072,5.6);p.box(saffron,-.94,9.23,0,2.21,1.21,.052);
  p.beam(pale,p.at(2.6,3.73,2.21),p.at(2.6,-.4,6.1),.21);
  for(let j=0;j<12;j++)p.box(0xad7449,2.62,3.59-j*.31,2.47+j*.31,1.31,.13,.37);
 }
 for(const [s,c] of [[34,teal],[101,saffron],[139,red],[716,red],[744,teal],[1160,saffron],[1257,red],[1910,teal]]){
  const a=ground(k,s,-18.72,.23*Math.cos(s));if(a.p.y<1)continue;
  a.pole(0xf7e9ce,0,3.5,0,.091,8);
  for(let j=0;j<8;j++){
   const t=j/7;a.box(j===2||j===5?pale:c,-.68-.18*t,6.94-j*.55,0,1.35+.38*t,.577,.045,0,0,.036);
  }
 }
 // Glazed staircase and a school clock facing the approaching driver.
 const yard=onRoad(k,1556,58);yard.p.y=8.94;
 const clock=yard.child(-25,0,-65);
 clock.box(0xb95634,0,7.48,0,6.84,15.4,7.52);
 clock.box(frost,0,15.51,0,7.79,.57,8.3);
 for(let j=0;j<3;j++)clock.box(teal,0,3+j*3.5,3.82,4.7,2.21,.16);
 clock.shape(1,navy,0,13,3.97,3.94,.22,3.94,0,Math.PI/2);
 clock.shape(1,frost,0,13,4.13,3.52,.13,3.52,0,Math.PI/2);
 clock.box(navy,.47,13.4,4.29,1.44,.15,.096,0,0,.67);
 clock.box(navy,-.18,13.47,4.3,.15,1.14,.096,0,0,.47);
 for(let i=0;i<10;i++){
  const d=yard.child(-32,0,-35+7.6*i);
  d.pole(0x547879,0,1.76,0,.083,3.54);
  d.box([teal,red,saffron][i%3],0,3,-.91,.076,1.09,1.84);
 }
 // Box girder soffit seen from below. Keep deck, pipes and piers untouched.
 for(let s=crossing-156;s<crossing+168;s+=12){
  const p=onRoad(k,s),pitch=Math.atan(sample(s).g);
  for(let j=-2;j<=2;j++)p.box(j%2?0x3f5b65:0x995348,j*6,-3.98,0,1.04,1.17,12.4,0,pitch);
  p.box(iron,0,-4.21,0,28,.84,.57);
 }
}
function woodland(k:Kit){
 // Reserve sight cones for the tea viewpoint, tram, water tower and exposed
 // seaward edge. Separate seed so staff, riders and shops keep their locations.
 let seed=6241;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(const [lo,hi,side,min,depth,n] of [
  [5570,6050,-1,65,112,8],[6040,6560,-1,43,98,16],[6600,7040,-1,52,75,8],[7130,7530,1,41,116,9],
  [7580,8330,-1,39,122,13],[8010,8650,1,58,150,10],[8510,9390,-1,66,114,20],
  [9610,10150,-1,68,105,13],[10070,10860,1,64,113,11],[10800,11320,-1,52,122,8],
  [11680,12780,-1,92,110,14],[12490,13030,1,109,48,8],[13000,14090,-1,102,104,22],
  [18140,18780,1,85,61,9],[18930,19230,-1,81,62,5],[20510,21030,-1,89,100,6]
 ]){
  for(let i=0;i<n;i++){
   const start=lo+r()*(hi-lo),band=min+depth*r();
   for(let j=0;j<17;j++){
    const u=start+(r()-.5)*88;
    if(Math.abs(u-8240)<24)continue;
    const a=ground(k,u,side*(band+(r()-.5)*47),r()*6.27),x=a.p.x,b=-a.p.z;
    const near=closest(x,b);
    if(near.dist<39||near.s>10800&&near.s<12140&&near.side>0||near.s>9100&&near.s<9770&&near.side>0)continue;
    if(Math.abs(b-creek(x))<waterWidth(x)+9||shore(x,b)<21||a.p.y<6)continue;
    const h=(7+r()*11)*(u>17500?.51:1);
    const pine=u>7970&&u<14200&&r()>.21;
    if(u>5982&&u<6212&&near.dist<46||pastureWeight(x,b)>0)continue;
    a.pole(0x735a42,0,h*.28,0,.049*h,.75*h);
    if(pine)a.cone(j%2?0x3b6148:0x496944,0,h*.59,0,h*.48,h);
    else a.orb(i%3?0x5e8148:0x406747,0,h*.57,0,.91*h,.78*h,.92*h);
   }
  }
 }
 // Ochre seed heads punctuate the rock wall on the uphill side.
 for(const [s,d] of [[6225,-1],[6520,-1],[7190,1],[7480,-1],[8160,1],[9650,-1],[10880,-1],[12600,1],[18350,1],[19500,-1]]){
  for(let j=0;j<35;j++){
   const p=ground(k,s+j*1.81,d*(18.6+r()*2.7));
   if(closest(p.p.x,-p.p.z).dist<18||driveway(s+j*1.81,d))continue;
   p.orb(j%3?0x4d7627:0x5d7748,0,.41,0,3.63,2.34,3.11);
   for(let i=0;i<3;i++)p.orb(j%4?0xf4b338:0xffde88,i*.57-.66,1.11+r()*.28,.164,.53,.44,.51);
  }
 }
}
function ridge(k:Kit){
 const tank=ground(k,9510,60);
 for(let i=0;i<48;i++){
  const a=tank.child(0,0,0,tau*i/48);
  // A continuous enamelled gallery on top of the existing ribs.
  for(const [r,y,h,col] of [[22.1,38.8,1.37,0x204b60],[20.28,44.4,.47,teal],[20.27,46.42,3.64,0xeee4c9],
   [20.33,49,2.7,0x138597],[20.35,50.59,.54,saffron],[20.35,52.01,2.25,frost],[20.72,53.21,.57,red]])
   a.box(col,0,y,r,r*.132,h,.27);
  a.box(i%4===1?0x469da9:0x1f6174,0,42,20.23,2.68,3.59,.36);
  a.box(pale,1.31,42,20.49,.132,4.61,.39);
  a.box(0x114658,0,41.4,20.448,2.63,.19,.11);
  a.shape(5,0xffb85b,0,38.92,22.28,2.91,.118,.1);
  if(i%3===1){
   a.box(0x124c6d,0,45.9,20.52,2,.45,.17,0,0,-.36);
   a.box(0x0e989a,-1.25,46.01,20.56,1.18,.43,.18,0,0,.52);
  }
  if(i%4===0){
   a.beam(teal,a.at(9.6,19,0),a.at(17.64,37,0),.24,.7);
   a.box(saffron,0,17,5.51,1.36,27,.31);
  }
 }
 const eye=point(9215).sub(tank.p);
 const badge=new Kit(k.write,tank.p,Math.atan2(-eye.x,eye.z),k.label);
 badge.box(0x136574,0,46.49,20.85,17.29,3.84,.45);
 badge.sign('雲 頂 水 塔',0x106470,0,46.49,21.13,17,3.64);
 for(const t of [-1,1])badge.shape(5,0xffbb44,t*8.6,46.49,21.07,.31,3.71,.18);
 // Tea-pickers' remnant dry walls, small machinery sheds and net roofs.
 for(const [i,[s,d]] of [[6480,-32],[7055,80],[7764,87],[7930,-44],[8730,59],[9940,50],[11105,-52],[12058,-77],[12727,-85]].entries()){
  const a=ground(k,s,d,d>0?1.24:-1.22);
  if(closest(a.p.x,-a.p.z).dist<30)continue;
  const c=i%2?teal:0x965237;
  a.box(0x9a836b,0,-2,0,12,4.04,8.7);
  a.box(0xe3c49e,0,2,-1,10,4.15,5.7);
  a.box(0x32505d,-1,1.74,1.89,4.4,3.52,.13);
  for(let j=-5;j<=5;j++)a.box(c,j,4.49,0,1.02,.33,8.7,0,.148);
  for(const x of [-4.65,4.65])a.pole(iron,x,2,3.96,.13,4.22);
  for(let j=0;j<7;j++)a.box(i%2?saffron:0xbf5b18,2.04+j%3*.76,.28+.51*Math.floor(j/3),3,.72,.49,.74);
  a.pole(0xb2c8c1,2.8,5.9,-2,1.58,2.71);
 }
 for(let s=12960;s<13230;s+=9){
  const g=onRoad(k,s),pitch=Math.atan(sample(s).g);
  for(const side of [-1,1]){
   g.box(0x364956,side*8.63,7.44,0,.32,.31,9.31,0,pitch);
   g.box(0x1d535a,side*10.39,7.46,0,.17,.26,9.31,0,pitch);
   g.box(0x14424c,side*8.63,7.21,0,.76,.31,4.69,0,pitch);
   g.shape(5,s%18?0xffce79:0xcbeaff,side*8.63,7.025,0,.57,.16,4.36,0,pitch);
  }
  g.box(0x334c59,-12.53,2.2,0,.18,4.62,9.29,0,pitch);
  g.box(teal,-12.42,4.66,0,.147,.48,9.24,0,pitch);
  for(let j=-3;j<=3;j++){
   const y=2.9+.54*Math.sin((s+j*1.29)*.21);
   g.box(j%2?0x498a96:0x477f8a,-12.41,y/2,j*1.29,.115,y,1.25);
   g.box(j%2?0x8bb9b5:0xe1d3a7,-12.43,y,j*1.29,.13,.42,1.25);
  }
  g.box(iron,12.53,3.32,.18,.35,6.5,.7);
  for(const side of [-1,1]){
   g.shape(5,0xffca5a,side*12.32,1.17,.74,.43,1.03,.15);
   g.shape(5,0xffecaa,side*12.32,2.21,.74,.43,.22,.15);
  }
 }
 const gate=onRoad(k,12955);
 gate.box(0x155051,0,8.76,.31,26.91,1.88,.52);
 gate.sign('杉 林 明 隧 道',0x155051,0,8.73,.61,11.24,1.7);
}
export function postcards(k:Kit){
 coast(k);woodland(k);ridge(k);
}
