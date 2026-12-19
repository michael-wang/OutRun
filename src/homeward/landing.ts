import {Vector3} from 'three';
import {Kit,onRoad,type Label} from './kit';
import type {Skin} from './harbour';
import type {QuaySigns} from './quay-signs';

const shell=0xfff4d8,white=0xf6ffff,navy=0x103557,sea=0x008a9f,blue=0x145ca2;
const glass=0x10344b,red=0xf34222,gold=0xffac1b,rubber=0x162233,steel=0x95aeb3;
const half=Math.PI/2;

// A squid jigger, bow out. Keep the crest, lamp strings and wheelhouse
// separated in projection from the quay road, including the first bend.
function squidBoat(p:Kit,skin:Skin,art:QuaySigns){
 const stations=[[-18,3.2,4.5],[-14,4.9,4.3],[-6,5.22,4.15],[5,5.28,4.36],[11,4.81,4.95],[16,3.3,6.03],[20,.06,7.86]];
 for(const side of [-1,1]){
  const v=(i:number,t:number)=>{
   const [z,w,h]=stations[i];
   return p.at(side*w*(.78+.22*t),-1+(1+h)*t,z*(.88+.12*t));
  };
  for(let i=0;i<stations.length-1;i++){
   for(const [lo,hi,col] of [[0,.35,0x842c2b],[.35,.55,sea],[.55,.61,navy],[.61,.84,white],[.84,.92,blue],[.92,.96,white],[.96,1,red]]){
    skin.quad(col,v(i,lo),v(i+1,lo),v(i,hi),v(i+1,hi));
    if(i===0)skin.quad(col,v(0,lo),v(0,hi),p.at(0,v(0,lo).y,stations[0][0]*(.88+.12*lo)),p.at(0,v(0,hi).y,stations[0][0]*(.88+.12*hi)));
   }
   const a=v(i,1),b=v(i+1,1),raise=(u:Vector3)=>u.clone().add(new Vector3(0,1.13,0));
   skin.quad(0x67918c,a,b,p.at(0,a.y,stations[i][0]),p.at(0,b.y,stations[i+1][0]));
   p.beam(navy,a,b,.21);p.beam(white,raise(a),raise(b),.119);
   for(const t of [0,.5]){
    const u=a.clone().lerp(b,t);p.beam(white,u,raise(u),.115);
   }
  }
  for(const z of [-12,-9,-6,-3,0,3,6,9]){
   const x=(Math.abs(z)>8?5.06:5.32)*side;
   p.beam(navy,p.at(x,4.59,z+.39),p.at(x,2.59,z),.1);
   p.shape(6,z<2?rubber:gold,x,2.78,z,.86,1.61,1.12);
  }
  // Hanging lamps along twin outriggers, leaving room to read the name.
  for(const [a,b] of [[-15,-8],[3,14]]){
   const x=side*5.74;
   for(const z of [a,b]){
    p.beam(shell,p.at(side*3,4.36,z),p.at(x,9,z),.175);
    p.beam(navy,p.at(0,16,-6),p.at(x,9,z),.064);
   }
   p.box(navy,x,9,(a+b)/2,.22,.22,b-a+.35);
   for(let z=a+.36;z<b;z+=1.04){
    p.box(blue,x,8.73,z,.49,.44,.46);
    p.shape(6,0xffe498,x,8.05,z,.78,1.12,.78);
    p.shape(5,0xffebaf,x,8.06,z,.703,.61,.622);
   }
  }
 }
 // Broad red eaves, a raked windscreen, twin exhausts and radar.
 p.box(shell,0,6.03,-2.41,8.27,3.86,11.22);
 p.box(sea,0,5.46,-2.41,8.37,.24,11.3);
 p.box(navy,0,7.95,-2.41,9.38,.29,12.4);
 p.box(shell,0,9.79,-1.61,7.26,3.65,8.58);
 p.box(glass,0,10.23,-1.61,7.41,1.88,8.65);
 p.box(glass,0,10.25,2.99,7.25,2.02,.31,0,.29);
 p.box(white,0,11.54,-1.35,8.87,.54,10.5);
 p.box(red,0,11.92,-1.35,9.06,.32,10.63);
 for(let j=-2;j<=2;j++)p.box(shell,j*1.77,10.26,3.19,.185,2.12,.23,0,.29);
 art.put(p,art.number,0,8.7,2.73,4.53,1.19);
 art.put(p,art.fish,0,6.63,3.23,3.37,1.95);
 art.put(p.child(4.19,6.78,-2.41,-half),art.boat,0,0,0,10.67,2.24);
 for(const s of [-1,1]){
  for(let i=-2;i<=2;i++)p.box(shell,s*3.74,10.22,-1.61+i*2.1,.13,2.04,.16);
  p.pole(navy,s*2.97,10.16,-7.35,.7,5.31);
  p.pole(red,s*2.97,12.24,-7.35,.74,.51);
  p.beam(white,p.at(s*2.95,12,-3.66),p.at(s*3.43,18.9,-3.66),.122);
  p.beam(navy,p.at(s*4.9,16.3,-5),p.at(0,19.85,-5),.08);
  p.beam(navy,p.at(s*3,5.4,-17.7),p.at(0,19.85,-5),.083);
 }
 p.box(white,0,16.31,-5,10.2,.24,.29);
 p.pole(navy,0,16.97,-5,.36,10.2);
 p.pole(shell,0,12.94,-.29,1.64,1.86);
 p.box(white,0,14.02,-.29,4.44,.58,.97);
 p.beam(navy,p.at(0,19.85,-5),p.at(0,12.22,15),.072);
 p.beam(white,p.at(0,5.02,12),p.at(0,12.22,15),.24);
 const flag=p.child(0,20.3,-5,-1.29);
 flag.box(red,3.48,0,0,6.97,3.23,.06);
 art.put(flag,art.pennant,3.48,0,.043,6.96,3.22);
 p.box(0x176666,0,5.35,-12.1,6.71,2.5,5.68);
 for(let j=0;j<8;j++)p.shape(6,j%2?red:gold,3.32,6.5,-14.6+j*.73,.89,.86,.78);
}

function cooler(p:Kit,art:QuaySigns,x:number,y:number,z:number){
 p.box(white,x,y+.286,z,1.34,.56,.87);
 p.box(steel,x,y+.493,z,1.35,.043,.88);
 p.box(shell,x,y+.56,z,1.38,.096,.91);
 art.put(p,art.crate,x,y+.247,z+.445,.99,.426);
 for(const s of [-1,1])p.box(sea,x+s*.54,y+.305,z,.062,.63,.932);
}

function crew(p:Kit,coat:number,driving=false){
 const hip=driving?.51:.9;
 for(const s of [-1,1]){
  p.box(rubber,s*.149,.23,driving?.32:.04,.21,.45,.34);
  p.beam(navy,p.at(s*.149,.35,driving?.32:0),p.at(s*.136,hip,0),.219);
  p.beam(coat,p.at(s*.25,hip+.52,0),p.at(s*.33,hip+.19,.25),.17);
  p.beam(gold,p.at(s*.33,hip+.19,.25),p.at(s*.26,hip+.24,.58),.133);
 }
 p.box(coat,0,hip+.26,0,.49,.72,.38);
 p.box(sea,0,hip+.08,.19,.5,.63,.07);
 p.orb(0xbf7950,0,hip+.812,.025,.39,.46,.38);
 p.orb(shell,0,hip+1,0,.551,.238,.53);
 p.box(shell,0,hip+.94,.19,.49,.055,.41);
}

// Short-wheelbase three-wheeler with a corrugated canopy and a low
// tailgate, or a mast lift with the same strapped foam boxes on its forks.
function carrier(p:Kit,art:QuaySigns,lift:boolean){
 const paint=lift?gold:0x0a62ac;
 const tyre=(x:number,z:number)=>{
  p.shape(1,rubber,x,.387,z,.776,.259,.776,0,0,half);
  p.shape(1,steel,x,.387,z,.44,.283,.44,0,0,half);
  p.shape(1,navy,x,.387,z,.23,.305,.23,0,0,half);
 };
 p.box(navy,0,.46,-.29,1.31,.28,2.27);
 p.box(paint,0,.81,-.67,1.47,.49,1.64);
 p.box(rubber,0,1.02,.1,.72,.23,.74);
 crew(p.child(0,.65,.16),lift?blue:red,true);
 for(const s of [-1,1]){
  tyre(s*.72,-.81);
  p.box(navy,s*.65,1.68,-.38,.084,1.58,.08);
  p.beam(navy,p.at(s*.57,.64,1),p.at(s*.65,2.49,.79),.07);
 }
 p.box(paint,0,2.48,.24,1.64,.156,1.63);
 p.box(shell,0,2.56,.25,1.68,.06,1.67);
 if(lift){
  p.box(gold,0,1.08,-1.24,1.58,.86,.72);
  p.shape(5,0xff7416,0,2.73,-.27,.21,.33,.21);
  for(const s of [-1,1]){
   tyre(s*.72,.85);
   p.box(rubber,s*.51,1.86,1.32,.185,3.58,.22);
   p.box(steel,s*.35,2.21,1.38,.085,2.61,.19);
   p.box(navy,s*.48,1.4,1.94,.2,.11,1.28);
  }
  p.box(rubber,0,3.59,1.32,1.22,.18,.23);
  p.box(0xbe7948,0,1.57,2,1.69,.24,1.07);
  for(let i=0;i<3;i++)cooler(p,art,0,1.69+.63*i,2);
 }else{
  tyre(0,1.31);
  p.beam(steel,p.at(0,.37,1.38),p.at(0,1.51,.89),.17);
  p.box(navy,0,1.47,.81,1.15,.083,.097);
  p.box(paint,0,1.21,1.067,.68,.46,.36);
  p.shape(5,0xffe7a8,0,1.23,1.26,.38,.22,.08);
  p.box(blue,0,.99,-1.41,1.86,.18,1.98);
  for(const s of [-1,1]){
   p.box(paint,.88*s,1.31,-1.41,.109,.59,1.98);
   p.box(shell,.94*s,1.18,-1.41,.03,.067,1.98);
   p.box(red,.64*s,.85,-2.4,.33,.18,.12);
  }
  p.box(paint,0,1.31,-2.37,1.81,.54,.162);
  art.put(p.child(0,0,0,Math.PI),art.cart,0,1.31,2.46,1.09,.47);
  for(let i=0;i<3;i++)cooler(p,art,0,1.09+(i%2)*.63,-.94-Math.floor(i/2)*.92);
 }
}

function dock(k:Kit,skin:Skin,art:QuaySigns){
 const base=onRoad(k,3200);base.p.y=0;
 const boat=base.child(-51,0,53,.65);
 squidBoat(boat,skin,art);
 const pier=base.child(0,3.56,0);
 for(const [z,x,h,d] of [[70,3.3,6.34,16],[32,3.2,4.53,-18]]){
  pier.pole(navy,-34,.46,z,.62,.91);
  pier.pole(gold,-34,.92,z,.89,.17);
  pier.beam(0xb99458,boat.at(x,h,d),pier.at(-34,.64,z),.123);
 }
 // Tie the lift to the hook coordinates of the fixed outer crane.
 const sling=pier.child(-49,13,-8,-.45);
 sling.box(navy,0,-1.01,0,.39,.93,.37);
 sling.box(0xa65320,0,-5.48,0,3.29,.38,2.27);
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   sling.beam(gold,sling.at(0,-1.43,0),sling.at(s*1.61,-5.58,t*1.1),.123);
   for(let j=0;j<3;j++)cooler(sling,art,.705*s,-5.29+j*.63,.46*t);
  }
 }
 // A second, low jib swings the catch over the quay to the sorting table.
 const jib=pier.child(-33,0,45,-.22);
 jib.pole(sea,0,2.87,0,.71,5.74);
 jib.beam(gold,jib.at(-1.43,5.37,0),jib.at(5.46,7.89,0),.38);
 jib.beam(gold,jib.at(0,3.02,0),jib.at(3.68,7.24,0),.22);
 const tray=jib.child(5.28,3.51,0,-.25);
 jib.pole(navy,5.28,6.24,0,.085,3.15);
 for(const s of [-1,1])for(const t of [-1,1])tray.beam(gold,tray.at(s*1.56,.12,t*.78),tray.at(0,1.22,0),.086);
 for(const [x,z,h] of [[0,0,3.51],[2,2,1.1],[5,-2,1.1]]){
  const bin=jib.child(5.28+x,h,z,-.25);
  if(z)for(const t of [-1,1])bin.box(steel,t*1.32,-.57,0,.16,1.1,1.34);
  bin.box(sea,0,0,0,3.21,.46,1.61);
  bin.box(white,0,.21,0,3.24,.091,1.64);
  for(const t of [-1,1]){
   bin.shape(6,0xc3ebee,0,.51,.38*t,2.55,.68,.59);
   bin.shape(6,blue,0,.724,.38*t,2.18,.336,.48);
   bin.shape(6,rubber,-.85,.556,.38*t,.152,.145,.582);
   for(const d of [-1,1])skin.tri(gold,bin.at(.91,.52,.38*t),bin.at(1.56,.52+d*.56,.38*t),bin.at(1.4,.52,.38*t));
  }
 }
 crew(jib.child(7.96,0,3.43,2.68),red);
 crew(jib.child(10.03,0,-3.36,-.31),gold);
 carrier(pier.child(-21.7,0,51,-.92),art,false);
 carrier(pier.child(-21.72,0,19,-1.19),art,true);
 carrier(pier.child(-21.74,0,-39,2.01),art,false);
 const board=pier.child(-22,0,27,-.41);
 for(const t of [-1,1])board.pole(sea,t*1.98,2.42,0,.13,4.84);
 board.box(navy,0,3.85,0,4.87,2.28,.18);
 art.put(board,art.catchTag,0,3.85,.108,4.73,2.18);
 for(const j of [0,1,2,3,4])cooler(board,art,1.43*(j%3-1),.63*Math.floor(j/3),1.29);
}

// Existing service sheds have a six-metre arcade under their metal roofs.
// Match the wall and door datums in settlement.ts without replacing the lots.
function sheds(k:Kit,art:QuaySigns){
 for(const [at,colour,sign] of [[2961,sea,art.ice],[3064,gold,art.repair],[3516,0x118569,art.canvas]] as const){
  const yard=onRoad(k,at,31,0,half);
  const wall=yard.child(11.54,0,-4,-half);
  wall.box(navy,0,3.24,.054,11.92,5.84,.096);
  art.put(wall,sign,0,3.24,.123,11.58,5.46);
  if(at!==2961){
   const blade=yard.child(10.46,7.61,5.74,-.91);
   for(const t of [-1,1]){
    blade.box(navy,t*2.32,-2,0,.21,3.82,.22);
    yard.beam(navy,yard.at(10.46,5.65,5.74),blade.at(t*2.32,-1.96,0),.18);
   }
   blade.box(navy,0,0,0,7.55,3.66,.32);
   art.put(blade,sign,0,0,.186,7.33,3.44);
  }
  yard.box(colour,0,5.76,7.12,25,1.02,.46);
  yard.box(shell,0,6.31,7.18,25.1,.19,.58);
  yard.box(navy,0,5.14,7.13,25,.21,.54);
  for(const x of [-8,0,8]){
   yard.box(0x192d38,x,2.58,2.2,6.81,4.94,.15);
   for(let i=0;i<(x===-8?10:3);i++)yard.box(steel,x,4.91-i*.287,2.32,6.78,.268,.145);
   yard.shape(5,0xfff9d5,x,4.91,6.03,3.6,.104,.17);
   yard.box(colour,x+3.63,2.56,6,.4,5.13,.4);
   for(let j=0;j<3;j++)yard.box(navy,x+3.63,.44+j*.425,6,.435,.17,.434);
  }
  if(at===2961){
   for(const x of [1.51,6.64]){
    yard.pole(steel,x,9,-4,4.43,6.37);
    yard.pole(white,x,12.23,-4,4.49,.25);
    for(const y of [7.43,10.52,11.23])yard.pole(sea,x,y,-4,4.52,.2);
    yard.pole(white,x,12.94,-4,.6,1.32);
    yard.box(white,x,13.59,-1.56,.62,.59,5.51);
    yard.pole(white,x,10.41,1.01,.6,6.48);
   }
   for(let j=0;j<6;j++)yard.box(j%2?0x8fdfea:0xc9f3fc,-2.83+j*.79,.74,7.47,.755,1.29,1.15);
  }else if(at===3064){
   const motor=yard.child(.12,.08,8.68,-1.17);
   motor.box(navy,0,.37,0,3.86,.69,2.42);
   motor.box(sea,0,1.5,0,3.37,1.82,1.89);
   for(let i=-2;i<=2;i++)motor.box(steel,.61*i,2.51,0,.487,.38,1.72);
   motor.shape(1,navy,1.77,1.78,0,1.92,.48,1.92,0,0,half);
   for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3;
    motor.shape(6,gold,2.14,1.78+.71*Math.cos(a),.71*Math.sin(a),.34,1.61,.83,0,a);
   }
   crew(yard.child(-2.32,.1,8.33,-1.9),blue);
  }else{
   for(let j=0;j<18;j++)yard.box(j%2?0x087968:shell,j*.68-5.8,4.52,8.52,.685,.16,3.62,0,.31);
   for(let j=0;j<5;j++)yard.shape(1,[red,shell,sea,gold,blue][j],j*.934-2.43,1.89,5.14,.92,3.54,.92,0,.22);
   // A waist-high return counter at the street edge of the lower fish stand.
   const stall=onRoad(k,3515,23,0,half);
   stall.box(sea,0,.39,3.76,7.99,1.1,.84);
   stall.box(white,0,.991,3.76,8.16,.128,.95);
   for(const x of [-2.59,-1.16,2.66])cooler(stall,art,x,1.062,3.76);
  }
 }
}

function neighbours(k:Kit,labels:Label[],art:QuaySigns){
 const entry=onRoad(k,2790,20).p,exit=onRoad(k,3660,20).p;
 let soup=false;
 for(const a of labels){
  if(a.w<5||a.h>1.5)continue;
  const after=Math.hypot(a.x-exit.x,a.z-exit.z)<95;
  if(!after&&Math.hypot(a.x-entry.x,a.z-entry.z)>148)continue;
  const p=new Kit(k.write,new Vector3(a.x,a.y,a.z),a.angle);
  const t=p.child(-1,-3.865,-1.42);
  if(a.text==='魚丸'||(after&&a.text==='魚行'&&!soup)){
   if(after){
    soup=true;
    const sign=p.child(a.w*.42,-1.39,1.29,-half);
    sign.box(red,0,0,0,2.68,1.36,.17);
    art.put(sign,art.soup,0,0,.098,2.65,1.33);
   }
   t.box(red,0,.704,0,2.72,1.23,1.35);
   t.box(steel,0,1.354,0,2.84,.112,1.39);
   art.put(t,art.soup,0,.757,.691,2.19,1.086);
   for(const x of [-.76,.02,.8]){
    t.pole(steel,x,1.678,0,.692,.59);
    t.pole(shell,x,1.998,0,.739,.072);
    t.box(navy,x,2.08,0,.23,.105,.09);
   }
   t.pole(steel,2.53,.49,-.27,.21,.99);
   t.pole(shell,2.53,1.01,-.27,1.39,.083);
   for(const x of [1.79,3.27]){
    t.box(red,x,.44,.27,.54,.13,.54);
    for(const d of [-1,1])t.box(red,x+.19*d,.214,.27,.11,.424,.47);
    t.pole(white,x*.45+1.39,1.12,-.15,.33,.18);
   }
  }else if(a.text==='魚具'||a.text==='五金'){
   for(let i=0;i<5;i++){
    const x=i*.47-1;
    t.box(sea,x,1.89,.49,.066,1.22,.071);
    t.shape(6,[gold,red,shell][i%3],x,2.16,.49,.39,.69,.39);
   }
   for(let i=0;i<3;i++)t.shape(1,[navy,sea,red][i],1.99+i*.71,1.24,0,.68,2.28,.68,0,.21);
  }else if(a.text==='魚行'||a.text==='南北貨'){
   for(let j=0;j<3;j++)cooler(t,art,(j%2)*1.41-.68,1.18+Math.floor(j/2)*.63,0);
  }
  // Narrow tile piers and the projecting stainless-steel drying rail.
  for(const side of [-1,1]){
   const x=side*(a.w*.5-.33);
   p.box(0x216777,x,-2.16,-.48,.48,3.42,.58);
   for(const y of [-3.41,-3.16,-.83])p.box(shell,x,y,-.48,.497,.11,.597);
  }
  if(a.text==='修配'||a.text==='五金'){
   p.box(steel,0,2.62,-.27,4.54,.071,.084);
   for(const s of [-1,1])p.box(steel,s*2.2,1.51,-.34,.071,2.27,.074);
   for(const s of [-1,1])p.box(steel,s*2.2,2.62,-1.36,.087,.12,2.27);
   for(let j=0;j<4;j++)p.box([shell,sea,red,white][j],j-1.54,2.24,-.23,.81,.87,.064,0,.056);
  }
 }
}

export function landing(k:Kit,skin:Skin,art:QuaySigns,labels:Label[]){
 dock(k,skin,art);
 sheds(k,art);
 neighbours(k,labels,art);
}
