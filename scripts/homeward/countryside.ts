import {Vector3} from 'three';
import {person} from './street';
import {point,sample} from '../../src/homeward/route';
import {parkedPickup} from './parked-pickup';
import {Kit,onRoad} from '../../src/homeward/kit';
import {driveway,rim} from '../../src/homeward/network';
import {link} from './links';
import {footing,land,grazingLand,smooth} from './land';

const dark=0x302c32,cream=0xffefd1,timber=0x805b42;
function ground(k:Kit,s:number,d:number,yaw=0){
 const a=onRoad(k,s,d,0,yaw);
 a.p.y=grazingLand(a.p.x,-a.p.z,land(a.p.x,-a.p.z));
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
 // A few animals drink by the gate. The rest follow the grazed hollow
 // up to the windbreak and the loafing shed on its higher side.
 for(const [i,[s,d,r]] of [[10169,24,-2],[10180,28,.6],[10191,20,-1.3],[10194,35,-1.8],
  [10203,49,1.7],[10240,30,.4],[10248,23,1.8],[10252,20,-1.15],[10267,33,1.17],
  [10272,52,-2.46],[10305,29,-.81],[10311,33,.95],[10314,20,-1.89],
  [10231,66,.32],[10240,70,-1.6],[10232,75,-2],[10226,82,2],[10255,103,2.5],
  [10248,110,-1.2],[10270,119,-.5],[10299,74,-1.8],[10291,80,-2.2],[10286,61,.2]].entries()){
  cow(ground(k,s,d,r),i%3!==2,i%4===1);
 }
 const shed=ground(k,10290,97,1.31);
 shed.box(0x8d806e,0,-.53,0,20,1.7,11.5);
 for(const t of [-1,1]){
  for(let i=-2;i<=2;i++)shed.box(cream,i*4.7,2.57,t*5,.35,4.94,.35);
  shed.box(0xae4332,0,5.8,t*3.2,22,.4,6.7,0,t*.24);
  shed.box(0xf4bf86,0,4.98,t*6.45,22,.3,.21);
 }
 for(let i=0;i<4;i++)shed.pole(0xd3a252,6-i*3,1.24,-2,2.53,1.97);
 for(const [s,d] of [[10281,114],[10290,116]]){
  const tank=ground(k,s,d);
  tank.pole(0xc3cccc,0,3,0,5.82,7.45);
  tank.cone(0x4f817b,0,7.77,0,6.4,2.2);
  for(let j=0;j<3;j++)tank.pole(0x799097,0,1.62+j*2.4,0,5.98,.2);
 }
 let last:Kit|undefined;
 for(let i=0;i<=60;i++){
  const p=ground(k,10165+2.74*i+9*Math.sin(.11*i),22+111*Math.sin(Math.PI*i/60));
  p.box(timber,0,.52,0,.24,2.27,.24);
  if(last)k.beam(0xd3ae7a,last.at(0,1.21,0),p.at(0,1.21,0),.18);
  last=p;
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
 for(let i=0;i<8;i++){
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
  if(i%2===0&&i<6)for(let b=0;b<10;b++){
   const rim=b<3;
   duck(a.child(rim?11.15:8.27+1.36*Math.sin(b*7),rim?.185:.083,7-1.41*b+Math.cos(b),b*.78+i),b%3===2);
  }
 }
}
// The fan on the outside of the bend gets wider as the road turns.
// Each parcel is level. Bunds and the irrigation ditch follow the survey
// in short chords so they cannot spill onto the lane to the old village.
function eastFields(k:Kit){
 const borders=[21,45,70,99];
 const stations=[5995,6035,6074,6108,6145,6188,6226,6268,6310,6349];
 for(let i=0;i<stations.length-1;i++){
  for(let tier=0;tier<3;tier++){
   const lo=stations[i],hi=stations[i+1],s=(lo+hi)/2;
   const near=borders[tier],far=borders[tier+1],width=far-near;
   if(i===8&&tier===2)continue;
   const step=tier===0?.55:tier===1?2.26+smooth((s-6110)/235)*2.75:5+smooth((s-6090)/256)*7.35;
   const level=sample(s).y+step;
   const corner=(u:number,d:number,dy=0)=>point(u,d).setY(level+dy);
   const yard=i===2&&tier===1||i===6&&tier===0||i===7&&tier===2;
   const flooded=!yard&&(i+tier*2)%5===3,ripe=(i+2*tier)%3!==1;
   for(let j=0;j<6;j++){
    const a=lo+j*(hi-lo)/6,b=lo+(j+1)*(hi-lo)/6;
    const strip=(d:number,w:number,y:number,c:number,h:number)=>
     link(k,corner(a,d,y),corner(b,d,y),w,c,h);
    strip((near+far)/2,width+.93,-.08,0x927145,step+3.5);
    strip((near+far)/2,width-.22,0,yard?0xb19e76:flooded?0x699ca8:ripe?0xd8a73b:0x879c38,.16);
    // Grass grows down the tilted bank to the next level.
    const bank=tier===0?1.49:tier===1?step:step*.69;
    const apron=onRoad(k,(a+b)/2,near-.47,0);
    apron.p.y=level;
    const length=corner(a,near).distanceTo(corner(b,near));
    apron.box(tier===1?0x7c973f:0x859641,-bank*.25,-bank*.51,0,1.2,bank*1.24,length+.61,0,0,-.47);
    if(tier>0&&j%3===1){
     for(let t=0;t<4;t++)apron.orb(t%2?0x7d9b3c:0x547d3a,-1.05,-.62+Math.sin(j+t)*.33,1.65*t-2.44,2,2.51,2.4);
    }
    strip(near+.11,1.24,.23,0x8e9d37,.45);
    if(tier===0)strip(near-1.1,1.13,-.26,0x6d9dad,1.76);
    if(yard)continue;
    const rows=tier===0?12:8;
    for(let row=0;row<rows;row++){
     const spacing=(width-2.7)/rows,d=near+1.5+spacing*(row+.5);
     if(flooded&&row%3===1)continue;
     const h=(flooded?.39:ripe?1.12:.73)+.095*Math.sin(row*7+j);
     strip(d,spacing*(flooded?.36:.98),h,ripe&&!flooded?0xe9b839:0x82b348,h+.08);
    }
   }
   for(const u of [lo+.47,hi-.47])link(k,corner(u,near,.19),corner(u,far,.19),1.15,0x96983f,.38);
   if(!yard){
    if(tier===0&&[0,2,4,7].includes(i))for(const j of [0,1]){
     const a=onRoad(k,lo+4.2+j*2.66,near+1.76+j*1.37,0,.9+j*2);
     a.p.y=level+.02;
     person(a,'work',j?0xd65a38:0x267e91);
     a.pole(0xc48d45,.8,.32,-.8,.72,.62);
    }
    continue;
   }
   const lot=onRoad(k,s,far-8,0,1.56);
   lot.p.y=level;
   lot.box(i===6?0xede0b4:0xd9ac81,0,2.7,0,15,5.4,11);
   for(const t of [-1,1]){
    lot.box(0x355658,7.51*t,2.63,0,.12,1.79,6.9);
    for(const z of [-2,0,2])lot.box(cream,7.6*t,2.63,z,.12,1.89,.16);
   }
   for(const t of [-1,1]){
    lot.box(i===6?0x297d79:0xb2452c,0,6.04,t*3.15,16.6,.38,6.6,0,.236*t);
    lot.box(0x315260,t*4.76,2.46,5.52,3.5,1.83,.17);
    lot.box(cream,t*4.76,2.45,5.63,.12,1.9,.17);
   }
   lot.box(0x596064,0,1.93,5.53,4.55,3.89,.22);
   lot.box(0x447878,0,4.34,7.06,15.72,.23,3.65,0,.12);
   for(const x of [-7,-2.56,2.56,7])lot.pole(cream,x,2,8.74,.22,4.05);
   lot.pole(0xbcc9c6,10,3.13,0,4.29,6.38);
   lot.cone(0xba5732,10,7.18,0,4.65,1.83);
   parkedPickup(lot.child(-2,.04,11,.22),0x216097);
   person(lot.child(2,.04,10),'work',0xe5934c);
   for(let j=0;j<6;j++)lot.box(0xe6952b,3.4+j%3,.37+.68*Math.floor(j/3),10,1,.69,1.2);
   if(!tier)link(k,point(s,17.75,.025),lot.at(0,.04,12),4.8,0x988559,2.59);
  }
 }
}
// Keep the seaward view open. The west bank used to drop below the
// driver's eye, so form the benches from road elevation, not valley height.
// Their ends roll down into the orchard and the lane to the tea workshop.
function terraces(k:Kit,lo:number,hi:number,edge:number,count:number){
 for(let tier=0;tier<count;tier++){
  const rise=(tier+.4)*(edge===61?3.65:2.94)+.62*Math.sin(tier*1.8);
  const start=lo+tier*4.9,end=hi-tier*4.42;
  const lip=(s:number)=>{
   const d=edge+7.76*tier+2.8*Math.sin(.032*s+.2*tier);
   const p=point(s,-d);
   const fade=smooth((s-start)/68)*smooth((end-s)/66);
   const floor=land(p.x,-p.z);
   const crest=sample(s).y+rise+1.2*Math.sin(.044*s+.3*tier);
   const y=floor+.49+fade*(crest-floor);
   return (x:number,h:number)=>point(s,-d-x).setY(y+h);
  };
  for(let s=start;s<end;s+=5){
   const a=lip(s),b=lip(Math.min(s+5,end));
   const band=(d:number,h:number,w:number,c:number,depth:number)=>link(k,a(d,h),b(d,h),w,c,depth);
   // Pitch only a thin cap. Tilting a deep footing pushes its buried
   // corner out of the hillside on a steep return to the valley floor.
   const p=a(3.95,0),q=b(3.95,0);
   const depth=16+4*tier;
   const base=onRoad(k,s);
   base.p.lerpVectors(p,q,.5);
   const dy=Math.abs(p.y-q.y);
   base.box(0x666733,0,-(depth+dy)/2-.27,0,8.3,depth,Math.hypot(p.x-q.x,p.z-q.z)+.62);
   band(3.95,0,8.54,tier%2?0x807045:0x706136,Math.max(1,dy+1));
   const bank=tier===0?2.62:4.51;
   base.box(tier%2?0x79933f:0x638041,5.05,-bank*.49,0,1.46,bank*1.11,Math.hypot(p.x-q.x,p.z-q.z)+.82,0,0,.35);
   band(.04,-.23,.73,0xa2b349,1.1);
   band(3.96,.08,7.68,0x859634,.24);
   const aisle=Math.abs(s-(lo+.44*(hi-lo)+tier*1.54))<2.51;
   const boundary=dy>1.46||s-start<10+tier*.87||end-s<10;
   const hut=tier===3&&lo!==11816&&Math.abs(s-start-110)<7;
   if(tier===count-1&&(s-start)%25===5){
    const tree=new Kit(k.write,a(6,0));
    const height=6+2*Math.sin(s);
    tree.pole(0x67513c,0,1.7,0,.4,4.38);
    tree.orb(0x4c7637,0,height*.84,0,height*.96,height*.78,height*.92);
   }
   if(hut){
    if(s===start+110){
     const roof=new Kit(k.write,a(3.9,.22),sample(s).h);
     roof.box(timber,0,0,0,6.8,.55,10.4);
     for(const t of [-1,1]){
      for(const z of [-4.6,0,4.6])roof.pole(0x813424,t*2.76,2.17,z,.38,4.18);
      roof.box(0xc04424,t*2,4.86,0,4.41,.34,11.23,0,0,-t*.36);
      roof.box(cream,t*3.94,3.98,0,.27,.25,11.27);
     }
     roof.pole(0xf6b353,0,5.71,0,.55,.55);
    }
   }else if(boundary){
    for(const x of [1.6,4.8]){
     const plant=new Kit(k.write,a(x,-.06),sample(s).h);
     plant.orb(Math.sin(s*x)>.1?0x507731:0x759538,0,0,0,4.7,3+1.24*Math.cos(s),6.86);
    }
   }else if(aisle){
    band(3.94,.17,7.8,0xd6b27c,.43);
   }else{
    for(const x of [2.24,5.45])band(x,1.68,2.66,(tier+(x>3?1:0))%3===0?0x778d38:0x728333,1.67);
   }
   if(tier===0&&[70,75,120,145].includes(s-lo)){
    const p=new Kit(k.write,a(.81,.13),sample(s).h-.8);
    person(p,'work',s-lo===75||s-lo===145?0x427fa5:0xde6942);
    p.pole(0xdd9a47,0,.43,1.62,.96,.81);
   }
  }
 }
}
function tea(k:Kit){
 terraces(k,11508,11717,21,7);
 terraces(k,11816,12036,61,5);
 terraces(k,12088,12293,21,9);
 for(const [lo,hi,side,rows] of [[11322,11666,1,6],[12576,12662,-1,8]]){
  for(let j=0;j<rows;j++){
   let prev:Vector3|undefined;
   for(let s=lo+1.5*j;s<hi-j;s+=5){
    if(driveway(s,side)||Math.abs(s-11436)<11||Math.abs(s-11360)<10||Math.abs(s-12684)<15){prev=undefined;continue}
    const d=20+j*3.3+2.7*Math.sin(s*.031+.14*j);
    const p=ground(k,s,side*d).p;p.y+=1.15;
    if(prev)link(k,prev,p,2.38,j%3===0?0x778d38:0x728333,1.72);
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
 // Maintain a planted promenade beneath the palms, then widen to a
 // supported apron at the fruit stall before the harbour slip road.
 for(let s=2640;s<2916;s+=4){
  const edge=(u:number)=>point(u,-18.54,-.16);
  link(k,edge(s),edge(s+4),8.56,0xbda988,8.76);
 }
 const kiosk=ground(k,2900,-23);
 kiosk.box(0x8b8170,0,-4.8,0,10.05,9.02,14.36);
 // Tide-stained concrete with pockets of rough black rock at the toe.
 for(const [lo,hi,side] of [[2407,2553,-1],[2648,2902,-1],[19686,19999,1],[20091,21046,1]]){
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
 pasture(k);paddies(k);eastFields(k);tea(k);power(k);
 const quay=onRoad(k,3200);quay.p.y=0;
 for(const i of [0,4,8]){
  pet(quay.child(-23.22,1.02+3.56,79-i*23,-1.26),true);
  pet(quay.child(-21.6,3.56,80-i*23,.38),i===4);
 }
}
