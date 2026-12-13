import {Vector3} from 'three';
import {Kit,onRoad} from '../../src/homeward/kit';
import {lamp,iron,pale,rays} from '../../src/homeward/places';
import {islandHomes} from '../../src/homeward/network';
import {point} from '../../src/homeward/route';
import {land,closest} from './land';
import {pot} from './street-art';

const gold=0xffc054,jade=0x176b6a,red=0xb12a2b,cream=0xffedc7;
function ground(k:Kit,s:number,d:number,a=0){
 const p=onRoad(k,s,d,0,a);p.p.y=land(p.p.x,-p.p.z);return p;
}
function lampion(p:Kit,x:number,y:number,z:number,r=1){
 p.pole(0x9a3441,x,y+.66*r,z,.21*r,r*.82);
 p.orb(red,x,y,z,.85*r,1.12*r,.85*r);
 p.shape(5,0xff642d,x,y,z,.77*r,.91*r,.75*r);
 for(const i of [-1,1])p.pole(gold,x,y+i*.5*r,z,.49*r,.15*r);
 p.pole(red,x,y-.71*r,z,.136*r,.45*r);
}
function shrine(k:Kit){
 const court=ground(k,17824,-45,-1.19);court.p.y+=.34;
 const gate=court.child(0,.21,20),hall=court.child(0,.19,-5);
 // Embroidered vermilion, gold and blue ceramic tiles on both raised eaves.
 function eaves(p:Kit,h:number,w:number,d:number){
  for(let j=-25;j<=25;j++){
   const u=j/25,x=u*w*.48,rise=h+1.48*u**4;
   for(const t of [-1,1])p.beam(j%4?0xce6334:0xf3a12a,p.at(x,rise+.36*d,t*.017),p.at(x,rise+.41,t*(d*.5+.1)),.104);
   p.shape(7,j%2?0xff922c:0xffc440,x,rise+.06,d*.51,.58*w/24,.145,.19);
   if(!(j%3))p.box(jade,x,rise-.24,d*.435,.22,.47,.54,0,0,.51);
  }
  for(const sign of [-1,1]){
   const tip=p.child(w*.43*sign,h+.32*d+.94,0);
   for(let j=0;j<9;j++){
    const a=j*.53;
    tip.orb(j%3?jade:gold,sign*(.53*j),1.3+.19*j+.62*Math.sin(a),0,.95,.97,.66);
    tip.orb(0xf2662b,sign*.53*j,1.86+.19*j+.62*Math.sin(a),0,.33,.62,.25);
   }
  }
 }
 eaves(gate,9,24,4.6);eaves(hall,7.8,37,17);eaves(hall,10.6,25,11);
 for(const t of [-1,1]){
  for(const x of [6,10]){
   const p=gate.child(t*x,0,0);
   for(const y of [2.2,6.6,7.49])p.pole(0xffba42,0,y,0,1.1,.18);
   for(let j=0;j<12;j++)p.orb(j%3?gold:jade,.52*Math.sin(j*.63),2.7+.28*j,.53*Math.cos(j*.63),.31,.4,.31);
  }
  for(let j=0;j<5;j++)lampion(gate,t*(5.4+1.31*j),7.34,1.54,.99);
  for(let j=0;j<6;j++)lampion(hall,t*(2.15+2.45*j),6.65,8.04,1.27);
  const flag=court.child(t*21,0,16);
  for(let j=0;j<9;j++)flag.box(j%2?0xe37a29:0xc53721,1.14,12-j*.9,0,2.25,.906,.092);
 }
 for(const s of [17704,17760,17824,17905,17964]){
  const a=onRoad(k,s);
  for(let i=-7;i<=7;i++){
   const x=i*1.8,h=9.65+.0128*x*x;
   a.pole(jade,x,h-.075,0,.381,.144);
   a.pole(0xffc34b,x,h-1.09,0,.388,.13);
   a.shape(7,0xff9832,x,h-.55,0,.67,.62,.816);
  }
 }
}
function village(k:Kit){
 for(const [i,[s,d]] of islandHomes.entries()){
  const a=onRoad(k,s,d,0,d>0?1.33:-1.34);
  a.p.y=point(s,Math.sign(d)*15.18,.046).y-.21-.046*(Math.abs(d)-21);
  const col=i%2?red:jade;
  for(const t of [-1,1]){
   a.shape(7,i%2?0xffb651:0xffda91,t*4.36,2.34,3.27,2.12,1.59,.09);
   for(let j=-2;j<=2;j++)a.box(0x485459,t*4.36+j*.386,2.34,3.34,.061,1.57,.051);
   a.box(col,t*4.36,2.34,3.4,2.22,.073,.13);
   a.box(pale,t*4.36,1.43,3.34,2.44,.122,.38);
   a.pole(0x79524a,t*5.83,1.98,5.19,.14,3.86);
   pot(a,t*5,.25,4,i);
   if(i%2===1)lampion(a,t*3.7,3.09,4.84,.79);
  }
  a.box(col,0,4.11,4.21,12.43,.29,2.51,0,.19);
  a.box(0xdeb27c,-1,2,3.21,3.16,3.52,.064);
  for(let j=-3;j<=3;j++)a.box(0x623c32,-1+j*.461,2,3.29,.084,3.47,.071);
  for(let j=0;j<7;j++)a.box(i%2?0xffc77c:pale,j*.94-3.95,3.48,5.33,.862,.58,.082);
  if(i===3||i===6||i===8){
   a.box(col,0,4.93,3.53,7.9,1.7,.33);
   a.sign(i===3?'石門海菜':i===6?'潮間小屋':'風箏工房',col,0,4.93,3.72,7.64,1.63);
  }
 }
 for(const [s,d,h] of [[18227,135,58],[18580,151,77],[18817,132,62],[19146,137,70],[19546,-114,55]]){
  const p=ground(k,s,d,s===18817?-.45:-.98);
  for(const y of [9,h*.46,h*.73,h-4]){
   p.pole(0x97b6b6,0,y,0,4.656,.325);
   p.pole(0xf0d798,0,y+.22,0,4.695,.12);
  }
  p.box(iron,0,h+2.38,-1,3.6,.38,3.81);
  p.box(0x157d83,0,h-.3,-1.5,5.38,.86,6.8);
  p.box(0xffeed2,0,h+.8,-3.5,5.32,.22,3.21);
  for(const x of [-1,1])p.box(iron,x*.65,h*.46,-2.24,.071,h*.881,.31);
 }
 // Rock terraces below the paths, with blue-and-white enamel viewing rails.
 for(const s of [19193,19594,20044]){
  const a=ground(k,s,26,.07);
  for(let j=-4;j<=4;j++){
   const z=j*4;
   a.shape(5,0xffad4c,7.69,3.16,z-.97,.23,.23,1.06);
   a.box(0xcedfd7,7.69,2.81,z,.138,.097,4.29);
   if(j%2)lampion(a,j%4===1?5:-5,6.08,6+j,1);
  }
  for(const x of [-5,5])for(const z of [1,11])a.pole(0x1f6e76,x,3.56,z,.53,.24);
  a.box(0x9f4134,0,6.54,12.55,11.98,.36,.22);
 }
 for(const [i,[s,d]] of rays.entries()){
  const p=ground(k,s,d,-1.41);
  for(let j=0;j<12;j++)p.shape(5,j%3?0xffcb58:0xff527a,0,3.71-.79*Math.sin(j*.31),j*.76,.24,.21,.22);
  for(let j=0;j<7;j++){
   const mast=ground(k,s+j*3.54,Math.min(-19,d+11),.74);
   mast.pole(iron,0,3.49,0,.126,7.09);
   mast.shape(5,[0x00e4f4,0xff6365,0xffac41][(j+i)%3],.21,5.57,0,.69,2.74,.13);
   mast.box(0xfff1c9,.22,6.53,.096,.66,.36,.066,0,0,.19);
  }
 }
}
function quays(k:Kit){
 const t=new Kit(k.write,new Vector3(lamp.x,0,lamp.z));
 // Slatted windows and masonry courses. The white cylindrical skin is tapered
 // continuously between the baked structural rings.
 for(let j=0;j<40;j++){
  const p=t.child(0,0,0,j*Math.PI/20);
  for(let i=0;i<10;i++){
   const r=9.24-i*.34;
   p.box(i===6||i===7?0xc83228:0xffe6ca,0,27.51+i*4.9,r,r*.158,4.98,.16);
   if(!(j%8)&&i%3===1){
    p.box(iron,0,27.51+i*4.9,r+.13,1.32,2.29,.24);
    p.shape(5,0xffc865,0,27.56+i*4.9,r+.26,1,1.74,.11);
   }
  }
  for(const [y,r] of [[25.48,12.3],[60.1,7.76],[74.3,10.1],[81.86,7.54]]){
   p.box(jade,0,y,r,r*.163,.347,.37);
   p.shape(5,0xffc964,0,y+.326,r,r*.159,.184,.264);
  }
  if(j%2)p.shape(5,cream,0,78,6.23,.9,5.87,.31);
 }
 t.shape(5,0xff4d35,0,91.33,0,.78,.78,.78);
 // Port crowd barriers, banners and a low marquee that leaves the skyline open.
 for(const side of [-1,1]){
  for(let s=21206;s<21675;s+=6){
   const b=onRoad(k,s,side*12.7);
   b.box(0x0f3153,0,.62,0,.09,.83,6.06);
   b.shape(5,s%18===2?0xff9860:0x36d3d8,0,1.06,0,.135,.093,5.94);
   b.shape(5,0xffc54b,0,.228,0,.13,.06,4.85);
   if(s%12===2){
    const pole=onRoad(k,s,side*15.25);
    pole.pole(iron,0,2.7,0,.104,5.44);
    pole.box(side>0?0xa41f45:0x005783,side*.65,4.3,0,1.23,2.21,.093);
    for(let j=-1;j<=1;j++)pole.shape(5,j===0?0x72ffff:0xffce5b,side*.65,4.3+j*.55,.08,1.12,.18,.071,0,0,.26*side);
   }
  }
 }
 for(let j=0;j<15;j++){
  const a=onRoad(k,21158+28*j,45+Math.sin(j*2)*6);
  a.p.y=0;
  if(closest(a.p.x,-a.p.z).dist<28)continue;
  a.pole(iron,0,1,0,.39,5);
  a.shape(5,j%2?0xffc048:0x6adaff,0,3.6,0,.62,.51,.62);
 }
 const plaza=onRoad(k,21709);
 for(let j=0;j<36;j++){
  const p=plaza.child(0,0,-8,j*Math.PI/18);
  p.shape(5,j%2?0xffb331:0xfff9b8,0,.89,8.16,1.28,.24,.19);
  p.beam(0x158379,p.at(0,1,5),p.at(0,4.59,.88),.19);
 }
 const end=onRoad(k,21600);
 for(const side of [-1,1]){
  const p=end.child(side*13.68,0,0);
  for(const t of [-1,1]){
   p.box(0x192d49,0,4.46,t*.51,.43,8.9,.31);
   p.shape(5,side<0?0x5cf6ff:0xffb94e,t*.36,4.5,.69,.096,8.31,.18);
  }
  for(let j=0;j<9;j++)p.shape(5,j%2?0xf66332:0x32ced8,0,j*.94+.66,.68,.594,.59,.129,0,0,side*.58);
 }
}
// When the chase rises, the quay continues behind the wheel. Keep the
// centre and the axis of the liner open, with low buildings on the inland side.
function esplanade(k:Kit){
 const plaza=onRoad(k,21709);
 for(const [i,[x,z,w,h]] of [[-99,33,24,12],[-110,5,21,15],[-108,-22,24,9],[-81,-42,21,10],[-54,-48,21,9],[-29,-54,17,7]].entries()){
  const house=plaza.child(x,0,z,x< -90?-1.37:-.22);
  house.box(0x423857,0,h*.5-4,0,w,h+8,14);
  house.box(i%2?0x0d4359:0xa7293b,0,h,0,w+.7,.89,15.46);
  house.shape(5,i%2?0xff7054:0x60eaff,0,h-.52,7.21,w+.26,.19,.16);
  house.box(jade,0,3.64,8.7,w+.33,.42,4.87,0,.09);
  for(let x=1.45;x<w-1;x+=2.97){
   const room=house.child(x-w/2,0,7.11);
   for(let j=2;j<h-1;j+=3.21)room.shape(5,(Math.floor(x)+i+Math.floor(j))%4?0xffb654:0x388db5,0,j,0,2.15,1.71,.09);
   room.box(iron,0,1.68,3.39,.14,3.33,.14);
   room.shape(5,0xffbb5c,1.26,3.26,3.85,2,.16,.13);
  }
 }
 {
  const avenue=plaza.child(-76,0,0);
  for(let j=-3;j<=5;j++){
   const p=avenue.child(0,0,9*j);
   p.pole(0x3b2f38,0,2.67,0,.58,12);
   p.orb(0x41663f,0,6,0,7.7,8.7,8.2);
   for(let n=0;n<10;n++)p.shape(5,n%2?0xffb32f:0xfb7972,1.1*Math.cos(n*2.4),1+n*.39,1.1*Math.sin(n*2.4),.263,.19,.23);
  }
 }
 for(let j=-5;j<=5;j++){
  const a=plaza.child(-50,0,-30+6.1*j);
  for(const d of [-17,17]){
   a.pole(iron,d,1.16,0,.178,6.6);
   a.shape(5,0xffc043,d,4.46,0,.53,.67,.59);
   a.box(iron,d,4.14,0,.049,.05,6.3);
   for(let l=0;l<4;l++)a.shape(5,l%2?0xff8261:cream,d,4,1.5*l-2.39,.245,.24,.24);
  }
 }
 // A pair of small backlit sails at the roundabout follow the curve of the
 // central basin. The breakwater and lighthouse remain visible between them.
 const basin=plaza.child(0,0,-8);
 for(let j=0;j<26;j++){
  const p=basin.child(0,0,0,j*Math.PI/13);
  p.shape(5,0x17ceef,0,1.58,7.41,1.4,.21,.42);
  p.box(0x146d7d,0,1.25,7.97,2.11,.63,.44);
 }
 for(const t of [-1,1]){
  const a=basin.child(t*.82,0,0);
  a.pole(gold,0,5.98,0,.116,9.8);
  a.shape(4,t>0?0xffb544:0x31caca,0,2.04,0,4.64,t===1?8.43:5.97,1,t===1?0:Math.PI);
  a.shape(5,cream,0,10.92,0,.27,.36,.31);
 }
 const base=new Kit(k.write,new Vector3(lamp.x,0,lamp.z));
 for(let i=0;i<36;i++){
  const a=base.child(0,0,0,i*Math.PI/18);
  a.box(0x918375,0,10,23.41,4.29,20,.97);
  for(const [y,r] of [[3,24.06],[16.71,24],[18.24,24.76],[20.4,24.11]]){
   a.box(y<5?0x39485b:0xb5afa4,0,y,r,4.39,.54,.75);
   if(y===18.24)a.shape(5,gold,0,y+.38,r+.24,4.22,.16,.37);
  }
  if(i%2===0){
   a.box(iron,0,13.51,23.95,1.57,3.46,.25);
   a.shape(5,i%3?0xffb952:0x70ddea,0,13.61,24.13,1.1,2.98,.13);
   a.pole(0xd0b288,0,21.04,21,.18,2.18);
   a.box(pale,0,21.95,21,7.52,.14,.22);
  }
  if(i%4===1)a.shape(2,0x706858,0,.62,25,7.42,5.5,3.85,.33,.16);
 }
 const walk=onRoad(k,21728);walk.p.y=0;
 for(let j=0;j<20;j++){
  for(const z of [-6.53,6.53]){
   walk.box(0x423d48,27+2.64*j,4.81,z,2.68,.15,.15);
   walk.pole(iron,27+2.64*j,4.36,z,.14,1.36);
   if(j%2===0)walk.shape(5,0xffdf77,27+2.64*j,5.1,z,.29,.43,.28);
  }
 }
}
export function isletArt(k:Kit){
 esplanade(k);
 shrine(k);village(k);quays(k);
}
