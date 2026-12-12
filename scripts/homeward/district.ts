import {Vector3} from 'three';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {point} from '../../src/homeward/route';
import {iron,pale,red,railway} from '../../src/homeward/places';
import {closest,land,rand} from './land';
import {link} from './links';
import {person} from './street';

function school(far:Kit,local:Kit){
 const a=onRoad(far,1556,58),p=onRoad(local,1556,58);
 p.p.y=a.p.y=8.94;
 a.box(0xc6bda0,19,-2,0,115,4,183);
 // A 200 m inner lane, with real semicircular ends. Leave the street-facing side open.
 const turf=0x8da74d,pu=0xd5372a;
 for(let i=0;i<2;i++){
  const r=i?17:24,c=i?turf:pu,y=i?.115:.06;
  a.box(c,0,y,0,r*2,.1,46);
  for(const side of [-1,1])a.pole(c,0,y,side*23,2*r,.1);
 }
 for(let lane=0;lane<=5;lane++){
  const r=17.4+1.23*lane;
  for(const side of [-1,1]){
   p.box(pale,r*side,.184,0,.095,.04,46.1);
   for(let i=0;i<25;i++){
    const arc=(j:number)=>p.at(r*Math.cos(j*Math.PI/25),.186,side*(23+r*Math.sin(j*Math.PI/25)));
    p.beam(pale,arc(i),arc(i+1),.13);
   }
  }
 }
 p.box(pale,-20.6,.2,-19,6.55,.04,.4);
 for(const z of [-24,24]){
  for(const x of [-3,3])p.box(pale,x,1.3,z,.12,2.4,.12);
  p.box(pale,0,2.5,z,6,.14,.14);
 }
 for(const [x,z,count,h] of [[48,0,16,Math.PI/2],[5,-69,10,0],[32,71,5,Math.PI]]){
  const w=count*7.3,b=a.child(x,0,z,h),k=p.child(x,0,z,h);
  b.box(0xd38d62,0,5.9,0,w,12.1,13);
  b.box(0x548d84,0,12.13,0,w+1,.73,15);
  for(let i=0;i<3;i++){
   b.box(0x375c61,0,2.5+4*i,6.56,w-.4,2,.3);
   b.box(pale,0,.56+4*i,7.7,w,1.06,1.8);
  }
  for(let j=0;j<=count;j++)k.box(0xffdfad,7.3*j-w/2,6,8,.46,12,.46);
 }
 const door=p.child(-34,0,55,Math.PI/2);
 for(const t of [-6.5,6.5])door.box(0xba5c41,t,2.52,0,1.55,5.6,1.9);
 door.box(pale,0,5.35,0,16,.91,2.6);
 door.sign('海風國民小學',0x994732,0,4.64,1.34,12,1.76);
 door.pole(iron,6,3.43,1.4,.18,7.7);
 door.sign('海風國小',0x994732,6,5.7,1.72,2.02,5.6,-1.2);
 for(let z=-83;z<=86;z+=8){
  if(Math.abs(z-55)<11||z<52&&z>-48)continue;
  p.box(0xb5674c,-35,.16,z,.58,1.5,8);
  p.box(pale,-35,.61,z+3.7,.71,2.23,.69);
  if(z%3===0){
   p.pole(0x78624a,-32,3,z,.41,6);p.orb(0x547745,-32,6.44,z,7.2,5.2,6.2);
  }
 }
 const flag=a.child(29,0,26);
 flag.pole(pale,0,7.1,0,.21,14.5);
 flag.box(red,1.8,12.7,0,3.6,2.4,.07);
 flag.box(0x264d8a,.9,13.3,0,1.8,1.2,.09);
 for(let i=0;i<14;i++)person(p.child(-19+rand()*2,.18,rand()*42-21),'walk',i%2?pale:0x4687bc);
 for(const z of [-26,26]){
  for(const x of [-17,17]){
   p.pole(iron,x,1.65,z,.14,3.4);p.box(pale,x,3.1,z,1.93,1.18,.16);
   p.pole(red,x,2.88,z-Math.sign(z)*.4,.64,.11);
  }
 }
 link(local,point(1501,19,.02),door.at(0,.1,-3),10,0xc6bda0);
}

function blocks(far:Kit,local:Kit){
 const at=(x:number,n:number)=>new Vector3(x,land(x,n)+.17,-n);
 const fronts=[444,854,1372,1752].map(s=>point(s,121));
 const rows=[61,177,305,-fronts[0].z,591,720,-fronts[1].z,954,1076,1204,
  -fronts[2].z,1522,1643,-fronts[3].z,1856,1973,2085,2207,2320,2411].sort((a,b)=>a-b);
 const built:number[][]=[];
 const cols=[65,150,228,312,392,476,565,672,792,922,1065];
 const walls=[0xe6c6a3,0xc1bcb1,0xe2d6bf,0xae7961,0x9db5b1,0xd8ae89];
 const roofs=[0x4c7f80,0x967468,0x944536,0xb1a696,0xb9b9ab];
 for(const [j,n] of rows.entries()){
  const end=rows[j+1];if(!end)continue;
  const spur=fronts.find(q=>-q.z===n);
  let connected=false;
  for(let i=0;i<cols.length-1;i++){
   const x=cols[i],u=cols[i+1];
   if(closest(x,n).dist<51||closest(x,end).dist<51||x<345&&end>1370&&n<1665)continue;
   built.push([x,n,u,end]);
   if(spur&&!connected&&x>=spur.x){
    link(local,spur.setY(land(spur.x,-spur.z)+.18),at(x,n),10);connected=true;
   }
   link(local,at(x,n),at(x,end),8);
   link(local,at(x,n),at(u,n),j%3?8:13);
   const plaza=(i*11+j*7)%13===4;
   if(plaza){
    const k=new Kit(far.write,at((x+u)*.5,(n+end)*.5));
    k.box(0xa19279,0,-1,0,48,2.4,54);
    k.box(0xb95840,0,4,0,26,8,19);
    for(let l=0;l<3;l++)k.box(l%2?0xcf7237:0x336965,0,8+l*2,0,33-6*l,2.4,25-6*l);
    for(let l=0;l<4;l++)k.orb(0x668246,-18,6,17-l*11,13,14,12);
    continue;
   }
   const density=i>7?.67:.96;
   for(let f=0;f<3;f++)for(let g=0;g<4;g++){
    if(rand()>density)continue;
    const a=x+12+(f+.5)*(u-x-24)/3,b=n+11+(g+.5)*(end-n-22)/4;
    if(closest(a,b).dist<59||a<365&&b>1370&&b<1660)continue;
    const k=new Kit(far.write,at(a,b),rand()*.12-.06);
    const w=(u-x-24)/3*(.63+rand()*.32),d=(end-n-22)/4*(.72+rand()*.23);
    const height=4+Math.floor(rand()*4)*3.3+(a>510&&a<815&&b>1070&&rand()>.62?14:0);
    k.box(walls[Math.floor(rand()*walls.length)],0,height*.5-2,0,w,height+4,d);
    k.box(roofs[Math.floor(rand()*roofs.length)],0,height+.2,0,w+.22,.68,d+.21);
    if(rand()>.47)k.box(pale,w*.19,height+1.32,-d*.26,w*.41,2.1,d*.34);
    if(height>14||a<410){
     const near=new Kit(local.write,k.p,k.h);
     for(let y=2;y<height;y+=3.45)near.box(0x586867,0,y,0,w+.15,1.4,d+.15);
     near.pole(iron,-w*.32,height+1.35,d*.31,1.8,2.23);
    }
   }
  }
 }
 // Fill the wedges between the orthogonal back streets and the curving frontage.
 // Keep the beach bus interchange, school and the splayed junction sight lines open.
 for(let s=85;s<2350;s+=23+5*rand()){
  if(Math.abs(s-1556)<117||[444,854,1372,1752].some(j=>Math.abs(s-j)<23))continue;
  for(let d=56;d<178;d+=25){
   const p=onRoad(far,s,d+rand()*3,0,rand()*.18-.09);
   const x=p.p.x,n=-p.p.z;
   if(built.some(([a,b,c,e])=>x>a-13&&x<c+13&&n>b-13&&n<e+13))continue;
   if(s>880&&s<983&&d<112)continue;
   p.p.y=land(x,n);
   const h=5+Math.floor(rand()*3)*3.3;
   if(rand()<.28){
    p.orb(0x53764b,3,4,1,11,11,9);p.orb(0x819352,-5,3,-3,8,9,8);
   }else{
    p.box(walls[Math.floor(rand()*6)],0,h/2-1,0,14,h+2,15);
    p.box(roofs[Math.floor(rand()*5)],0,h+.22,0,14.5,.67,15.4);
    for(let i=2;i<h;i+=3.3)p.box(0x455d61,0,i,0,14.13,1.48,12);
    p.pole(0x989d93,3,h+1,-5,2,2.3);
   }
  }
 }
 // Rental court behind the bus bay. A planted median separates it from the cycle path.
 const court=onRoad(local,922,54);
 court.box(0xa7a697,0,-3.1,0,48,6.32,86);
 for(let i=0;i<3;i++){
  const a=court.child(13,0,i*22-25,Math.PI/2);
  a.box(0xe9cd9d,0,2.5,0,19,5,12);
  a.box(i===1?0xc67a36:0x378787,0,5,1,19.7,.6,16,0,.06);
  a.sign(['單車出租','海濱遊客中心','淋浴更衣'][i],0x246765,0,3.6,6.1,12,1.74);
  for(let j=0;j<6;j++)vehicle(a.child(j*1.2-3,.16,8,.36),'scooter',j%2?0x987b65:0x9fb8b3,false);
 }
 link(local,point(854,37,.15),court.at(-17,.19,32),7.6);
 for(let i=0;i<6;i++)vehicle(court.child(-9,.16,24-i*10,Math.PI*.4),'car',i%2?0xd0c4b5:0x428586);
 const station=railway(local,1);
 for(let i=0;i<9;i++){
  const z=-22-i*22,p=station.child((i===1?135:109)+rand()*3,0,z,Math.PI/2);
  p.p.y=land(p.p.x,-p.p.z);
  const h=6+3*(i%4);
  p.box(walls[i%6],0,h*.5-2,0,16,h+4,13);
  p.box(roofs[i%5],0,h+.3,0,16.5,.51,14);
  for(let f=2;f<h;f+=3)p.box(0x4d6565,0,f,0,16.2,1.35,13.2);
  const a=station.at(88,0,z+11),b=station.at(88,0,z-11);
  a.y=land(a.x,-a.z)+.18;b.y=land(b.x,-b.z)+.18;
  if(i!==1)link(local,a,b,8);
 }
}
function orchard(far:Kit,k:Kit){
 for(const [s,d] of [[12060,287],[12420,348],[12850,431],[13150,218],[13550,261],
   [13825,-143],[14170,-162],[14460,-142],[14690,-156],[14880,-115],[15075,-171],[15120,-276],[15265,-260],[15445,-268]]){
  const origin=onRoad(far,s,d);
  const x=origin.p.x,n=-origin.p.z;
  // Orient narrow plots along contour lines, staggering the upper and lower edges.
  const yaw=Math.atan2(land(x+12,n)-land(x-12,n),land(x,n+12)-land(x,n-12));
  const base=new Kit(far.write,origin.p,yaw);
  for(let row=-6;row<=6;row++){
   let prev:Vector3|undefined;
   for(let i=-6;i<7;i++){
    const p=base.at(i*12,0,row*6+4*Math.sin(.25*i+row*.08));
    p.y=land(p.x,-p.z)+.47;
    if(closest(p.x,-p.z).dist<67||s>14600&&Math.abs((p.x-1292)*.6+(-p.z-2745)*.8)<55||p.y<16){prev=undefined;continue}
    if(prev)link(k,prev,p,4.6,row===-1?0xad9871:row%3?0x798935:0x96aa50,1.5);
    if(row===5&&i%2)far.orb(0x577140,p.x,p.y+1.4,p.z,7,5.4,6.2);
    if(row===-5&&i%4===0){
     const a=new Kit(far.write,p,yaw);
     a.box(i?pale:0xba8868,0,1,0,14,9,11);
     a.box(i?0x468989:0xb34f34,0,5.85,0,16,.84,12,0,.1);
     a.box(0x325265,0,3,0,14.2,1.6,11.2);
    }
    prev=p;
   }
  }
 }
}
export function district(far:Kit,k:Kit){blocks(far,k);school(far,k);orchard(far,k)}
