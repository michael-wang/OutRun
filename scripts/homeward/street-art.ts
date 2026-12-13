import {Kit} from '../../src/homeward/kit';
import {iron,pale} from '../../src/homeward/places';
const nightBlue=0x153648,red=0xd04a31,teal=0x146768;
const accent=[red,teal,0xe99a29,0x387899,0xf8ca5a,0x8f4438];
export function pot(k:Kit,x:number,y:number,z:number,i:number){
 k.pole(i%2?0x96492d:0x8b745d,x,y+.25,z,.51,.52);
 k.pole(0xcd8750,x,y+.49,z,.57,.092);
 for(let j=0;j<5;j++){
  const a=j*2.4+i;
  k.shape(2,j%2?0x256848:0x85ab37,x+.16*Math.sin(a),y+.71+.13*Math.cos(i+j),z+.17*Math.cos(a),.32,.76,.29,a,.71);
 }
}
function blind(k:Kit,w:number,y:number,z:number,c:number){
 k.box(c,0,y,z,w,.095,1.26,0,.21);
 for(let x=-w/2+.26;x<w/2;x+=.55){
  k.box(pale,x,y+.018,z,.163,.116,1.29,0,.21);
  k.box(c,x,y-.27,z+.602,.532,.27,.064);
  k.box(pale,x,y-.27,z+.639,.164,.27,.021);
 }
}

// Work in the local facade frame so that gaps, balconies and shop thresholds
// move with the same randomly recessed lot. Never advance the layout PRNG here.
export function arcade(art:Kit,face:Kit,w:number,levels:number,style:number,i:number,shop:boolean,island:boolean){
 const k=new Kit(art.write,face.p,face.h,art.label);
 const color=accent[(i+style)%6],depth=1.63+(style%3)*.32;
 const frame=i%2?0x604334:0x376170;
 for(const side of [-1,1]){
  const x=side*(w*.5-.29);
  k.box(frame,x,.54,2.93,.555,.74,.66);
  for(const y of [1,2.9,3.46])k.box(pale,x,y,2.93,.563,.096,.674);
  k.box(iron,x,3.38,1.48,.23,.24,3.02);
  if(shop)k.shape(5,0xffdead,side*w*.238,3.514,1.21,w*.411,.096,.26);
 }
 if(!shop){
  for(let j=0;j<10;j++)k.box(0x84928d,0,.54+.301*j,.225,w-.56,.064,.071);
  if(i%2)pot(k,w*.36,.18,3.66,i);
 }else{
  for(let j=-2;j<=2;j++){
   k.box(frame,j*w*.153,1.9,.28,.073,3.36,.09);
   if((j+i)%4)k.box(island?0xeab46c:i%3?0x669b9d:0xdd9653,j*w*.153,2.87,.232,w*.135,.75,.044);
  }
  if(i%3===2)blind(k,w-.68,3.28,3.53,color);
  if(i%4===0)for(let j=0;j<4;j++)k.box(j===1?pale:teal,-w*.27+j*.56,2.68,3.11,.53,.76,.06,0,0,.04*Math.cos(i+j));
  if(i%4===3)for(const side of [-1,1]){
   const x=w*.342*side;
   k.pole(iron,x,3.17,3.81,.04,.76);
   k.orb(red,x,2.57,3.81,.55,.79,.55);k.shape(5,0xffad35,x,2.27,3.81,.25,.24,.22);
  }
 }
 for(let l=1;l<levels;l++){
  const y=5.8+(l-1)*3.18;
  const dx=((i+l)%3-1)*.215*w;
  if((i+l)%3===1)blind(k,w*.49,y+1.15,depth+.57,color);
  for(let j=-3;j<=3;j++)k.box(frame,j*w*.111,y+.24,depth+.155,.053,1.43,.068);
  k.box(frame,0,y+.64,depth+.165,w*.8,.04,.065);
  for(let j=0;j<5;j++)k.box(iron,dx+(j-2)*.42,y-.043,depth+1.135,.043,.49,.065);
  if((i+l)%3===0){
   k.box(0xa86342,dx,y-.28,depth+.61,w*.362,.38,.52);
   for(let j=-2;j<3;j++){
    k.orb(j%2?0x3f782f:0x739a45,dx+j*w*.073,y+.04,depth+.65,w*.12,.41,.52);
    k.orb((i+j)%2?0xff5373:0xffc275,dx+j*w*.073,y+.18,depth+.83,.15,.21,.16);
   }
  }else if((i+l)%4===1){
   k.box(iron,0,y+1.08,depth+.81,w*.84,.047,.065);
   for(let j=0;j<3;j++)k.box([pale,color,0x55b6bd][j],dx+(j-1)*.62,y+.59,depth+.8,.55,.96,.062,0,0,.05*Math.sin(j+i));
  }
 }
 // End-wall stair windows, projecting bars and drainpipes read at speed.
 if(levels>1){
  const x=w*.5+.064;
  k.pole(0x9ba298,x,levels*1.5,-.69,.117,levels*3.26);
  for(let l=1;l<levels;l++){
   const y=5.8+(l-1)*3.18;
   for(const z of [-3.1,-5.1,-7.25])k.box(0xb6b3a5,x,y,z,.12,1.69,.091);
   k.box(pale,x,y+1.01,-5,.41,.14,6.58);
   k.box(nightBlue,x,y-.89,-5,.26,.13,6.54);
  }
 }
}
export function teaHouse(art:Kit,lot:Kit,w:number,levels:number,i:number,shop:boolean){
 const a=new Kit(art.write,lot.p,lot.h);
 for(let level=1;level<levels;level++){
  for(const t of [-1,1]){
   const pane=a.child(t*w*.249,2.68+3.5*level,5.51);
   for(let j=-2;j<=2;j++)pane.box(0x4d3727,j*w*.075,0,0,.086,2.08,.12);
   pane.box(0x744830,0,.35,.015,w*.427,.072,.121);
   if(t===1&&i%3)blind(pane,w*.44,1.13,.51,0x216253);
  }
 }
 if(!shop){pot(a,-w*.35,.36,8,i);return}
 for(let j=-3;j<=3;j++){
  const x=j*w*.118;
  a.box(0x59352a,x,1.96,5.54,.091,3.28,.08);
  a.box(teal,x,3.05,8.788,w*.114,1.06,.07);
  if(j%2)a.box(0xf1bb51,x,2.83,8.83,w*.076,.066,.052);
  a.shape(7,0xffbb47,x,3.52,9.28,.14,.14,.16);
 }
 for(const t of [-1,1]){
  const x=t*w*.385;
  a.pole(0x6b3e2a,x,3.21,9.2,.056,1.05);
  a.orb(red,x,2.65,9.2,.84,1.17,.84);
  a.shape(7,0xffb444,x,2.48,9.2,.68,.62,.7);
  a.pole(0xca7321,x,1.97,9.2,.11,.41);
  pot(a,x,.35,7.7,i);
 }
}
export function marketStall(art:Kit,stall:Kit,w:number,h:number,i:number,c:number){
 const a=new Kit(art.write,stall.p,stall.h);
 for(let j=-3;j<=3;j++){
  const x=j*w*.124;
  a.box(j%2?pale:c,x,h-.275,2.106,w*.123,.33,.072);
  if(i%3)a.box(j%2?c:0xf5cc82,x,h-.61,2.11,w*.08,.46,.062);
  a.box(0xbd6e33,x,1.32,1.09,w*.108,.16,.89);
  for(let t=0;t<2;t++)a.orb(t?0xff9351:0xffd567,x+(t-.5)*.25,1.48,1.29,.24,.24,.3);
 }
 a.shape(5,0xffcf79,0,1.17,1.663,w-.5,.089,.082);
 for(const t of [-1,1]){
  a.orb(red,t*(w*.5-.4),h-1,2.3,.732,.94,.72);
  a.shape(5,0xff7623,t*(w*.5-.4),h-1,2.3,.64,.84,.62);
 }
}
