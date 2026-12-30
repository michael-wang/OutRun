import {Kit} from './kit';
import {drop} from './practice-road';

const teal=0x126458,white=0xfff8dc,clay=0xc87647,iron=0x446d66;
// In the last straight's frame +X is the right-hand sidewalk, +Z goes
// back towards the bend. The diamond opens away from the passenger door.
export function ballpark(park:Kit,at:(t:number,x:number,y?:number,angle?:number)=>Kit){
 park.box(0x54854d,82,-.54,43,139,1.09,166);
 park.box(0xd7c69e,11,-.36,11,8,.986,76);
 park.box(0xc2b799,19,-.37,0,11,.99,16);
 for(let j=0;j<7;j++)park.box(0x639354,89.5,.02,j*20-18,117,.018,10);
 const plate=park.child(35,.054,12);
 plate.box(clay,12,0,12,30,.12,30);
 plate.box(0x719947,12,.067,12,18,.04,18);
 plate.pole(clay,12,.119,12,5,.12);
 for(const i of [0,1])for(const j of [0,1])plate.box(white,24*i,.117,24*j,.76,.111,.76);
 for(const i of [0,24]){
  plate.box(white,i,.092,12,.158,.035,24);
  plate.box(white,12,.092,i,24,.035,.158);
 }
 plate.box(white,55,.09,0,68,.042,.16);
 plate.box(white,0,.09,60,.16,.042,77);
 plate.box(white,12,.198,12,.94,.068,.28,.79);
 for(const [x,z] of [[0,94],[91,0]]){
  plate.pole(0xffbd38,x,7.68,z,.25,15.6);
  plate.box(0xffbd38,x+.36,12,z,.72,6,.087);
 }
 // Backstop and outfield fences have real gaps. Leave the passage by
 // the bus stop open and keep the fine mesh confined to the backstop.
 function fence(a:Kit,length:number,h:number,back=false){
  const spans=Math.round(length/8),span=length/spans;
  for(let j=0;j<=spans;j++)a.pole(iron,j*span,h/2,0,.22,h);
  a.box(teal,length/2,1.01,0,length,2.03,.22);
  for(let y=2;y<=h;y+=2)a.box(iron,length/2,y,0,length,.083,.088);
  if(back){
   for(let i=1;i<length;i++)a.box(iron,i,(h+2)/2,0,.035,h-2,.035);
   for(let y=3;y<=h;y+=2)a.box(iron,length/2,y,0,length,.04,.04);
  }
 }
 fence(park.child(24,0,7,Math.PI/2),50,16,true);
 fence(park.child(24,0,57,Math.PI/2),60,8);
 fence(park.child(24,0,117),120,8);
 fence(park.child(144,0,-2,Math.PI/2),119,8);
 fence(park.child(26,0,-2),118,10,true);
 const board=park.child(127,0,83,-2.39);
 for(const x of [-7,7])board.pole(iron,x,5,0,.56,10);
 board.box(0x164238,0,13,0,22,8,.56);
 board.sign('海風棒球場',teal,0,15.2,.3,21,3);
 board.sign('1 2 3 4 5 6   R H E',0x183e38,0,11.52,.3,20,2.73);
 for(const [x,z] of [[20,84],[37,-13],[135,116],[143,8]]){
  const mast=park.child(x,0,z,-1.75);
  mast.pole(iron,0,13.5,0,.59,27);
  mast.box(teal,0,26.65,0,6.11,3.44,.4);
  for(const s of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<6;i++)
   mast.orb(0xffe9b9,(i-2.5)*.95,25.67+j*.98,s*.28,.81,.8,.51);
 }
 for(const z of [63,93]){
  const stand=park.child(17,0,z);
  for(let i=0;i<5;i++)stand.box(i%2?teal:0x348393,4-i*1.16,.4+i*.34,0,1.25,.86+i*.74,22);
  for(const side of [-1,1])stand.pole(iron,0,3,side*10,.23,6.33);
  stand.box(0xe29744,1.4,6.33,0,9,.369,24,0,0,.087);
 }
 const gate=at(drop+10,12,0,.69);
 for(const x of [-4,4])gate.box(teal,x,3.43,0,.46,6.77,.57);
 gate.box(0x1b5043,0,6.63,0,9,2.22,.58);
 gate.sign('海風少棒球場',teal,0,6.63,.31,8.84,2.12);
 for(const t of [drop-13,drop+13]){
  const a=at(t,7,.15);
  a.pole(iron,0,2.16,0,.15,4.38);a.box(0xb6612e,0,4,0,2.96,1.37,.17);
  a.sign('下車站',0xbd622b,0,4,.11,2.96,1.37);
  a.sign('下車站',0xbd622b,0,4,-.11,2.96,1.37,Math.PI);
 }
}
