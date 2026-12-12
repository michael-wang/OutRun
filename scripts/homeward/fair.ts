import {Kit,onRoad} from '../../src/homeward/kit';
import {iron,pale,red} from '../../src/homeward/places';
import {sample} from '../../src/homeward/route';
import {person} from './street';
import {rand} from './land';

const bulbs=[0xffb64e,0xff7053,0xffecae,0x6bfff1];
export function fair(far:Kit,k:Kit){
 // From the last headland the stalls give way to a grandstand on the landward side.
 const awnings=[0xa04539,0x247578,0xdb813b,0x5269a4];
 for(const side of [-1,1])for(let s=21204;s<21696;s+=12){
  const p=onRoad(k,s,side*21),pitch=Math.atan(sample(s).g);
  p.box(0xb5a496,0,-3.84,0,19.4,7.65,12.05,0,pitch);
  if(side>0)p.box(0x948e83,11,-10,0,4,20,12.2,0,pitch);
  const j=(s-21204)/12;
  if(j%3!==2&&s<21666){
   const stall=p.child(side*3.2,0,0,side*1.57);
   stall.box(0x9e6742,0,.59,0,6.4,1.25,3.28);
   stall.box(awnings[(j+(side+1))%4],0,3.6,0,7.9,.53,4.3,0,.17);
   for(const x of [-3,3])stall.pole(iron,x,1.86,0,.15,3.7);
   stall.shape(5,0xffbc62,0,3.06,1.86,7,.19,.14);
   if(!(j%4))stall.sign(['旗魚串','花枝丸','檸檬冰','海鹽豆花'][Math.floor(j/4)%4],0xa4412c,0,2.69,2.1,5.7,1.03);
   for(let i=0;i<4;i++)person(stall.child(rand()*5-2.5,0,2.6+rand()*2.3,Math.PI+rand()),'walk');
  }
  if(s<21530&&j%3===1)continue;
  for(let i=0;i<(s>21530?11:5);i++){
   person(p.child(-side*(6.2+rand()*1.64),0,i-5+rand()*.53,side*1.37+rand()*.67),rand()<.6?'wave':'stand');
  }
  for(const height of [.56,1.08])p.box(iron,-side*8.22,height,0,.15,.11,12.3);
  p.pole(iron,-side*8.22,.5,5.8,.17,1.2);
  p.pole(iron,-side*5.7,3,0,.14,6.6);
  p.box(iron,-side*5.7,6,0,.09,.09,12.2);
  for(let t=0;t<6;t++)p.shape(5,bulbs[t%4],-side*5.7,5.81,2*t-5,.31,.51,.38);
 }
 // Moorings sit in the cut below the promenade, inside the light's breakwater.
 for(let i=0;i<9;i++){
  const a=onRoad(far,21326+i*39,57+rand()*19,0,.43+rand()*.22);a.p.y=0;
  a.orb(0x265b74,0,0,0,8,5,24);a.box(pale,0,2,0,6,1.35,18);
  a.pole(pale,0,13,1,.23,25);a.shape(4,i%3?pale:0xdd8243,0,3,1,11,21,1,1.57);
  a.shape(5,0xffcd7a,0,25.6,1,.51,.51,.51);
 }
 const pier=onRoad(far,21728);pier.p.y=0;
 pier.box(0x847965,60,1.1,0,93,6.4,14);
 for(let i=0;i<7;i++)pier.shape(5,0xffc155,29+i*11,5,5,.91,1.34,.85);
 pier.box(pale,72,8,0,12,9,9);pier.box(red,72,13,0,13,.85,10);
 // Quayside roundabout at the end of the run-off, with a wheel in the market square.
 const plaza=onRoad(far,21709);
 plaza.pole(0x797978,0,-5,0,59,10.1);
 plaza.pole(0xcab697,0,.29,-8,18,.6);
 plaza.pole(0x437462,0,1,-8,16,1);
 plaza.box(0xb2a595,-43,-6,12,64,12,92);
 const wheel=plaza.child(-48,28,8,.29);
 for(const t of [-1,1])wheel.beam(iron,wheel.at(0,0,0),wheel.at(12*t,-28,0),1.46);
 wheel.shape(1,red,0,0,0,5,3,5,0,Math.PI/2);
 for(let i=0;i<24;i++){
  const v=(j:number)=>wheel.at(Math.cos(j*Math.PI/12)*24,Math.sin(j*Math.PI/12)*24,0);
  const a=v(i),b=v(i+1);
  wheel.beam(pale,a,b,.52);
  wheel.beam(pale,a,wheel.p,.19);
  const g=new Kit(k.write,a,wheel.h);
  g.box(awnings[i%4],0,-1.56,0,3.6,3.21,4.1);
  g.shape(5,bulbs[i%4],0,-1.21,0,3.72,1.4,4.3);
  for(let t=.1;t<.95;t+=.13){
   const p=wheel.p.clone().lerp(a,t);
   far.shape(5,bulbs[i%4],p.x,p.y,p.z+.31,.53,.53,.53);
  }
 }
}
