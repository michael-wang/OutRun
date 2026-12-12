import {Vector3} from 'three';
import {Kit,vehicle,onRoad} from '../../src/homeward/kit';
import {sample,tower,crossing,point} from '../../src/homeward/route';
import {railway,lantern,spans,iron,red,pale,busStop} from '../../src/homeward/places';
import {rim,bridgeCycle,pathHeight} from '../../src/homeward/network';
import {person} from './street';
import {land,rand,creek,outerShore as shore} from './land';
const glass=0x2b5a67,cream=0xfff3d4;
// The water main is slung under the seaward cantilever. Keep the whole
// run below the soffit and return through the abutments into buried ducts.
export function waterMain(k:Kit){
 const blue=0x287e90,collar=0x93bfbe;
 const offset=(s:number)=>-rim(s)-3.94;
 const at=(s:number)=>point(s,offset(s),-5.25);
 const [start,end]=spans.find(([s])=>s===15520)!;
 const count=Math.ceil((end-start)/12);
 for(let i=0;i<count;i++){
  const s=start+(end-start)*i/count,e=start+(end-start)*(i+1)/count;
  const a=at(s),b=at(e),v=b.clone().sub(a);
  const pipe=new Kit(k.write,a.lerp(b,.5),Math.atan2(v.x,-v.z));
  const pitch=Math.PI/2+Math.asin(v.y/v.length());
  pipe.shape(1,blue,0,0,0,.82,v.length()+.14,.82,0,pitch);
  const hanger=onRoad(k,s,offset(s));
  hanger.shape(1,collar,0,-5.25,0,.95,.26,.95,0,pitch);
  for(const t of [-1,1])hanger.box(iron,t*.52,-4.95,0,.12,1.6,.27);
  hanger.box(iron,0,-5.73,0,1.18,.15,.29);
 }
 for(const [s,dir] of [[start,-1],[end,1]]){
  // The island landing is well above shore level. Continue the box girder
  // to solid ground, with a service shaft through the end diaphragm.
  for(let j=0;j<80;j+=8){
   const u=s+dir*(j+4),a=onRoad(k,u);
   a.box(0x948e83,0,-2.34,0,2*(rim(u)+5.2),4.37,8.6,0,Math.atan(sample(u).g));
  }
  const chamber=onRoad(k,s,offset(s));
  const depth=Math.max(10,chamber.p.y-land(chamber.p.x,-chamber.p.z)+4);
  chamber.box(0xaba797,0,-depth/2-1.94,0,4.4,depth-3.88,6.4);
  chamber.pole(blue,0,-(depth+5.25)/2,0,.82,depth-5.25);
  chamber.orb(blue,0,-5.25,0,.93,.93,.93);
  chamber.shape(1,blue,0,-depth,-dir*9,.82,18,.82,0,Math.PI/2);
  const pier=onRoad(k,s);
  pier.box(0xbcb7a9,0,-depth/2-1.94,0,2*rim(s)+5,depth-3.88,5.7);
 }
}
function cycleSigns(k:Kit){
 for(const s of [15568,16040,16684,17244,17544]){
  const p=onRoad(k,s,bridgeCycle(s)+2.27,pathHeight(s));
  p.pole(iron,0,2.19,0,.18,4.52);
  p.sign('單車專用道',0x126997,-1.52,4.18,.13,5,1.44);
 }
}
export function bridges(far:Kit,detail:Kit){
 waterMain(detail);cycleSigns(detail);
 const k=onRoad(far,tower);
 // A single split pylon rises from the bay. Keep the deck clearance open at both roads.
 for(const side of [-1,1]){
  k.pole(0x9a9286,side*28,-52,0,17,13,21);
  k.beam(red,k.at(28*side,-49,0),k.at(25.8*side,24,0),5.4,8.3);
  k.beam(red,k.at(25.8*side,23,0),k.at(0,86,0),5.4,8.3);
  k.beam(0xf37747,k.at(25.9*side,23,4.15),k.at(0,86,4.15),.51,.23);
  for(const dir of [-1,1])for(let i=0;i<16;i++){
   const d=dir*(53+16*i);
   k.beam(cream,k.at(side*(11.35-.605*i),59+3.22*i,0),k.at(side*21.62,1.25,d),.33,.33);
   k.box(red,side*21.62,1.2,d,.76,2.4,2.1);
  }
 }
 k.box(red,0,96,0,5.5,32,8.4);
 k.box(red,0,-9,0,59,6,14);
 k.box(cream,0,112.1,0,5.6,.6,8.5);
 for(const [lo,hi] of spans){
  const main=lo===15520;
  for(let s=lo;s<hi;s+=10){
   const end=Math.min(s+10,hi),p=onRoad(far,(s+end)/2);
   const depth=main?4.35:2.25,edge=rim((s+end)/2)+(main?6.22:.84);
   p.box(0x878888,0,-depth/2-.12,0,edge*2,depth,end-s+.48,0,Math.atan(sample(s).g));
   for(const side of [-1,1]){
    p.box(main?red:iron,side*edge,-.92,0,.45,1.3,end-s+.5,0,Math.atan(sample(s).g));
    if(main)for(let a=0;a<4;a++)p.box(red,(edge-.38)*side,.58,3.75-a*2.5,.11,1.2,.13);
   }
  }
  for(let s=lo+30;s<hi;s+=main?79:58){
   if(main&&(Math.abs(s-crossing)<39||Math.abs(s-tower)<287)||Math.abs(s-15150)<75)continue;
   const p=onRoad(far,s);
   p.pole(0xb9ac9b,0,-p.p.y/2-3,0,5.2,p.p.y,8);
   p.box(0xc4b9aa,0,-4.7,0,main?36:rim(s)*1.64,3.1,7);
  }
 }
 for(const j of [-7,0,7])onRoad(far,crossing+j).box(red,0,-4.32,0,44,.35,1.1);
 for(let s=12960;s<13230;s+=9){
  const p=onRoad(detail,s);
  p.box(0xb0a38b,-13.14,4,0,1.1,8.8,10);
  p.box(0xc1baa8,13.14,4,0,1,8.8,1.4);
  p.box(0x9d9585,0,8.7,0,26.7,1.1,10,0,Math.atan(sample(s).g));
  p.box(0xd6c69c,0,8,0,25,.6,1.4);
  p.beam(iron,p.at(12.2,5.8,0),p.at(10,7.9,0),.67,.83);
 }
 // Old local truss bridge upstream, at a lower elevation.
 const oldX=1412,oldN=creek(oldX);
 const old=new Kit(far.write,new Vector3(oldX,35,-oldN),Math.PI/2);
 old.box(0x8c928b,0,-1,0,8,1.9,215);
 for(const side of [-1,1]){
  old.box(0x9e573b,side*4,6,0,.39,.4,210);
  for(let j=-105;j<105;j+=10)
   old.beam(0x9e573b,old.at(side*4,(j+105)%20?6:0,j),old.at(side*4,(j+105)%20?0:6,j+10),.42);
 }
 for(const d of [-70,0,70])old.pole(0x94897c,0,-8,d,4,16);
 vehicle(old.child(-1.7,0,-12),'bus',0x288b86);
 lantern(far);
}
export function trains(far:Kit,detail:Kit){
 for(let i=0;i<2;i++){
  const k=railway(far,i),p=railway(detail,i);
  k.box(0x8a8d86,0,-1.25,0,12,2.3,1280);
  for(let z=-626;z<=626;z+=43){
   if(i===0&&Math.abs(z)>28)k.pole(0xafab98,0,-14,z,2.6,24);
   p.pole(iron,-5.5,3,z,.21,6.6);
   p.box(iron,0,6.16,z,11.8,.19,.2);
   p.box(iron,-2.5,5.88,z,.07,.07,43.5);
  }
  for(const g of [-2.55,2.55])for(const side of [-1,1])p.box(iron,g+side*.68,0,0,.14,.16,1280);
  if(!i)continue;
  // Platforms, waiting room and a dedicated agricultural loading siding.
  for(const side of [-1,1]){
   k.box(0xc4bca7,8.5*side,.27,-100,7.4,1.55,169);
   p.box(0xeeb647,5*side,1.082,-100,.48,.07,169);
   k.box(0x407b7a,8.7*side,5.88,-111,7.9,.68,121,0,0,.087*side);
   for(let j=0;j<10;j++)p.pole(iron,9*side,3.25,-59-j*11.6,.23,4.5);
  }
  const hall=k.child(23,.7,-105);
  hall.box(0xce946e,0,5.3,0,21,12,61);
  hall.box(0x427370,0,11.7,0,23,1.4,65);
  hall.box(cream,0,11,-34,16,23,12);
  hall.pole(0x335359,0,22.7,-34,14,1.25);
  hall.box(0x265a50,0,23.6,-34,18,1.36,14);
  const clock=hall.child(0,17,-34,Math.PI/2);
  clock.shape(1,iron,0,0,-8.23,8,.52,8,0,Math.PI/2);
  clock.shape(1,cream,0,0,-8.58,7,.4,7,0,Math.PI/2);
  clock.box(iron,0,1,-8.89,.34,2.26,.22);
  clock.box(iron,1,-.45,-8.94,2.72,.32,.22,0,0,-.46);
  clock.sign('山 海 車 站',0x15594d,0,-6,8.12,11,2.58);
  for(let j=-25;j<=25;j+=6){
   hall.box(glass,0,5.5,j,21.3,5,4.2);
   for(const side of [-1,1])p.shape(7,j%5?0xffc380:0xafedfc,23+10.72*side,6.2,j-105,.15,4.38,3.6);
  }
  hall.sign('山 海 站',0x125367,0,10.8,-27.5,14,3.8);
  hall.sign('山 海 站',0x125367,0,10.8,-40.5,14,3.8,Math.PI);
  const plaza=k.child(57,-.52,-92);
  plaza.box(0xaaada1,0,0,0,47,.27,128);
  vehicle(plaza.child(-5,.21,6),'bus',0x188480);
  for(let j=0;j<23;j++){
   person(p.child((j%2?1:-1)*(6.7+rand()*3),1.05,-74-rand()*91,rand()*6),j%4?'stand':'walk');
   person(plaza.child(-14+rand()*6,.16,rand()*90-45,rand()*6),'walk');
  }
  for(let j=0;j<8;j++)vehicle(plaza.child(13,.16,35-j*5,1.3),'scooter',0x987b65);
  k.box(0xbab4a1,-27,.14,-127,21,1.55,132);
  k.box(0x778581,-16,.01,-110,4,.42,216);
  k.box(0x9c604a,-32,5,-120,14,9,90);
  k.box(0x446d71,-30,10,-120,26,1.6,96);
  p.sign('青果集貨場',0x315e49,-30,7.7,-74,15,3.6);
  for(let j=0;j<6;j++){
   const a=p.child(-16,.42,-64-j*13);
   a.box(iron,0,.75,0,3,1,12.4);a.box(j%2?0xaa5646:0x3c8980,0,2.45,0,2.9,2.7,12);
   for(let q=0;q<7;q++)a.box(0xc8a568,-5.6,1.35,q*1.53-5,1.37,1.7,1.2);
  }
 }
}
export function boats(far:Kit,detail:Kit){
 for(let i=0;i<29;i++){
  const x=i<12?-75-rand()*472:-122-rand()*1840,n=i<12?525+rand()*1660:rand()*3800;
  if(shore(x,n)>-34||Math.abs(n-2469)<65)continue;
  const p=new Kit(far.write,new Vector3(x,0,-n),rand()*.8-.3),h=13+rand()*11;
  p.orb(pale,0,.43,0,3.5,2.5,11);p.box(0x345469,0,.67,0,3,.6,9);
  p.pole(iron,0,h/2,0,.16,h);
  p.shape(4,0xfff6da,0,1.53,0,h*.38,h*.91,1,1.48);
  p.shape(4,i%4?0xebc28b:red,0,1.7,0,h*.28,h*.66,1,-1.64);
 }
 for(let s=435;s<2220;s+=68+rand()*91){
  const a=sample(s),n=-a.z;
  for(let j=0;j<3+rand()*4;j++){
   const x=a.x-39-rand()*75,nn=n+rand()*64;
   if(shore(x,nn)<16||land(x,nn)<1.6)continue;
   const k=new Kit(detail.write,new Vector3(x,land(x,nn),-nn),rand());
   k.pole(iron,0,1.13,0,.081,2.32);
   k.cone([0xc64b3a,0xf5b62f,0x168986,pale][j%4],0,2.35,0,3.6,.93);
   person(k.child(2,0,.4,rand()*5),'walk');
   person(k.child(-1.7,0,1.18,rand()*6),'stand');
   for(const t of [-1,1])k.box(pale,t*.87,.29,0,.67,.46,1.9,0,.14);
  }
 }
 for(const off of [-21,0,21]){
  const p=new Kit(far.write,new Vector3(93,land(93,2050+off),-2050-off),1.4);
  p.cone(0xeb783e,0,6.4,0,17,4.9);p.pole(cream,0,2.5,0,.41,5);
 }
 const p=onRoad(detail,busStop,16.7,.055);
 vehicle(p,'bus',0x218786);
 // Port walls and a low finger pier.
 for(const [x,n,h] of [[-1240,1850,1.28]]){
  const pier=new Kit(far.write,new Vector3(x,1,-n),h);
  pier.box(0xafab98,-50,0,0,230,4,17);
  pier.box(0x969790,-153,0,-74,18,4,161);
  for(let j=0;j<5;j++){
   const v=pier.child(-37-18*j,0,-25);
   v.orb(0x167288,0,-.2,0,7,4.3,26);
   v.box(cream,0,2,0,5,2.7,8);v.box(glass,0,2.6,0,5.15,.98,8.2);
   v.pole(iron,0,6,1,.3,9);
  }
 }
}
