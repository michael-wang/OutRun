import {Color,Vector3} from 'three';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {point} from '../../src/homeward/route';
import {islandHomes} from '../../src/homeward/network';
import {link} from './links';
import {pale,iron,red,rays} from '../../src/homeward/places';
import {land,shore,noise,rand,closest,tideline,pastureWeight} from './land';
import {person,tin} from './street';

// Keep the original planting seed sequence on the mainland. The island has its own
// windbreaks and shore vegetation, so suppress the old scatter in those lots.
export function outsidePlots(k:Kit){
 return new Kit(part=>{
  const x=part[2],n=-part[4];
  if(pastureWeight(x,n)>0)return;
  if(x< -1010&&n>1710&&n<3700){
   const {s,dist,side}=closest(x,n);
   if(x< -1610&&shore(x,n)<36||s>17620&&s<18030&&side<0&&dist<78||
      s>18050&&s<21030&&dist<108||s>=21030&&s<21300&&side>0)return;
  }
  k.write(part);
 },k.p,k.h,k.label);
}
function ground(k:Kit,s:number,d:number,a=0){
 const t=onRoad(k,s,d,0,a);
 t.p.y=land(t.p.x,-t.p.z);
 return t;
}
const ochre=0xf0b44b,vermilion=0xc1432c,jade=0x207477;
function roof(k:Kit,h:number,w:number,d:number){
 for(const side of [-1,1]){
  for(let j=-5;j<=5;j++){
   const x=j*w/11,t=j/5,y=h+.16*d+Math.pow(t,4)*1.47;
   k.box(0xc85432,x,y,side*d*.25,w/10.5,.46,d*.584,0,side*.56,t*t*t*.24);
   k.box(ochre,x,y-d*.15,side*d*.5,w/10,.36,.34,0,0,t*t*t*.32);
   if(side>0)k.box(jade,x,y+d*.15,0,w/10,.62,.56,0,0,t*t*t*.32);
  }
  k.beam(ochre,k.at(side*w*.46,h+.31*d+1.4,0),k.at(side*w*.58,h+.31*d+3.1,0),.42);
 }
}
function village(k:Kit){
 const court=ground(k,17824,-45,-1.19);
 court.p.y+=.34;
 court.box(0xb6a289,0,-3.81,2,58,8,49);
 const hall=court.child(0,.19,-5);
 hall.box(0xfae3ae,0,3.6,-3,31,7.2,13);
 hall.box(jade,0,9,0,21,3.2,9);
 for(let i=-3;i<=3;i++){
  hall.pole(vermilion,i*4.64,4.24,6,.83,8.5);
  hall.pole(ochre,i*4.64,7.49,6,.98,.75);
  for(let j=-1;j<=1;j++)hall.shape(7,0xff9e38,i*4.64+j*.99,4.3,3.77,.71,2.97,.13);
  hall.box(0x872f23,i*4.64,3.37,3.6,3.83,6.7,.24);
 }
 roof(hall,7.8,37,17);roof(hall,10.6,25,11);
 hall.sign('風安宮',0x832d1c,0,7.1,6.64,7.8,2.5);
 for(const t of [-1,1]){
  const wing=court.child(t*22,.16,1,.18*t);
  wing.box(vermilion,0,2.5,0,8,5,17);roof(wing,5,11,17);
  wing.pole(0xd7cbb1,0,7,16,1.3,15);
  wing.orb(ochre,0,14.5,16,1.73,1.7);
  for(let j=0;j<4;j++)vehicle(wing.child(t*-7,0,7+j*1.71,-1.2),'scooter',j%2?jade:pale,false);
 }
 link(k,point(17816,-13.74,.045),court.at(0,.25,25.9),6.24,0xad9b81,2.36);
 const gate=court.child(0,.21,20);
 for(const x of [-10,-6,6,10]){
  gate.pole(vermilion,x,4.7,0,.95,9.4);
  gate.pole(0xc6b597,x,.88,0,1.44,1.8);
 }
 gate.box(jade,0,8.6,0,21.6,1.51,1.31);
 roof(gate,9,24,4.6);
 gate.sign('風安宮',0x99281d,0,8.64,.75,6.2,1.61);
 for(let i=0;i<18;i++)person(court.child(rand()*22-11,.24,4+rand()*14,rand()*5),'walk');
 for(const s of [17704,17760,17824,17905,17964]){
  const b=onRoad(k,s);
  for(const t of [-1,1])b.pole(iron,t*13.5,6,0,.18,12.2);
  const height=(x:number)=>9.65+.0128*x*x;
  for(let i=-7;i<=7;i++){
   const x=i*1.8,h=height(x);
   b.beam(iron,b.at(x-.9,height(x-.9),0),b.at(x+.9,height(x+.9),0),.054);
   b.orb(i%3?0xff543a:0xffaf36,x,h-.59,0,.81,1.04);
   b.shape(7,0xffaf45,x,h-.67,0,.66,.56,.83);
   b.shape(7,0xffd372,x,h-1.15,0,.42,.18,.42);
   b.pole(red,x,h-1.42,0,.084,.44);
  }
 }
}
function gardens(k:Kit){
 // Squat stone windbreaks follow the terraces. Each enclosure has a leeward entrance.
 for(const [s,d,angle] of [[18155,39,.25],[18250,-49,-.4],[18370,51,.21],[18536,48,-.32],[18686,-42,.37],
   [18761,51,.31],[18982,51,-.32],[19139,-51,.41],[19552,-47,-.22],[20050,-47,.25],[20370,-49,.29]]){
  const lot=ground(k,s,d,angle);
  const floor=(x:number,z:number)=>{
   const a=lot.at(x,0,z);a.y=land(a.x,-a.z);return a;
  };
  for(let j=-3;j<4;j++)for(let i=-3;i<4;i++){
   const x=i*5,z=j*6;
   const a=floor(x,z),b=floor(x,z+6);
   if(closest(a.x,-a.z).dist<19||a.y<5)continue;
   if(Math.abs(i)===3||i===0&&j!==1){
    k.beam(0x685f57,a,b,1.41,1.41);
    k.beam(0xa39779,a.clone().setY(a.y+.84),b.clone().setY(b.y+.84),.68,.78);
   }else{
    for(const v of [-1,1]){
     const p=floor(x+v,z),q=floor(x+v,z+6);
     k.beam(j%3?0x768733:0xa4ab4b,p,q,1.55,1.42);
    }
   }
   if(i!==3&&i!==1&&(j===-3||j===3))k.beam(0x756d5d,a,floor(x+5,z),1.53,1.56);
  }
  const corner=floor(11,-9);
  person(new Kit(k.write,corner,angle),'work');
 }
 for(const [s,d] of islandHomes){
  const a=ground(k,s,d,d>0?1.33:-1.34);
  const apron=point(s,Math.sign(d)*15.18,.046);
  a.p.y=apron.y-.21-.046*(Math.abs(d)-21);
  link(k,apron,a.at(-1,.21,6.26),4.52,0xab9c82,2.54);
  a.box(0xb69f7d,0,-1,0,16,2.4,13);
  a.box(0xebd9b5,0,2,-1.5,12,4.3,9);tin(a,13,11,4.6,s%2?0xac563a:0x317f83);
  a.box(0x454f54,-1,1.76,3.1,3.4,3.62,.2);
  a.pole(0xb7bcb5,3.8,5.62,-2,1.5,2.14);
  for(const t of [-1,1])a.box(jade,t*4.36,2.34,3.11,2.24,1.7,.23);
 }
 // Low leaning shrubs and tufts hold the windward slope together.
 for(let j=0;j<155;j++){
  const s=18060+rand()*2940,side=rand()>.5?1:-1,d=16+rand()*78;
  for(let i=0;i<12;i++){
   const a=ground(k,s+(rand()-.5)*38,side*(d+rand()*18));
   const x=a.p.x,n=-a.p.z;
   if(a.p.y<1||closest(x,n).dist<15||d<64&&(s<19250||s>20330&&side<0))continue;
   const r=1.2+rand()*4;
   const angle=rand()*2;
   if(side<0&&d<32&&islandHomes.some(([home])=>Math.abs(s-home)<36))continue;
   if(tideline(x,n,a.p.y)<a.p.y-.1)continue;
   a.shape(6,i%3?0x5d783f:0x919641,0,.24*r,0,r*1.54,r*.81,r,angle,.1,-.19);
  }
 }
}
function shellfish(k:Kit){
 for(const [x,n] of [[-2310,2440],[-2080,2290],[-1962,2362],[-1878,2261],[-1745,2270]]){
  const shoreward=new Kit(k.write,new Vector3(x,0,-n),rand()*.6-.3);
  for(let j=-3;j<4;j++){
   const f=shoreward.child(23*j,0,rand()*8);
   if(shore(f.p.x,-f.p.z)>-38||land(f.p.x,-f.p.z)>-2)continue;
   for(const t of [-1,1]){
    f.box(0x91674b,t*6,1.12,0,1.33,.67,43);
    for(let i=-3;i<=3;i++)f.orb(i%2?0x2783ac:0xe6b045,6*t,.42,i*6,2.1,1.94,3.42);
   }
   for(let i=-6;i<=6;i++)f.box(0xb2a07a,0,1.56,i*3.4,15,.34,.39);
   if(j===1){
    f.box(0xdbb079,0,2.68,0,8.2,4.57,12);tin(f,9.8,14,5.21,0x248891);
    f.orb(pale,11,1,4,4,3.4,15);f.box(iron,11,2,4,3.3,.5,11);
   }
  }
 }
}
function headlands(far:Kit,k:Kit){
 // The arch's detached stacks pick up the sunset just as the main opening leaves the frame.
 for(const [x,n,h,r] of [[-2598,3406,36,32],[-2564,3352,18,24],[-2371,3431,31,23],
   [-2891,2959,56,39],[-2825,2943,32,28],[-2856,2986,20,31],[-2753,2775,22,13]]){
  for(let i=0;i<43;i++){
   const a=rand()*6.28,d=r*rand(),u=x+d*Math.cos(a),v=n+d*Math.sin(a);
   const height=h*(1-d/r*.81)*(.72+.42*rand()),w=r*(.32+rand()*.39);
   far.shape(2,i%2?0x72655a:0x645d58,u,height*.37,-v,w,height*1.4,w*.79,a,.12,.27);
  }
 }
 // Basalt benches on the inland side. Step down into a lookout with timber decks.
 for(const [s,d] of [[19445,-37],[19624,-48],[19742,-30],[19840,-42],[19990,-43],[20206,-44]]){
  for(let i=0;i<68;i++){
   const along=(rand()+rand()-1)*57,offset=rand()*12;
   const a=ground(k,s+along,d+offset);
   const r=3+rand()*7,h=(1.35-rand()*.4)*(1-Math.abs(along)/83)*(16-offset);
   if(closest(a.p.x,-a.p.z).dist<18||islandHomes.some(([home])=>Math.abs(s+along-home)<14))continue;
   a.shape(2,[0x7c7365,0x695d58,0x8a7864][i%3],0,h*.19,0,r,h*1.56,r*1.21,.2,.16,-.16);
   if(i%3===1)a.shape(6,0x76843e,.06*h,h*.81,0,r*.78,2.4,r*.93,.2,.16,-.16);
  }
 }
 for(const s of [19193,19594,20044]){
  const a=ground(k,s,26,.07);
  a.box(0x9b7858,0,1.87,0,16,.69,37);
  for(const t of [-1,1]){
   for(let z=-17;z<18;z+=4){
    a.pole(iron,t*7.7,-1.88,z,.44,10.6);
    if(t===1&&z%3===0)person(a.child(6.2,2.21,z,.82),'stand');
   }
   if(t===1)a.box(iron,7.68,3.22,0,.18,.15,36.4);
   else for(const [lo,hi] of [[-18,3.5],[8.5,18]])a.box(iron,-7.68,3.22,(lo+hi)/2,.18,.15,hi-lo);
  }
  for(const t of [-1,1])for(const z of [1,11])a.pole(0x774832,t*5,4.63,z,.42,4.92);
  a.box(0x357377,0,7,6,12,.81,13);
  a.cone(0x347779,0,8.5,6,15,3);
  const foot=a.at(-12.9,0,6),rise=2.21+a.p.y-land(foot.x,-foot.z);
  for(let j=0;j<8;j++)a.box(0x9c8064,-8.31-j*.61,1.99-j*rise/8,6,.66,.45,5);
 }
}
function kiteBeach(k:Kit){
 for(const [s,end] of [[20428,20434],[20896,20926]]){
  const landing=ground(k,end,-30);
  link(k,point(s,-15.2,.045),landing.at(0,.08,0),3.66,0xad9b81,2.1);
 }
 return rays.map(([s,d],index)=>{
  const a=ground(k,s,d,-1.41);
  for(let i=0;i<4;i++){
   const t=ground(k,s+i*9,d+rand()*9,-1.39);
   t.pole(pale,0,1.8,0,.12,4.1);
   t.cone([0x35acaf,0xe9b644,0xda6549,pale][i],0,4.19,0,8.5,2.87);
   person(t.child(1,0,1),'stand');
   person(t.child(-1,0,1),'wave');
  }
  a.pole(iron,0,2,0,.22,4.5);
  if(index%2===0){
   a.sign('海風箏節',0x157887,0,3.27,5,7,1.66);
   for(const t of [-1,1])a.pole(iron,t*2.95,1.5,5,.12,3.9);
  }
  return a.p.y+4.19;
 });
}
export function island(far:Kit,k:Kit){
 village(k);gardens(k);shellfish(k);headlands(far,k);
 const anchors=kiteBeach(k);
 const rotors=[];
 for(const [s,d,h] of [[18227,135,58],[18580,151,77],[18817,132,62],[19146,137,70],[19546,-114,55]]){
  const a=ground(far,s,d,s===18817?-.45:-.98);
  a.pole(0xe8e8d9,0,h*.49,0,4.6,h+4);
  a.pole(0x659f9e,0,3,0,4.87,8);
  a.box(pale,0,h,0,5.2,4.7,10);
  a.shape(5,0xff513b,0,h+2.7,-3,.56,.63,.56);
  const v=a.at(0,h,5.7);
  rotors.push([v.x,v.y,v.z,a.h,h*.53]);
 }
 return {rotors,anchors};
}

// Sweep a varying, eroded rock section over a tilted arch. Both feet continue
// below the tide line. Keep the opening clear from the northbound approach.
export function seaGate(data:number[]){
 const slices=98,rings=30;
 const colour=new Color(),light=new Color(0xa18a72),green=new Color(0x79864b),wet=new Color(0x433f49);
 const start=data.length;
 data.push((slices+1)*rings,6*slices*rings);
 for(let i=0;i<=slices;i++){
  const u=i/slices,a=Math.PI*u;
  const cx=-78*Math.cos(a)+9*Math.sin(a*3),cy=96*Math.sin(a)-19;
  const tangent=Math.atan2(96*Math.cos(a),78*Math.sin(a)+27*Math.cos(3*a));
  for(let j=0;j<rings;j++){
   const b=j/rings*Math.PI*2;
   const rough=noise(i*.18+Math.cos(b)*.78,Math.sin(b)*.78)*3.5+noise(i*.47+2.7*Math.cos(b),2.7*Math.sin(b))*1.2;
   const r=22+7*Math.cos(2*a)+6*Math.cos(5*a)+rough+1.35*Math.sin(13*a+3*b);
   const x=cx-Math.sin(tangent)*Math.cos(b)*r;
   const y=cy+Math.cos(tangent)*Math.cos(b)*r;
   const z=Math.sin(b)*(r+6)+7*Math.sin(3*a);
   colour.set(0x595454).lerp(light,.43+.24*noise(x/10,y/5)+.16*Math.cos(y*1.04+x*.12));
   const strata=y+.15*x+noise(x*.037,z*.055)*3;
   colour.lerp(light,.22+.2*Math.cos(strata*.41));
   if(Math.sin(strata*.41)<-.68)colour.lerp(wet,.48);
   if(y<10)colour.lerp(wet,.74);
   if(Math.cos(tangent)*Math.cos(b)>.42&&y>54)colour.lerp(green,.78);
   data.push(-2478+x*.848+z*.53,y,-3408-x*.53+z*.848,colour.getHex());
  }
 }
 for(let i=0;i<slices;i++)for(let j=0;j<rings;j++){
  const a=i*rings+j,b=i*rings+(j+1)%rings;
  data.push(a,b,a+rings,b,b+rings,a+rings);
 }
 if(data.length-start!==2+(slices+1)*rings*4+6*slices*rings)throw Error('Sea arch layout');
}
