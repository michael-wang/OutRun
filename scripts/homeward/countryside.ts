import {Vector3} from 'three';
import {Kit,onRoad} from '../../src/homeward/kit';
import {driveway,rim} from '../../src/homeward/network';
import {link} from './links';
import {footing,land} from './land';

const dark=0x302c32,cream=0xffefd1,timber=0x805b42;
function ground(k:Kit,s:number,d:number,yaw=0){
 const a=onRoad(k,s,d,0,yaw);
 a.p.y=land(a.p.x,-a.p.z);
 return a;
}

// Local +Z is the muzzle. A patch of hide wraps around the barrel, so the
// silhouette also reads from the back on the second half of the bend.
function cow(a:Kit,grazing:boolean,brown:boolean){
 const hide=brown?0xab572f:0x302c2e;
 a.orb(hide,0,1.16,0,.98,1.16,2.28);
 a.orb(cream,0,1.17,-.18,1.01,1.16,1.48);
 a.orb(hide,.15,1.36,-.21,.78,.79,.92);
 for(const t of [-1,1]){
  for(const z of [-.72,.69]){
   const x=t*.32,u=z+.12*t;
   a.orb(hide,x,.86,z,.36,.88,.48);
   a.beam(cream,a.at(x,.66,z),a.at(x,.03,u),.17);
   a.box(dark,x,.07,u,.22,.18,.27);
  }
 }
 const h=grazing?.63:1.65;
 a.beam(hide,a.at(0,1.29,.64),a.at(0,h,1.18),.62,.72);
 const head=a.child(0,h,1.29,grazing?.16:-.44);
 head.orb(hide,0,0,0,.64,.69,.71);
 head.orb(cream,0,-.07,.25,.25,.58,.31);
 head.orb(0xe69d87,0,-.29,.36,.51,.32,.42);
 for(const t of [-1,1]){
  head.orb(hide,t*.39,.16,0,.36,.14,.21);
  head.orb(dark,t*.207,.03,.243,.09,.11,.09);
  head.beam(cream,head.at(.18*t,.21,0),head.at(.31*t,.46,-.06),.091);
 }
 a.beam(hide,a.at(0,1.48,-.88),a.at(-.17,.51,-1.19),.074);
 a.orb(dark,-.17,.47,-1.18,.14,.37,.15);
}
function pet(a:Kit,cat:boolean){
 const c=cat?0xef9634:0xaf6736,h=cat?.42:.68;
 a.orb(c,0,h*.67,0,h*.59,h*.81,h*1.52);
 for(const t of [-1,1]){
  for(const z of [-.46,.47])a.pole(cream,t*h*.17,.22*h,z*h,.105,.5*h);
  a.cone(c,t*h*.21,h*1.36,h*.58,h*.25,h*.46);
  a.orb(dark,t*h*.16,h*1.07,h*.857,.05,.05);
 }
 a.orb(c,0,h,h*.61,h*.69,h*.71,h*.63);
 a.orb(cream,0,h*.88,h*.89,h*.43,h*.33,h*(cat?.19:.58));
 a.orb(dark,0,h*.94,h*(cat?.99:1.16),.07,.057);
 const tip=a.at(-h*.23,1.37*h,-h);
 a.beam(c,a.at(0,h*.81,-h*.52),tip,h*.18);
 a.beam(cream,tip,a.at(-.23*h,h*1.58,h*(cat?-1.2:-.72)),h*.16);
}
function pasture(k:Kit){
 for(const [lo,hi] of [[10143,10218],[10228,10344]]){
  let prev:Kit|undefined;
  for(let s=lo;s<=hi;s+=4){
   const p=ground(k,s,17+.65*Math.sin(s*.05));
   p.box(timber,0,.51,0,.19,1.65,.19);
   if(prev)for(const y of [.51,1.04])k.beam(0xc19667,prev.at(0,y,0),p.at(0,y,0),.114,.13);
   prev=p;
  }
 }
 for(const [i,[s,d,r]] of [[10169,24,-2],[10180,28,.6],[10191,20,-1.3],[10194,25,-1.8],
  [10203,35,1.7],[10240,30,.4],[10248,23,1.8],[10252,20,-1.15],[10267,23,1.17],
  [10272,32,-2.46],[10305,27,-.81],[10311,33,.95],[10314,20,-1.89]].entries()){
  cow(ground(k,s,d,r),i%3!==2,i%4===1);
 }
 const a=ground(k,10235,21);
 a.box(0x83746a,0,.44,0,1.3,1.19,4.4);
 a.box(0x70a6ac,0,1.04,0,1.09,.035,4.1);
 pet(ground(k,10221,17.5,-.88),false);
}
function duck(a:Kit,feeding:boolean){
 const h=feeding?.35:.67;
 a.orb(cream,0,.31,0,.42,.44,.81);
 a.beam(cream,a.at(0,.31,.19),a.at(0,h,.34),.17);
 a.orb(cream,0,h,.34,.28,.29,.28);
 a.box(0xf79127,0,h-.035,.527,.16,.086,.204);
 for(const t of [-1,1]){
  a.orb(dark,t*.115,h+.027,.39,.047,.047);
  a.pole(0xe28b29,t*.096,.084,0,.054,.18);
 }
}
function paddies(k:Kit){
 // Keep the flooded beds level, with a footpath between consecutive steps.
 for(let i=0;i<6;i++){
  const s=6000+27*i;
  const a=onRoad(k,s,-29.5);
  const {top,drop}=footing(a,23,25.7);
  a.p.y=top;
  a.box(0x96804e,0,-(drop+1)/2,0,23,drop+1,25.7);
  a.box(i%2?0x759963:0x749dae,0,.045,0,21.6,.1,24.2);
  for(const t of [-1,1]){
   a.box(0xa1a243,11.13*t,.083,0,.76,.19,25.7);
   a.box(0x839346,0,.08,12.49*t,22,.18,.76);
  }
  for(let row=0;row<16;row++){
   const x=-10+row*1.28;
   if(!(i%2)&&row>10){
    a.box(0xadd4d8,x,.1,4*Math.sin(row),.11,.012,5+row%4);
    continue;
   }
   for(let j=-5;j<=5;j++){
    const tall=i%2!==0,h=(tall?.82:.39)+.11*Math.sin(row*5+j*2);
    a.box(tall?0xe9b839:0x82b348,x,h*.53,j*2.1,tall?1.23:.75,h,2.23);
   }
  }
  if(i%2===0)for(let b=0;b<10;b++){
   const rim=b<3;
   duck(a.child(rim?11.15:8.27+1.36*Math.sin(b*7),rim?.185:.083,7-1.41*b+Math.cos(b),b*.78+i),b%3===2);
  }
 }
}
function tea(k:Kit){
 // Bend the hedges with the hill. Aisles run up from the existing farm drives.
 for(const [lo,hi,side,rows] of [[11512,11735,-1,8],[11322,11666,1,6],[12094,12286,-1,12],[12576,12662,-1,8]]){
  for(let j=0;j<rows;j++){
   let prev:Vector3|undefined;
   for(let s=lo+1.5*j;s<hi-j;s+=5){
    if(driveway(s,side)||Math.abs(s-11436)<11||Math.abs(s-11360)<10||Math.abs(s-12684)<15){prev=undefined;continue}
    const d=20+j*3.3+2.7*Math.sin(s*.031+.14*j);
    const p=ground(k,s,side*d).p;
    const rise=lo===12094?j*1.31*Math.sin(Math.PI*(s-lo)/(hi-lo)):0;
    p.y+=rise+1.15;
    if(prev){
     if(rise>.04)link(k,prev.clone().setY(prev.y-1.02),p.clone().setY(p.y-1.02),3.76,0x707134,2+rise);
     const path=lo===12094&&Math.abs(s-12180-j*1.5)<4;
     if(path)link(k,prev.clone().setY(prev.y-.88),p.clone().setY(p.y-.88),3.6,0xba9b69,.49);
     else link(k,prev,p,2.38,j%3===0?0x778d38:0x728333,1.72);
    }
    prev=p;
   }
  }
 }
}
function power(k:Kit){
 // One traverse of the valley. Insulators and catenaries end on the same arms.
 const steel=0x57646a;
 let last:Vector3[]=[];
 for(const [x,n] of [[3720,5860],[3940,5740],[4160,5620],[4380,5500],[4600,5380],[4820,5260]]){
  const a=new Kit(k.write,new Vector3(x,land(x,n),-n),2.07);
  const legs=[];
  for(const t of [-1,1])for(const u of [-1,1]){
   const p=a.at(t*5,0,u*5);
   p.y=land(p.x,-p.z);
   legs.push(p);
  }
  const base=Math.max(...legs.map(p=>p.y))-a.p.y+1;
  for(const [i,p] of legs.entries()){
   k.pole(0x999586,p.x,p.y-1,p.z,2,5);
   k.beam(steel,p,a.at(i<2?-5:5,base,i%2?5:-5),.49);
  }
  const widths=[5,3.9,2.86,1.84,1.42,1.06,.26];
  for(let j=0;j<6;j++){
   const corners=(l:number)=>[-1,1].flatMap(t=>[-1,1].map(u=>a.at(t*widths[l],base+7*l,u*widths[l])));
   const p=corners(j),q=corners(j+1);
   for(const i of [0,1,2,3]){
    k.beam(steel,p[i],q[i],.35);
    for(const other of [i^1,i^2]){
     k.beam(steel,p[i],q[other],.17);
     if(other>i)k.beam(steel,q[i],q[other],.24);
    }
   }
  }
  const ends:Vector3[]=[];
  for(const t of [-1,1])for(const y of [28,36]){
   const width=y===28?10.5:7.54;
   const tip=a.at(t*width,base+y,0);
   k.beam(steel,a.at(0,base+y,0),tip,.38);
   k.beam(steel,a.at(0,base+y+4,0),tip,.22);
   for(let i=0;i<5;i++)a.pole(0xa2caca,t*width,base+y-i*.34-.31,0,.68,.26);
   const end=tip.clone();end.y-=1.9;
   const start=last[ends.length];
   ends.push(end);
   if(!start)continue;
   let prev=start;
   for(let i=1;i<=14;i++){
    const f=i/14,p=start.clone().lerp(end,f);
    p.y-=36*f*(1-f);
    k.beam(0x4c5058,prev,p,.105);prev=p;
   }
  }
  last=ends;
 }
}
function seawall(k:Kit){
 // Tide-stained concrete with pockets of rough black rock at the toe.
 for(const [lo,hi,side] of [[2407,2553,-1],[2648,2757,-1],[19686,19999,1],[20091,21046,1]]){
  for(let s=lo;s<hi;s+=5){
   const a=onRoad(k,s,side*(rim(s,side)+2.6));
   const b=onRoad(k,s+5,side*(rim(s+5,side)+2.6));
   a.p.y-=.55;b.p.y-=.55;
   link(k,a.p,b.p,4.2,0x83756a,3.98);
   const band=Math.sin(s*.053)+.6*Math.cos(s*.12);
   if(band<-.71)continue;
   for(let j=0;j<4;j++){
    const r=1.7+.71*band+1.16*Math.sin(s*9+j);
    const stone=onRoad(k,s+j*1.38,side*(rim(s,side)+9.6+1.37*j+2*Math.sin(s+j*17)));
    stone.p.y=0;
    stone.shape(2,j%2?0x645d58:0x72655a,0,.24*r,0,2.15*r,1.88*r,2.7*r,s,.26,.12);
   }
  }
 }
 for(const [s,d] of [[2688,-49],[20190,73],[20277,49],[20437,72],[20600,45],[20885,67]]){
  const a=onRoad(k,s,d,0,.77);a.p.y=0;
  a.pole(0xea5126,0,.56,0,1.41,1.68);
  a.pole(cream,0,1.24,0,1.43,.34);
  a.pole(dark,0,1.61,0,.26,1.78);
  a.shape(5,0xffb940,0,2.55,0,.41,.43,.4);
 }
}
export function countryside(k:Kit){
 seawall(k);
 pasture(k);paddies(k);tea(k);power(k);
 const quay=onRoad(k,3200);quay.p.y=0;
 for(const i of [0,4,8]){
  pet(quay.child(-23.22,1.02+3.56,79-i*23,-1.26),true);
  pet(quay.child(-21.6,3.56,80-i*23,.38),i===4);
 }
}
