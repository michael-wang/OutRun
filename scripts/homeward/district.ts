import {Vector3} from 'three';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {point} from '../../src/homeward/route';
import {iron,pale,red,railway} from '../../src/homeward/places';
import {closest,land,footing,rand} from './land';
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

// Use the bridge approach as a second street elevation. Clusters grow inland,
// with a lower, more open strip of workshops along the water.
function skyline(far:Kit,local:Kit,x:number,n:number,u:number,end:number,i:number,j:number){
 const cx=(x+u)/2,cn=(n+end)/2;
 const k=new Kit(far.write,new Vector3(cx,land(cx,cn),-cn),(rand()-.5)*.23);
 const w=u-x-21,d=end-n-22;
 const block=i+11*j;
 if(cn>1970&&i>=3&&end>2320&&i%3!==0){
  // Fish cold store, covered loading docks, and the row of folding roof vents.
  k.box(0xaba397,0,-1.76,0,w,4,d);
  const count=i%2?3:2;
  for(let l=0;l<count;l++){
   const a=k.child(0,0,d*((l+.5)/count-.5));
   const h=7+rand()*3;
   a.box(l%2?0xaba99a:0xd9c8b8,0,h*.5,0,w*.83,h,d/count-1);
   a.box(l%2?0x448585:0x8f5344,0,h+1,0,w*.86,.8,d/count,0,.116);
   a.box(0x395864,w*.419,h*.39,0,.45,h*.76,d/count*.65);
  }
  return true;
 }
 if(cn<1560||cn>2320||i<3)return false;
 if(i===6&&cn>2200){
  const r=Math.min(d,w);
  k.box(0xb58664,0,3,0,w,9,d);
  for(let l=0;l<7;l++){
   k.pole(l%2?0x487577:0xedd6a9,0,9+l*3,0,r*(l%2?.86:.99),3.22);
  }
  k.pole(0x397574,0,30,0,r*.94,1.1);
  k.cone(0xb84a32,0,34,0,r*.93,7.1);
  return true;
 }
 const hotel=i===6&&cn>2085&&cn<2200;
 if(!hotel&&block%7!==2&&block%13!==0)return false;
 const base=hotel?0xf2e2c9:block%2?0xc8795e:0xc6b6a0;
 k.box(base,0,2.2,0,w,9,d);
 const count=hotel?3:2;
 for(let l=0;l<count;l++){
  const h=hotel?[23,64,38][l]:13+Math.floor(rand()*9)*3;
  const a=k.child(w*((l+.5)/count-.5),6,(l%2?1:-1)*d*.11,(l-1)*.105);
  const width=w/count*.79,depth=d*(.49+rand()*.15);
  a.box(base,0,h*.5,0,width,h,depth);
  const glass=hotel?0x3c798a:block%2?0x494f51:0x5b6776;
  a.box(glass,0,h*.52,0,width*.68,h*.91,depth+.15);
  a.box(glass,0,h*.49,0,width+.15,h*.89,depth*.62);
  if(!hotel){
   a.box(base,0,h*.52,0,width+.37,h*.95,depth*.09);
   a.box(0x5b7475,0,h+1.15,0,width+1.8,1.5,depth+1.8,0,-.058);
  }else if(l===1){
   for(const z of [-.26,0,.26])a.box(pale,0,h*.48,depth*z,width+.61,h*.93,1);
   a.box(0xd56747,0,h+2,0,width+1,3.78,depth+.6);
  }
  const near=new Kit(local.write,a.p,a.h);
  for(let y=2;y<h;y+=hotel?3.5:6.6){
   near.box(base,0,y,0,width+1.3,.67,depth+1.42);
   if(!hotel)near.box(0x937366,width*.22,y+1,0,width*.12,3.32,depth+.32);
  }
  a.box(hotel?0x40777e:0xa39080,0,h+.4,0,width+1.4,.91,depth+1.5);
  a.box(pale,0,h+2,1,width*.61,3.71,depth*.54);
  if(hotel&&l===1){
   a.pole(iron,0,h+8,0,.49,12);
   a.box(red,1.7,h+12.5,0,3.4,2.4,.2);
  }
 }
 return true;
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
   if(skyline(far,local,x,n,u,end,i,j))continue;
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
    const k=new Kit(far.write,at(a,b),rand()*.26-.13);
    if(rand()<.09){
     k.orb(0x4f7448,0,4,0,13,11,13);
     k.orb(0x6a834d,3,3,3,9,8,8);
     continue;
    }
    const w=(u-x-24)/3*(.63+rand()*.32),d=(end-n-22)/4*(.72+rand()*.23);
    const height=4+Math.floor(rand()*4)*3.3+(a>510&&a<815&&b>1070&&rand()>.72?9:0);
    const type=Math.floor(rand()*5);
    k.box(walls[Math.floor(rand()*walls.length)],0,height*.5-2,0,w,height+4,d);
    if(type===1){
     for(const t of [-1,1])k.box(0x418286,0,height+.52,d*.25*t,w+.73,.64,d*.54,0,t*.19);
    }else k.box(roofs[Math.floor(rand()*roofs.length)],0,height+.2,0,w+.22,.68,d+.21);
    if(rand()>.47)k.box(pale,w*.19,height+1.32,-d*.26,w*.41,2.1,d*.34);
    if(height>14||a<410||b>1770){
     const near=new Kit(local.write,k.p,k.h);
     if(type===0){
      near.box(0x678585,0,height/2,0,w*.67,height*.86,d+.15);
      for(const t of [-1,1])near.box(0x526268,0,height/2,d*.24*t,w+.15,height*.69,d*.24);
     }else if(type===1){
      near.box(0x485858,0,height*.7,0,w+.17,1.83,d*.7);
     }else for(let y=2;y<height;y+=3.45){
      if(type===2)near.box(0x566766,0,y,0,w+.15,1.4,d+.15);
      else{
       const c=type===3?0x426473:0x666461;
       near.box(c,0,y,0,w+.14,1.67,d*.62);
       near.box(c,w*.14,y,0,w*.52,1.47,d+.15);
      }
     }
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
 // The bus ramp crosses the block diagonally. The upper two doors use
 // the near corner of the plaza. The lower lane enters beyond the scooter row.
 const lots=[-17,-17,-74,-92,-111,-132,-154,-176,-198];
 const lane=(z:number)=>{
  const a=station.at(88,0,z);
  a.y=station.p.y-.32-.057*Math.max(0,-z-143);
  return a;
 };
 link(local,station.at(76,-.36,-32),station.at(138,-.36,-32),7.2,0x878381,1.4);
 link(local,station.at(78,-.36,-106),lane(-106),7.2,0x878381,1.4);
 for(let i=0;i<lots.length;i++){
  const z=lots[i],x=(i===1?135:109)+rand()*3,p=station.child(x,0,z,i<2?Math.PI:Math.PI/2);
  const entry=i<2?station.at(x-3,-.34,-29):station.at(91.61,lane(z).y-station.p.y,z);
  const porch=i<2?station.at(x-3,-.34,-24.9):station.at(x-7.8,0,z);
  if(i>=2)porch.y=Math.max(entry.y-.62,Math.min(entry.y+.82,land(p.p.x,-p.p.z)+.61));
  p.p.y=porch.y-.09;
  link(local,entry,porch,4.4,0x878381,1.52);
  p.box(0x9a9289,0,-2.48,0,16.6,5.1,16.2);
  const h=6+3*(i%4);
  p.box(walls[i%6],0,h*.5-2,0,16,h+4,13);
  p.box(roofs[i%5],0,h+.3,0,16.5,.51,14);
  for(let f=2;f<h;f+=3)p.box(0x4d6565,0,f,0,16.2,1.35,13.2);
  if(i>=2){
   const start=i===2?-60:(lots[i-1]+z)/2;
   const end=i===lots.length-1?z-11:(z+lots[i+1])/2;
   link(local,lane(start),lane(end),8,0x878381,3.44);
  }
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
    if(row===-5&&(i===-3||i===4&&s%3!==0)){
     const a=new Kit(far.write,p.clone(),yaw+(i<0?0:Math.PI));
     const {top,drop}=footing(a,17,13);
     if(drop<4.5){
      a.p.y=top;
      const roof=i<0?0x33787d:0xb04c38;
      a.box(0x908374,0,-(drop+3)/2,0,17,drop+3,13);
      a.box(i<0?pale:0xe6b078,0,2.55,0,13,5.1,9);
      for(const t of [-1,1]){
       a.box(roof,0,5.8,t*2.86,15.9,.32,6.14,0,t*.29);
       for(const x of [-4,4])a.box(0x3a5a67,x,3.12,t*4.54,3.5,1.91,.18);
       a.box(0x526673,t*6.54,1.98,0,.12,3.96,4.45);
      }
      a.box(0xd5bda2,0,5.48,0,12.9,.94,4.55);
      a.pole(0xb7c4c9,7.35,2.3,-3,2,4.6);
      a.pole(iron,7.35,4.36,-3,2.1,.24);
     }
    }
    prev=p;
   }
  }
 }
}
export function district(far:Kit,k:Kit){blocks(far,k);school(far,k);orchard(far,k)}
