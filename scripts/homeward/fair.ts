import {marketStall} from './street-art';
import {Kit,onRoad} from '../../src/homeward/kit';
import {iron,pale,red} from '../../src/homeward/places';
import {sample} from '../../src/homeward/route';
import {person} from './street';
import {rand} from './land';

const bulbs=[0xffb64e,0xff7053,0xffecae,0x6bfff1];
export function fair(far:Kit,k:Kit,art?:Kit,ride?:Kit){
 // From the last headland the stalls give way to a grandstand on the landward side.
 const awnings=[0xa04539,0x247578,0xdb813b,0x5269a4];
 for(const side of [-1,1])for(let s=21204;s<21696;s+=12){
  const p=onRoad(k,s,side*21),pitch=Math.atan(sample(s).g);
  p.box(0xb5a496,0,-3.84,0,19.4,7.65,12.05,0,pitch);
  if(side>0)p.box(0x948e83,11,-10,0,4,20,12.2,0,pitch);
  for(const height of [.56,1.08])p.box(iron,-side*8.22,height,0,.15,.11,12.3);
  p.pole(iron,-side*8.22,.5,5.8,.17,1.2);
  p.pole(iron,-side*5.7,3,0,.14,6.6);
  p.box(iron,-side*5.7,6,0,.09,.09,12.2);
  for(let t=0;t<6;t++)p.shape(5,bulbs[t%4],-side*5.7,5.81,2*t-5,.31,.51,.38);
 }
 // Leave the waterfront open in the gaps between the food street and finish crowd.
 for(const side of [-1,1]){
  let index=0;
  for(let s=21212+rand()*24;s<21666;){
   const w=4.4+rand()*5.2,h=2.86+rand()*1.38;
   const d=21.8+rand()*5.25;
   const stall=onRoad(k,s,d*side,.01,side*Math.PI/2+rand()*.36-.18);
   const col=awnings[(index+(side+1))%4];
   if(index%5===2){
    // Snack carts with half-open parasols and seats.
    stall.cone(col,0,h-.28,0,5.52,1.04);
    stall.pole(iron,0,h/2,0,.12,h);
    stall.box(0x988d78,0,.74,.1,w*.62,1.46,1.91);
    for(const t of [-1,1])stall.pole(0xe19842,w*.36*t,.32,1,.64,.64);
   }else{
    if(art)marketStall(art,stall,w,h,index,col);
    stall.box(0x9e6742,0,.59,0,w-.53,1.25,3.28);
    stall.box(col,0,h,0,w,.42,4.3,0,.17);
    for(const x of [-1,1])stall.pole(iron,x*(w*.5-.42),h*.5,0,.15,h);
    stall.shape(5,0xffbc62,0,h-.55,1.86,w-.39,.19,.14);
    if(index%3===0)stall.sign(['旗魚串','花枝丸','檸檬冰','海鹽豆花'][index%4],0xa4412c,0,h-.92,2.13,w-.42,1.08);
   }
   const patrons=2+Math.floor(rand()*5);
   for(let i=0;i<patrons;i++){
    person(stall.child((rand()-.5)*(w-.76),0,2.54+i*.59,Math.PI+(rand()-.5)*1.34),i===4?'walk':'stand');
   }
   index++;s+=w+3+rand()*5+(index%4===0?12+rand()*22:0);
  }
  // Families and friends form small knots. The crowd thickens near the timing line.
  for(let s=21218+rand()*23;s<21688;){
   const dense=s>21502&&s<21646;
   const rows=dense?3:1+Math.floor(rand()*2),n=3+Math.floor(rand()*6);
   const centre=13.67+rand()*(dense?.8:1.95);
   const rise=dense&&rand()>.51;
   for(let row=0;row<rows;row++){
    const depth=centre+row*.86;
    if(rise)onRoad(k,s,side*depth).box(iron,0,row*.16,0,1,row*.32+.16,n*.9+1);
    for(let i=0;i<n;i++){
     if(row!==0&&rand()<.22)continue;
     const a=onRoad(k,s+(i-n*.5)*.82+rand()*.19,side*(depth+rand()*.29),rise?.08+row*.32:0,
      side*(1.46+(rand()-.5)*.81)+(i-n/2)*.17);
     person(a,rand()<(dense?.64:.19)?'wave':'stand');
     if(i===0&&row===0&&rand()<.37){
      a.pole(pale,.42,1.91,0,.048,2.59);
      a.box(rand()<.5?0xf4b545:0x22a399,.88,2.89,0,.93,.61,.066);
     }
    }
   }
   s+=n*.86+1.57+rand()*(dense?3.6:15);
  }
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
 // Market square beyond the line. Leave a serving lane and the paths to the ride open.
 const edge=onRoad(k,21709);
 for(let i=0;i<10;i++){
  const t=edge.child(-67+i*5.4,0,32+8*Math.sin(.42*i),.19*i-1);
  t.pole(iron,0,1.67,0,.14,3.5);
  t.cone(awnings[i%4],0,3.2,0,5.82,1.9);
  t.pole(pale,0,.83,0,2.1,.2);
  for(let j=0;j<4;j++)person(t.child(1.78*Math.cos(j*1.73),0,1.78*Math.sin(j*1.73),1.57-j*1.73));
 }
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const a=edge.child(0,0,-4,side*(.32+i*.37));
  a.pole(iron,0,2.25,-23,.22,4.71);
  a.shape(5,0xffb853,0,4.62,-23,.87,1.01,.8);
  a.box(0x347459,0,.57,-24,6,1.21,2.32);
  for(let j=0;j<5;j++)person(a.child(j+rand()*.28-2,0,-21+rand()*2,-.24+rand()*.46),j===1?'wave':'stand');
 }
 const wheel=onRoad(ride??far,21709).child(-48,28,8,.29);
 for(const t of [-1,1])wheel.beam(iron,wheel.at(0,0,0),wheel.at(12*t,-28,0),1.46);
 wheel.shape(1,red,0,0,0,5,3,5,0,Math.PI/2);
 for(let i=0;i<24;i++){
  const v=(j:number)=>wheel.at(Math.cos(j*Math.PI/12)*24,Math.sin(j*Math.PI/12)*24,0);
  const a=v(i),b=v(i+1);
  wheel.beam(pale,a,b,.52);
  wheel.beam(pale,a,wheel.p,.19);
  const g=new Kit((ride??k).write,a,wheel.h);
  g.box(awnings[i%4],0,-1.56,0,3.6,3.21,4.1);
  g.shape(5,bulbs[i%4],0,-1.21,0,3.72,1.4,4.3);
  for(let t=.1;t<.95;t+=.13){
   const p=wheel.p.clone().lerp(a,t);
   (ride??far).shape(5,bulbs[i%4],p.x,p.y,p.z+.31,.53,.53,.53);
  }
 }
}
