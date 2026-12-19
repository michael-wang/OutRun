import {teaHouse} from './street-art';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {point} from '../../src/homeward/route';
import {iron} from '../../src/homeward/places';
import {driveways,frontages,wireOffset} from '../../src/homeward/network';
import {link} from './links';
import {closest,land,rand} from './land';
import {person,tin} from './street';

function at(k:Kit,s:number,d:number,angle=0){
 const a=onRoad(k,s,d,0,angle);
 a.p.y=land(a.p.x,-a.p.z);return a;
}
// Terraces have separate level cross-sections, an earth riser and a footpath along the downhill lip.
function fields(k:Kit,start:number,end:number,side:number,count:number){
 for(let j=0;j<count;j++){
  for(let s=start+j*7;s<end-j*5;s+=6){
   // The upper station now occupies the last tea plot. Still draw the
   // worker's colour so the rest of the authored journey keeps its seed.
   if(side===1&&s>=14474&&s<14580){
    if(j===0&&(s-start)%42===12)rand();
    continue;
   }
   const d=side*(23+j*8+2.6*Math.sin((s-start)*.033+.13*j));
   const a=at(k,s,d),b=at(k,s+6,d),o=at(k,s+3,d);
   const pitch=Math.atan2(b.p.y-a.p.y,b.p.distanceTo(a.p));
   const length=b.p.distanceTo(a.p)+1.13;
   if(j===0&&driveways.some(g=>g.side===side&&Math.abs(g.s-s-3)<7))continue;
   o.box(0x927153,0,-2.3,0,8.38,5.43,length,0,pitch);
   // Vegetated downhill banks hide the seams between adjoining benches.
   o.box(j%2?0x738138:0x848943,-side*4.13,-1.01,0,.78,2.93,length+.14,0,pitch,-side*.22);
   o.box(j%3===0?0xa29e40:0x879935,0,.47,0,7.77,.26,length,0,pitch);
   for(let row=-1;row<=1;row++)o.box(j%2?0x6d8737:0x8b9c37,row*2.18,.83,0,1.62,.69,length,0,pitch);
   if(j===0&&(s-start)%42===12){
    person(o.child(-3.45*side,.68,0,1.7),'work');
    o.box(0xbc8334,-3.47*side,.9,1.42,.76,.55,1.1);
   }
  }
 }
}
// Set the threshold from the garage, not the centre of the building.
// Even on the 6% descent the short drive meets the lane at wheel height.
function threshold(k:Kit,a:Kit,side:number,x:number,z:number,w:number){
 const door=a.at(x,0,z),{s,dist}=closest(door.x,-door.z);
 const apron=point(s,19.43*side,.048);
 door.y=apron.y-.047*(dist-19.43);
 a.p.y=door.y-.3;
 link(k,apron,door,w,0xb3a99b,2.1);
}
function cottage(k:Kit,s:number,side:number,offset:number,style:number){
 const a=at(k,s,offset*side,side*Math.PI/2+(rand()-.5)*.32),tall=style%3===0;
 const h=tall?7.8:4.5,c=[0xe3cfac,0xb8846c,0xe5ddc6,0xa7b7a5][style%4];
 threshold(k,a,side,-2,11.72,style%2?3.25:5.4);
 a.box(0x9c9180,0,-6.86,1.85,21,14.32,20.2);
 a.box(c,0,h/2,0,13,h,10);
 a.box(0x345a67,0,2.22,0,13.11,1.61,5.2);
 if(tall)a.box(0x345a67,0,5.77,0,13.11,1.76,6);
 a.box(iron,-2,2,5.08,5,3.38,.26);
 a.box(0x2d575e,3.65,2.36,5.13,3.5,1.56,.27);
 if(tall){
  a.box(0x385453,0,5.8,5.05,11,1.58,.22);
  a.box(c,0,5,5.71,13.1,1.04,1.54);
  a.pole(0xccd2c5,-4,9.6,-2,1.74,2.43);
 }
 a.box(iron,0,h+.18,-.38,12.88,.67,8.83);
 tin(a,14.2,11.3,h+.42,style%2?0xa34d3e:0x357577);
 if(style%2===0){
  tin(a.child(0,0,7.24),12,4.8,3.86,0x597f81);
  for(const x of [-5.68,5.68])a.pole(iron,x,2,9.51,.17,3.84);
  vehicle(a.child(-2,.31,8,-1.32),'van',0x437a9b);
 }else vehicle(a.child(-3,.31,7,.19),'scooter',0xb2534b,false);
 person(a.child(3,.31,6.8,2.4),'work');
 person(a.child(1,.31,9.5,1.3),'walk');
 if(style===2)a.sign('茶葉初製所',0x376545,0,4.01,9.93,9,2.1);
}
export function hills(k:Kit){
 for(const [start,end,side,count] of [
  [6910,7076,1,6],[7710,7790,1,6],[11815,12088,-1,5],
  [12320,12490,1,6],[12673,12801,-1,5],[12985,13285,1,8],
  [13486,13725,1,7],[13990,14157,-1,5],[14390,14578,1,6]]){
  fields(k,start,end,side,count);
 }
 // Short farm tracks pass through the breaks in the dry stone walls, or
 // finish at a loading pad cut into the first terrace.
 for(const {s,side} of driveways){
  if(s<6800||s>14600)continue;
  if(s===14520){rand();continue} // bus loop replaces the loading pad and worker
  const terrace=s>11800;
  const pad=onRoad(k,s,side*(terrace?23:28));
  const apron=point(s,side*15.18,.04);
  const fall=terrace?.45:.95;
  const ground=land(pad.p.x,-pad.p.z)+(terrace?.71:.21);
  pad.p.y=Math.max(apron.y-fall,Math.min(apron.y+fall,ground));
  pad.box(0xb69a74,0,-1.42,0,terrace?7:10,2.84,10.6);
  link(k,apron,pad.at(-side*(terrace?3.32:4.82),.04,0),4.8,0xad936f,2.64);
  if(s%3)vehicle(pad.child(side*.76,.02,3.52,.25*side),'scooter',0x52676a,false);
  pad.box(0xc98842,side*1.72,.4,-3.1,1.12,.8,1.7);
  person(pad.child(.4*side,0,-3.3,-.75*side),'work');
 }
 for(const [s,side,d,i] of [[11935,1,39,0],[11971,1,49,1],[12375,-1,35,2],[12414,-1,46,0],
   [12770,1,33,3],[12806,1,46,1],[13370,-1,40,3],[13566,-1,35,0],[13603,-1,46,2],
   [14078,1,34,3],[14207,-1,38,0],[14405,-1,42,1],[14469,-1,34,3],[14502,-1,39,0]]){
  cottage(k,s,side,d,i);
 }
 // Utility poles stand on the outside verge, clear of the driveways.
 for(const {side,poles} of frontages){
  let previous:Kit|undefined;
  for(const s of poles){
   const pole=onRoad(k,s,side*wireOffset);
   pole.pole(0x96958c,0,4.6,0,.34,11.8);
   pole.box(iron,0,9.12,0,2.6,.15,.19);
   for(let q=0;q<3;q++)pole.pole(0xeab72e,0,.8+q*.47,0,.359,.22);
   if(previous)for(const x of [-1,1]){
    const lo=previous.at(x,9.28,0),hi=pole.at(x,9.28,0);
    let from=lo;
    for(let j=1;j<=5;j++){
     const to=lo.clone().lerp(hi,j*.2);to.y-=1.24*Math.sin(j*Math.PI/5);
     k.beam(iron,from,to,.057);from=to;
    }
   }
   previous=pole;
  }
 }
 // Bundles of tall cedars frame openings at the edge of cultivated land.
 for(const [s,d] of [[11752,-25],[12058,33],[12540,-38],[12680,39],[12896,32],[12843,-48],[12896,-41],[12978,-57],[13037,-64],[13140,-37],[13243,-30],
  [13357,34],[13489,-42],[13664,-47],[13757,-36],[13949,52],[14145,39],[14335,45],[14698,-42],[14583,-39]]){
  for(let j=0;j<13;j++){
   const a=at(k,s+rand()*55-27,d+Math.sign(d)*rand()*27),h=8+rand()*12;
   const near=closest(a.p.x,-a.p.z);
   if(frontages.some(b=>b.side===Math.sign(near.side)&&near.s>b.start-6&&near.s<b.end+6)&&near.dist<33)continue;
   a.pole(0x71583d,0,h*.27,0,h*.041,h*.7);
   a.cone(j%2?0x315642:0x49734a,0,h*.64,0,h*.46,h*.81);
  }
 }
}

// The shops face the farm lane at the back of the lamps and service wires.
// Leave a break for every cottage, the cross-valley sight line and the tea fields.
export function teaStreet(k:Kit,art?:Kit){
 const shops:[number,number,string,number][]=[
  [13399,-1,'雲嶺茶行',3],[13416,-1,'',2],[13434,-1,'手工茶點',2],
  [13501,-1,'',3],[13520,-1,'茶器',2],[13535,-1,'山泉豆花',3],
  [13637,-1,'春茶直售',2],[13679,-1,'',2],[13698,-1,'製茶所',3],
  [14002,1,'茶村食堂',3],[14021,1,'',2],[14038,1,'古早味',2],
  [14101,1,'茗香茶莊',3],[14117,1,'',2],
  [14180,-1,'雲海民宿',3],[14239,-1,'麵館',2],[14257,-1,'雜貨',3],
  [14281,-1,'',2],[14307,-1,'高山烏龍',2],[14327,-1,'',3],[14346,-1,'紅茶冰',2],
  [14366,-1,'',2],[14435,-1,'山海客棧',3],[14529,-1,'伴手禮',2]
 ];
 shops.forEach(([s,side,name,levels],i)=>{
  const w=10+i%3,h=levels*3.52+.97;
  const a=at(k,s,(30.4+(i%3)*.69)*side,side*Math.PI/2+.02*Math.sin(s));
  threshold(k,a,side,name?1.94:0,9.48,name?4.56:4.08);
  const wall=[0xcd9075,0xdfd9bb,0xb3c4be,0xaba69d][i%4];
  const color=[0x1b786b,0xb74c36,0xad4d22,0x28627a,0x766442][i%5];
  a.box(0xb1a593,0,-2.69,1.94,w+.62,6,15.6);
  a.box(wall,0,h/2,0,w,h,10.5);
  a.box(0x395461,0,1.95,5.29,w-.96,3.28,.23);
  for(const t of [-1,1]){
   a.box(0xeeeddb,w*.46*t,2.1,8.38,.53,4.2,.52);
   a.shape(7,0xffda89,w*.3*t,3.68,7.58,3.4,.17,.24);
   if(name)a.shape(7,i%4===1?0x98efff:0xffb453,w*.22*t,2.03,5.44,w*.4,2.75,.14);
   for(let j=1;j<levels;j++){
    a.shape((j+i+t)%3?0:7,(j+i+t)%3?0x456273:0xffbd69,t*w*.249,2.68+3.5*j,5.3,w*.41,1.96,.14);
    a.box(wall,0,1.25+3.5*j,5.57,w+.6,.48,1.24);
   }
  }
  a.box(wall,0,4.15,7,w,.5,4.76);
  a.box(color,0,3.95,9.32,w,.82,.26);
  if(i%3)tin(a,w+1,12,h+.46,i%2?0x428184:0x91462d);
  else a.pole(0xa4beb7,-2,h+.89,2,1.58,2.08);
  if(art)teaHouse(art,a,w,levels,i,!!name);
  if(!name)return;
  a.sign(name,color,0,4.2,9.5,w-.41,1.55);
  const flag=a.child(-side*(w*.49-1),7.1,6.62,-side*Math.PI/2);
  flag.box(color,0,0,0,2.6,5.5,.36);flag.sign(name,color,0,0,.21,2.57,5.44);
  for(let j=0;j<3;j++){
   person(a.child(-2+j*1.25,.32,6.52+Math.sin(j),j*.46),'stand');
   vehicle(a.child(1.51+j*.94,.33,8.48,.42),'scooter',j%2?0xde7844:0x527683,false);
  }
  const b=a.child(-3,.35,9.55,.14);
  person(b,'walk');
  b.pole(0x364d51,.3,1.64,0,.04,1.27);
  b.cone(i%2?0xf7b542:0xef6752,.18,2.21,0,1.95,.51);
 });
}
