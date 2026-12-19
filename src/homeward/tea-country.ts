import {Vector3} from 'three';
import {Kit,onRoad,vehicle,type Label} from './kit';
import {sample} from './route';
import type {RidgeArt} from './ridge-signs';

const timber=0x683829,iron=0x25383a,tile=0xad4228,cream=0xffedc4,red=0xb02d20;
const straw=0xd39949,gilt=0xffbd44,teal=0x1c6764,half=Math.PI/2;

function lantern(a:Kit,x:number,y:number,z:number,size:number){
 const p=a.child(x,y,z);
 p.pole(iron,0,0,0,.59*size,1.65*size);
 p.shape(6,red,0,0,0,1.52*size,1.9*size,1.52*size);
 p.shape(5,0xff5214,0,0,0,.95*size,.98*size,1.39*size);
 p.shape(5,0xffae35,0,0,.71*size,.29*size,.94*size,.05*size);
 for(const t of [-1,1])p.pole(gilt,0,t*.685*size,0,.89*size,.1*size);
 p.box(red,0,-size,0,.17*size,.55*size,.17*size);
}
function hamper(a:Kit,x:number,y:number,z:number,full=true){
 const p=a.child(x,y,z);
 p.pole(straw,0,.69,0,1.59,1.38);
 for(const h of [.1,.63,1.33])p.pole(0x905121,0,h,0,1.68,.097);
 for(const t of [-1,1])p.box(timber,.46*t,.76,.64,.086,1.49,.102);
 if(full)p.shape(6,0x789d39,0,1.4,0,1.6,.58,1.6);
}
function worker(a:Kit,x:number,y:number,z:number,coat:number,hat=false){
 const p=a.child(x,y,z);
 p.box(coat,0,1.15,0,.63,.94,.47);
 p.shape(6,0xd99c74,0,1.83,.03,.49,.58,.52);
 if(hat)p.cone(0xf3bf65,0,2.26,0,1.39,.59);
 else p.shape(6,iron,0,2,-.03,.55,.36,.56);
 for(const t of [-1,1]){
  p.box(iron,t*.167,.42,0,.24,.84,.28);
  p.beam(coat,p.at(t*.32,1.49,0),p.at(t*.29,1.05,.48),.225);
 }
}
// Red tile roof on a timber frame. The ridge and the two outer rows
// turn up separately, so the swallowtail still reads against the sky.
function eaves(p:Kit,y:number,w:number,d:number){
 const slope=.32,peak=y+d*.16;
 for(const t of [-1,1]){
  p.box(tile,0,y+d*.08,t*d*.25,w,.49,d*.54,0,t*slope);
  p.box(cream,0,y-.21,t*d*.5,w,.24,.32);
  p.box(timber,0,y-.49,t*(d*.5-.5),w-.34,.4,.56);
  p.box(cream,0,peak,0,w,.44,.92);
  p.box(tile,0,peak+.33,0,w,.36,.63);
  for(const side of [-1,1]){
   const edge=w*.5*side;
   p.beam(cream,p.at(edge,y,t*d*.5),p.at(edge,peak,0),.39);
   p.beam(tile,p.at(edge-side*.25,y,t*d*.5),p.at(edge+side*1.82,y+1.01,t*d*.54),.41);
  }
 }
 for(const side of [-1,1]){
  const joint=p.at((w*.5+2.24)*side,peak+1.09,0);
  p.beam(tile,p.at((w*.5-.22)*side,peak+.25,0),joint,.63);
  p.beam(tile,joint,p.at((w*.5+3.78)*side,peak+2.53,0),.43);
 }
}
function teaRail(k:Kit,lo:number,hi:number,count:number){
 let prev:Vector3|undefined;
 for(let j=0;j<count;j++){
  // Follow the footpath through the baked contour rows, not the road bank.
  const s=lo+.44*(hi-lo)+j*1.54;
  const edge=21+7.76*j+2.8*Math.sin(.032*s+.2*j);
  const bed=onRoad(k,s,-edge-3.92);
  bed.p.y=sample(s).y+(j+.4)*2.94+.62*Math.sin(j*1.8)+1.2*Math.sin(.044*s+.3*j)+.49;
  const next=bed.at(0,3.17,0);
  bed.pole(iron,0,1.34,0,.29,3.77);
  if(prev)k.beam(0xc4d3cc,prev,next,.39);
  prev=next;
  if(j===1||j===count-2){
   bed.box(iron,0,3.6,0,4.9,.48,2.64,0,0,-.34);
   for(const x of [-1.31,0,1.31]){
    bed.box(0xf16714,x,4.42-x*.34,0,1.28,1.24,2.42,0,0,-.34);
    bed.shape(6,0xa8c936,x,5.06-x*.34,.03,1.27,.71,2.27);
   }
  }
  if(j<4){
   bed.box(timber,0,1,1.53,1.39,2,1.23);
   worker(bed,0,2,1.53,j%2?0xbd3068:0x245eaf,true);
  }
 }
}
export function teaHills(k:Kit,art:RidgeArt,compact:boolean){
 teaRail(k,11508,11717,7);teaRail(k,12088,12293,9);
 const a=onRoad(k,11799,-38,0,-1.04);a.p.y=sample(11799).y+2.81;
 a.box(0x866147,0,-.35,0,30,.72,21);
 for(const x of [-13,-6.5,0,6.5,13]){
  for(const z of [-8,0,8])a.box(0x786b57,x,-7.56,z,.88,14.62,.88);
  for(const z of [-6.4,6.4]){
   a.pole(red,x,3.85,z,.63,7.72);
   a.pole(cream,x,.59,z,.93,1.21);
   a.box(timber,x,7.26,z,2.58,.58,1.24);
  }
 }
 a.box(timber,0,3.42,-4.13,25,6.84,4.62);
 for(let j=-5;j<=5;j++)a.box(0xebbb73,j*2.15,3.88,-1.79,1.88,3.85,.19);
 eaves(a,7.91,31,17.22);
 a.box(timber,0,11.07,0,17,3,7);
 for(let j=-6;j<=6;j++)a.box(cream,j*1.21,11.46,3.56,.94,1.44,.16);
 eaves(a,12.68,21.45,10.1);
 a.box(cream,0,6.93,8.83,17,4.23,.45);
 art.put(a,art.garden,0,6.93,9.08,16.75,4.07);
 for(const x of [-11.3,-8.9,8.9,11.3])lantern(a,x,6.1,8,1.17);
 for(const side of [-1,1]){
  const deck=a.child(0,0,0,side*half);
  deck.box(timber,0,1.66,14.28,20.72,.22,.23);
  for(let i=-5;i<=5;i++)deck.box(red,i*2,1,14.28,.23,2,.25);
  a.box(timber,side*9.01,1.55,10.19,11.76,.2,.22);
  for(let i=2;i<=9;i++)a.box(red,side*i*1.63,.9,10.19,.21,1.8,.21);
  for(let i=1;i<4;i++){
   a.pole(timber,side*i*3.49,.63,4.69,.39,1.26);
   a.pole(cream,side*i*3.49,1.29,4.69,2.44,.13);
   if(!compact)worker(a,side*i*3.49,0,3.4,i%2?teal:red);
  }
 }
 for(let i=0;i<12;i++)a.box(0xb8ab92,0,-.22-i*.37,10.73+i*.48,6.46,.49,.56);
 const pot=a.child(-11.4,0,9.63);
 pot.box(red,0,1.32,0,4.57,2.58,1.47);
 art.put(pot,art.cup,0,1.45,.76,4.33,1.88);
 for(let j=-1;j<=1;j++)pot.pole(cream,j*1.34,2.99,0,.72,.83);
}

function teaPickup(a:Kit,art:RidgeArt){
 a.box(iron,0,.69,0,2.34,.41,6.19);
 a.box(0x164e9b,0,1.78,2.08,2.54,2.23,2.18);
 a.box(0x18384d,0,2.18,2.08,2.6,1,2.23);
 a.box(0x2867ab,0,2.88,2.08,2.75,.21,2.27);
 a.box(iron,0,1.05,3.19,2.69,.37,.26);
 a.box(0x144b8e,0,1.06,-1,2.64,.32,4.25);
 for(const t of [-1,1]){
  a.box(0x1959a5,t*1.26,1.5,-1,.18,.86,4.26);
  a.box(gilt,t*.89,1.27,3.21,.65,.29,.21);
  a.box(0x326fba,t*1.262,2.21,3.15,.11,1.17,.12);
  for(const z of [2.15,-2.01]){
   a.shape(1,iron,t*1.11,.574,z,1.15,.43,1.15,0,0,half);
   a.shape(1,0xb4b6af,t*1.11,.574,z,.61,.48,.61,0,0,half);
  }
 }
 art.put(a.child(-1.36,1.5,-1,half),art.tea,0,0,0,3.28,.79);
 for(const z of [-2.02,-.24]){
  hamper(a,0,1.22,z);
  a.box(teal,0,2.89,z,2,.11,.21);
  for(const t of [-1,1])a.beam(teal,a.at(.96*t,2.91,z),a.at(1.2*t,1.7,z),.12,.21);
 }
}

export function teaWorks(k:Kit,art:RidgeArt,compact:boolean){
 const a=onRoad(k,12816,-39,0,-1.19);a.p.y=sample(12816).y+1.03;
 a.box(0x8b8474,0,-4,0,44,8,28.35);
 a.box(0x9d5740,0,5.62,-5,40,11.26,14);
 a.box(cream,0,9.04,-5,40.38,4.16,14.35);
 for(let i=-8;i<=8;i++){
  a.box(timber,i*2.29,9,2.19,2.07,2.41,.17);
  a.shape(5,i%3?0xffb855:0xffe7a0,i*2.29,9,2.29,1.76,2.05,.09);
 }
 for(const x of [-20,20]){
  for(let j=-2;j<=2;j++){
   a.box(timber,x,9,-5+2.46*j,.52,2.66,2.19);
   a.shape(5,0xffbb5a,x,9,-5+2.46*j,.55,2.23,1.81);
  }
 }
 eaves(a.child(0,0,-5),11.48,42.62,17.93);
 const stack=a.child(14,0,-9.7);
 stack.pole(0x914132,0,11,0,3,22);
 for(let j=0;j<6;j++)stack.pole(iron,0,12.8+j*1.79,0,3.17,.28);
 stack.pole(cream,0,22,0,3.61,.67);
 stack.cone(iron,0,23.27,0,4.98,1.45);
 a.box(iron,0,3.24,2.07,38.4,6.25,.26);
 a.box(teal,0,6.56,6.4,41.54,.31,9.72,0,.151);
 for(let j=-3;j<=3;j++){
  const x=j*6.56;
  a.box(timber,x,3,10.73,.53,6,.54);
  a.box(cream,x,.49,10.73,.68,1,.69);
  a.shape(5,0xffe7a1,x,5.69,8,3.61,.14,.39);
  if(j%3!==0)lantern(a,x,4.5,11.25,.843);
 }
 a.box(timber,0,9.18,8.28,25.87,6.64,.74);
 art.put(a,art.tea,0,9.18,8.69,25.54,6.24);
 for(const x of [-11,11])a.box(iron,x,6.44,8,.26,1.38,.26);
 const wall=a.child(-20.38,4.9,-5,half);
 wall.box(cream,0,0,0,11.48,3,.48);
 art.put(wall,art.tea,0,0,.27,11.32,2.86);
 // Open roasting bay with two horizontal drums, hot fireboxes and
 // racks of circular bamboo sieves stacked beside the receiving dock.
 for(const x of [-15.96,-10.21]){
  a.box(0x793827,x,1.04,5.98,4.85,2.1,5.51);
  a.shape(1,0xa9a9a0,x,3.15,6.12,3.86,5.58,3.86,0,half);
  a.shape(1,iron,x,3.15,8.96,2.84,.25,2.84,0,half);
  a.shape(5,0xf86b17,x,1.05,8.76,2.12,.86,.23);
  a.box(iron,x,1.05,8.94,.27,.98,.22);
 }
 art.put(a,art.kiln,-13,6.14,11.29,6.97,2.96);
 for(let j=0;j<4;j++){
  for(let i=0;i<(compact?4:6);i++){
   a.pole(i%2?straw:0xf1bc62,-4.65+j*3.04,.45+i*.59,5.08,2.72,.37);
  }
  for(const t of [-1,1])a.box(timber,-4.65+j*3.04+t*1.21,1.94,5.99,.23,3.86,.24);
 }
 for(let i=-2;i<=2;i++)hamper(a,i*2.12,0,9.51);
 worker(a,-3.2,0,8.17,teal,true);worker(a,2.73,0,8.17,red);
 teaPickup(a.child(10.25,0,10.25,-1.02),art);
 for(let j=0;j<3;j++)vehicle(a.child(15+j*1.38,0,8,.8),'scooter',j?teal:red,false);

 // Preserve the concrete lintel, name and the open sea side of the gallery.
 const g=onRoad(k,12960);
 for(const t of [-1,1]){
  g.box(0x54655b,t*14.1,4,3,1.36,11.32,4.36);
  for(let j=0;j<4;j++)g.box(0xb37a43,t*(13.55+j*.36),4.74,5.22,.207,9.35,.31);
  for(const y of [1.51,7.57])g.shape(5,0xffc669,t*14.1,y,5.46,1.52,.18,.16);
  for(let j=0;j<8;j++){
   const x=t*(6.83+j*.91);
   g.box(teal,x,9.9,4,.65,1.76,1.86);
   g.box(gilt,x,9.74,4.98,.22,1.18,.17);
  }
 }
 g.box(0x263d3b,0,10.87,3.5,30.87,.52,4.89);
 g.box(0xdca96f,0,11.21,3.5,30.97,.21,4.99);
}


// The arcade datum is the front of the existing horizontal shop sign.
// This keeps the lamps clear of both the printed name and the farm lane.
const shops=['雲嶺茶行','手工茶點','茶器','山泉豆花','春茶直售','製茶所','茶村食堂','古早味','茗香茶莊','雲海民宿','麵館','雜貨','高山烏龍','紅茶冰','山海客棧'];
function arcade(a:Kit,w:number,i:number,compact:boolean,art:RidgeArt){
 const side=i>=6&&i<=8?1:-1;
 const tone=i%3===0?red:i%3===1?teal:timber;
 a.box(timber,0,-.82,-.47,w+.42,.23,1.48);
 a.shape(5,0xffb555,0,-.94,-.24,w-.19,.076,.14);
 a.box(tone,0,.79,-.25,w+.51,.22,1.09,0,.19);
 for(const t of [-1,1]){
  a.box(timber,t*w*.454,-2.45,-.78,.26,3.16,.25);
  a.box(cream,t*w*.454,-3.51,-.78,.34,.77,.33);
  if(!compact){
   for(let j=0;j<4;j++)a.box(tone,t*(.5+j*.81),-1.34,-3.58,.78,.81,.074);
  }
 }
 for(let j=-2;j<=2;j++){
  if(compact&&j%2)continue;
  const x=j*w*.192;
  a.box(iron,x,-1.18,.11,.065,.59,.065);
  lantern(a,x,-1.55,.11,.544);
 }
 // Painted gable ends facing oncoming drivers. A setting sun over two
 // ridgelines high on the wall, a serving hatch at street level.
 if(![0,2,4,6,8,9,10,12,14].includes(i))return;
 const e=a.child(side*(w/2+.04),0,-9.5,-side*half);
 e.box(timber,0,.07,0,10.35,7.46,.21);
 e.box(i%2?0x61362d:teal,0,1.36,.13,9.94,4.49,.123);
 e.shape(1,i%2?cream:gilt,i%2?-2:1.44,1.98,.23,2.72,.08,2.72,0,half);
 for(let j=-2;j<=2;j++){
  const x=j*1.76;
  const size=1.61+.54*Math.cos(j*2+i);
  e.box(i%2?0x9d5740:0x547d56,x,.54,.35,size,size,.13,0,0,.785);
  e.box(0x234746,x,-.09,.48,1.78,1.78,.16,0,0,.785);
 }
 for(let j=0;j<3;j++)e.box(cream,(i%2?-1:1)*(-2.6+1.27*j),2.83-.36*j,.31,2.48,.089,.17);
 e.box(tone,0,-.49,.75,10.98,.22,1.96,0,.26);
 e.shape(5,0xffcd74,0,-2.13,.13,8.76,2.27,.15);
 for(let j=-4;j<=4;j++)e.box(timber,j*1.07,-2.34,.23,.15,2.7,.146);
 e.box(timber,0,-2.94,.42,9.35,.24,.94);
 for(const t of [-1,1])lantern(e,t*3.47,-1.58,1.29,.68);
 if(i===4||i===8||i===12){
  e.box(timber,0,1.32,.76,6.73,3.11,.34);
  art.put(e,i===12?art.kiln:art.cup,0,1.32,.96,6.5,2.9);
 }
}
function shelter(a:Kit,art:RidgeArt){
 a.box(0xa9a489,0,-3.12,0,17,6.32,9.25);
 a.box(teal,0,.47,-2.43,15.76,.97,.41);
 for(const x of [-7.21,0,7.21]){
  a.box(teal,x,2.16,-2.43,.36,4.32,.41);
  a.beam(teal,a.at(x,2.22,-2.43),a.at(x,4.34,2.42),.22);
 }
 a.box(0x406668,0,2.01,-2.48,14.26,3.94,.19);
 a.box(teal,0,4.35,.07,16.89,.35,6.96,0,-.085);
 a.box(cream,0,4.57,3.56,16.93,.28,.24);
 a.shape(5,0xffd797,0,4.21,2.69,15.33,.23,.26);
 a.box(straw,0,.73,-1.13,12.68,.17,.92);
 for(const x of [-5,0,5])a.box(iron,x,.37,-1.13,.29,.74,.88);
 // Route post and backlit timetable.
 a.pole(teal,-6.9,3.32,3.83,.29,6.64);
 const board=a.child(-6.9,5.61,3.86,.81);
 board.box(cream,0,0,0,5.51,2.72,.31);
 art.put(board,art.shelter,0,0,.19,5.35,2.47);
 a.shape(5,0xffedb7,-4,2.38,-2.26,3.97,2.55,.17);
 for(let i=0;i<5;i++)a.box(i===0?red:teal,-4,3.27-i*.44,-2.12,3.53,.167,.098);
 worker(a,-1.21,.03,1.61,0x299c9d);
 worker(a,2.29,.03,1.13,0xfa8f24);
 worker(a,4.41,.03,1.49,red);
 for(const x of [-1,4.46]){
  a.pole(iron,x,2.14,1.95,.083,1.49);
  a.cone(x<0?gilt:0xee4c1a,x,2.81,1.69,2.52,.61);
 }
}
function eggs(a:Kit,art:RidgeArt,compact:boolean){
 a.box(0x979585,0,-4,0,23.4,8,13.14);
 a.box(0x73342a,0,2.83,-2.36,20.32,5.71,7);
 a.shape(5,0xffac4b,0,3,.91,19.5,4.55,.81);
 for(let j=-7;j<=7;j++)a.box(timber,j*1.3,2.79,1.35,.17,5.31,.29);
 a.box(teal,0,5.84,-2.54,21.51,.45,7.99);
 for(let i=-8;i<=8;i++){
  const x=i*1.22,c=i%2?teal:cream;
  a.box(c,x,4.79,3.27,1.224,.18,6.13,0,.267);
  a.box(c,x,3.79,6.21,1.224,.47,.11);
  if(i%2===0)a.shape(5,0xffcb66,x,3.56,5.54,.31,.33,.34);
 }
 for(const x of [-9.75,0,9.75])a.box(iron,x,1.89,5.69,.21,3.78,.21);
 const sign=a.child(3.77,6.64,4.31,-.42);
 for(const t of [-1,1])sign.box(iron,t*3.84,-2.56,0,.19,1.34,.18);
 sign.box(cream,0,0,0,10.74,4.92,.37);
 art.put(sign,art.snack,0,0,.22,10.53,4.72);
 a.box(tile,4.84,.72,4.59,8.76,1.44,1.88);
 a.box(cream,4.84,1.47,4.59,8.98,.17,2.07);
 worker(a,5.91,.14,3.13,0x256d6e);
 for(let j=0;j<3;j++){
  const x=2+j*2.34;
  a.pole(iron,x,1.92,4.57,1.68,.73);
  a.pole(cream,x,2.32,4.57,1.76,.13);
  if(!compact)for(let i=0;i<7;i++)a.shape(6,0xb66127,x+.54*Math.sin(i),2.44,4.57+.46*Math.cos(i),.43,.36,.41);
 }
 for(let j=0;j<3;j++){
  lantern(a,2.04+j*3.15,3.02,5.91,.63);
  a.pole(timber,-2.11-j*2.87,.69,3.74,.43,1.38);
  a.pole(cream,-2.11-j*2.87,1.41,3.74,2.35,.134);
  a.pole(red,-2.11-j*2.87,.47,5.39,.89,.94);
 }
 worker(a,-2.3,.02,2.43,teal);
 vehicle(a.child(-9.93,.03,3.96,-.58),'scooter',0x357da6,false);
}
export function teaVillage(k:Kit,art:RidgeArt,compact:boolean,labels:Label[]){
 for(const l of labels){
  const i=shops.indexOf(l.text);
  if(i<0||l.h>1.7||l.w<7)continue;
  arcade(new Kit(k.write,new Vector3(l.x,l.y,l.z),l.angle),l.w+.41,i,compact,art);
 }
 const stop=onRoad(k,13468,-26.8,0,-half);
 stop.p.y=onRoad(k,13468,-19.43).p.y;
 shelter(stop,art);
 const stand=onRoad(k,14161,31,0,1.21);
 stand.p.y=onRoad(k,14161,19.43).p.y+.1;
 eggs(stand,art,compact);
}
