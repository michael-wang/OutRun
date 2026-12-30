import {Kit} from './kit';
import {drop} from './practice-road';

const teal=0x126458,white=0xfff8dc,clay=0xc87647,iron=0x446d66;
// In the last straight's frame +X is the right-hand sidewalk, +Z goes
// back towards the bend. The diamond opens away from the passenger door.
export function ballpark(park:Kit,at:(t:number,x:number,y?:number,angle?:number)=>Kit){
 park.box(0x54854d,82,-.54,43,139,1.09,166);
 park.box(0xdecfae,11,-.36,11,8,1.018,76);
 park.box(0xc5bda6,19,-.37,0,11,1.026,16);
 // Tile joints, the chalk muster line and two narrow brick margins.
 for(let j=-24;j<=25;j++){
  park.box(0xbda987,11,.151,j*1.02,7.94,.005,.021);
  park.box(0x9b5636,8.45,.153,j*1.02,.37,.009,1.004);
  if(Math.abs(j)>6)park.box(0xb47046,14.27,.153,j*1.02,.46,.009,1.004);
 }
 for(const x of [9.42,10.64,11.79,12.93])park.box(0xb9a88a,x,.152,0,.017,.005,49);
 park.box(white,9.74,.157,0,.053,.007,42);
 for(const s of [-1,1])park.box(0xe1b968,20,.148,3.35*s,9,.013,.26);
 for(let j=0;j<7;j++)park.box(0x639354,89.5,.02,j*20-18,117,.018,10);
 const plate=park.child(35,.054,12);
 plate.box(clay,12,0,12,30,.12,30);
 plate.box(0x719947,12,.067,12,18,.04,18);
 plate.pole(clay,12,.119,12,5,.12);
 for(const i of [0,1])for(const j of [0,1])if(i||j)plate.box(white,24*i,.117,24*j,.76,.111,.76);
 // Home plate is flush with the clay. The corner at the origin points
 // back to the catcher, the flat edge faces the mound.
 plate.box(white,.19,.069,.19,.38,.02,.38);
 plate.box(white,.285,.07,.285,.27,.02,.5374,.7854);
 for(const i of [0,24]){
  plate.box(white,i,.065,12,.112,.014,24);
  plate.box(white,12,.065,i,24,.014,.112);
 }
 plate.box(white,55,.066,0,68,.014,.112);
 plate.box(white,0,.066,60,.112,.014,77);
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
 const board=park.child(119,0,59,1.99);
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
 entrance(park.child(16,.144,0,Math.PI/2));
 // The wall and two sheltered benches face the practice infield.
 for(const side of [-1,1]){
  const dugout=side===1?park.child(23.66,0,29,-Math.PI/2):park.child(46,0,-1.72);
  benches(dugout);
 }
 benchGear(park.child(22,.15,-2.1,-Math.PI/2));
 // An open rack just inside the gate receives the kit bags in seat order.
 park.box(0x9a592f,21.55,.52,.24,1.96,.13,1.03);
 for(const side of [-1,1]){
  park.box(iron,21.55,.59,.24+side*.514,2.01,.16,.058);
  park.box(iron,21.55+side*.85,.36,.24,.089,.44,.84);
 }
 // Club pennants and advertising on the outfield wall, facing home.
 for(let j=0;j<8;j++){
  const a=park.child(143.66,.31,6.25+j*13,Math.PI/2);
  const color=[0x1a6864,0xa0472e,0x20609a,0x144b42][j%4];
  a.box(color,0,.86,0,12.83,1.7,.068);
  a.sign(['海風少棒','全力以赴','港口漁會','少年棒球'][j%4],color,0,.86,.05,9.58,1.6);
 }
 for(let j=0;j<13;j++){
  const a=park.child(22.92,0,12+j*3.24);
  a.pole(iron,0,2.64,0,.063,5.28);
  a.box([0xf0a733,0x05786a,0xdd5131][j%3],-.05,4.38,.36,.036,1.46,.67);
  a.box(white,-.05,3.92,.36,.05,.12,.67);
 }
 for(const side of [-1,1]){
  const a=park.child(13,0,28*side);
  for(let j=0;j<4;j++){
   const row=a.child(0,0,j*3.7*side);
   row.box(0xad5835,0,.42,0,1.88,.58,3.69);
   row.box(white,0,.74,0,2.01,.142,3.74);
   for(let k=0;k<4;k++){
    row.orb(k%2?0x6c9a42:0x346a43,0,1.08,-1.2+k*.78,1.53,1.37,1.4);
    row.orb(k%2?0xea4652:0xff9636,-.395,1.535,-1.2+k*.78,.39,.41,.4);
   }
  }
 }
 for(let i=0;i<22;i++){
  const z=13+i*4.25;
  const shrub=park.child(20,.06,z);
  shrub.orb(i%2?0x548542:0x255948,0,1,0,4.7,2.45,4.65);
 }
 for(let i=0;i<35;i++){
  const tree=park.child(24+i*3.95,0,-8-(i%4)*1.28);
  tree.pole(0x714130,0,2.59,0,.57,5.71);
  tree.orb(0x416845,0,4.36+i%4,0,7.81,6.95,6.5);
  tree.orb(0x719344,2,6.51+i%4,.5,5.78,5.34,5.5);
  tree.orb(i%2?0x588447:0x8a9e40,-1.72,5.72+i%4,1.63,4.68,4.485,4.13);
  tree.beam(0x684332,tree.at(0,1,0),tree.at(-1.72,4.56,1.63),.234);
 }
 // Chalk boxes around home and a pair of on-deck circles.
 const batter=plate.child(.19,0,.19,-.7854);
 for(const side of [-1,1]){
  for(const x of [.38,1.44])batter.box(white,x*side,.065,0,.057,.015,1.98);
  for(const z of [-1,1])batter.box(white,.91*side,.065,z,1.118,.015,.057);
  plate.pole(white,side>0?-5.2:6.2,.083,side>0?6.2:-5.2,3.18,.071);
  plate.pole(clay,side>0?-5.2:6.2,.089,side>0?6.2:-5.2,2.94,.072);
 }
 for(let j=0;j<56;j++){
  const x=(j*5.73%28)-2,z=(j*11.243%28)-2;
  if(x<3||x>21||z<3||z>21)plate.box(j%2?0xb5643d:0xda8b56,x,.064,z,.22+j%4*.07,.007,.044,j);
 }
 for(const t of [drop-22,drop+22]){
  const a=at(t,8.85,.15);
  a.pole(iron,0,2.16,0,.15,4.38);a.box(0xb6612e,0,4,0,2.96,1.37,.17);
  a.sign('下車站',0xbd622b,0,4,.11,2.96,1.37);
  a.sign('下車站',0xbd622b,0,4,-.11,2.96,1.37,Math.PI);
 }
}

function entrance(gate:Kit){
 const trim=0xffc552,deep=0x10423c;
 for(const s of [-1,1]){
  const x=4.66*s;
  gate.box(deep,x,2.14,0,.49,4.36,.54);
  gate.box(trim,x,1.14,0,.56,.18,.63);
  gate.box(0xb95236,x,.43,0,.88,.89,.86);
  gate.box(white,x,.91,0,.99,.129,.96);
  gate.box(teal,x*.91,3.56,0,.26,1.36,.37,0,0,-s*.82);
  const yard=gate.child(7.54*s,0,-1.85);
  yard.box(0xa9543b,0,.23,0,4.71,.48,1.74);
  yard.box(0xe7ca97,0,.508,0,4.82,.121,1.83);
  for(let j=-3;j<4;j++){
   yard.orb(j%2?0x448143:0x759638,j*.61,.77,.22,1.06,.81,.97);
   yard.orb(j%2?0xe98132:0xffcb43,j*.61,1.117,.38,.31,.29,.35);
  }
  for(const n of [-1,1]){
   gate.orb(white,s*3.94,4.47,n*.34,.83,.83,.17);
   for(const k of [-1,1])for(let i=-2;i<=2;i++)
    gate.box(0xc85135,s*3.94+k*(.136+i*i*.024),4.47+i*.129,n*.429,.094,.045,.028,0,0,i*k*.29);
  }
 }
 gate.box(deep,0,4.48,0,10.54,1.53,.66);
 gate.box(trim,0,3.73,0,10.67,.102,.79);
 gate.box(0xa34b30,0,5.38,0,10.97,.297,1.13);
 gate.box(0xd47237,0,5.546,0,11.12,.095,1.21);
 for(const s of [-1,1])gate.sign('海風少棒球場',teal,0,4.47,.36*s,6.23,1.29,s===1?0:Math.PI);
 // Taut pennant line, clear of the running lane.
 for(let i=-7;i<=7;i++){
  const a=gate.child(i*.55,3.6-.219*Math.cos(i*.196),0);
  a.box(white,0,0,0,.58,.028,.027,0,0,.079*Math.sin(i*.196));
  a.shape(3,[trim,0xff6938,white,teal][(i+8)%4],0,-.217,0,.415,.451,.055,0,Math.PI);
 }
}
function benches(a:Kit){
 a.box(0x174a42,0,1.34,.55,15,2.8,.28);
 a.box(0x306b60,0,2.83,1.91,15.61,.24,3.85,0,.065);
 a.box(0xe68b34,0,2.58,3.8,15.64,.32,.166);
 a.box(white,0,2.42,3.809,15.69,.058,.179);
 a.sign('海風少棒',teal,0,1.88,.71,3.98,.97);
 for(const i of [-7,-3.5,0,3.5,7])a.pole(iron,i,1.28,3.31,.118,2.64);
 for(const s of [-1,1]){
  for(let i=0;i<3;i++)a.box(0xcf884a,s*3.71,.56,.967+i*.179,6.49,.134,.156);
  for(const x of [1.55,5.78])a.box(iron,x*s,.296,1.16,.158,.62,.546);
 }
 benchGear(a.child(4.36,.015,2.34));
}
function benchGear(a:Kit){
 for(let j=0;j<4;j++){
  const x=j*.35;
  a.pole(j%2?teal:0x22728c,x,.246,0,.212,.49);
  a.pole(white,x,.329,0,.215,.111);
  a.pole(orangeCap,x,.497,0,.196,.067);
 }
 a.box(0x94452c,-1.33,.366,0,1.18,.112,.58);
 for(let j=0;j<5;j++){
  const bat=a.child(-1.76+j*.226,0,0);
  bat.pole(j%2?0x91542c:0xf3b357,0,.628,0,.098,.75);
  bat.pole(ink,0,.195,0,.056,.35);
 }
 a.box(0x246094,2.29,.256,0,.91,.513,.615);
 a.box(white,2.29,.522,0,.96,.105,.641);
}
const orangeCap=0xf57326,ink=0x243846;
