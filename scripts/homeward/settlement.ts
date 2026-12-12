import {Vector3} from 'three';
import {Kit,onRoad} from '../../src/homeward/kit';
import {street} from './street';
import {pale,iron} from '../../src/homeward/places';
import {rand,shore,closest,land,waterWidth,creek} from './land';

const walls=[0xe4cfb7,0xd2be95,0xafc5b9,0xd4a07a,0xd3b5a2,0xd1d2bd,0xbb9780];
const pick=<T>(a:T[])=>a[Math.floor(rand()*a.length)];
function house(a:Kit,w:number,d:number,floors:number,detail:boolean){
 const h=3.26*floors+.69,c=pick(walls),glass=pick([0x455759,0x416275,0x3f6863]);
 a.box(c,0,(h-4)/2,0,w,h+4,d);
 for(let i=0;i<floors;i++){
  const y=1.85+3.26*i;
  a.box(glass,0,y,0,w*.77,1.63,d+.15);
  a.box(glass,0,y,0,w+.08,1.54,d*.55);
  a.box(c,0,y,d/2+.16,.31,1.67,.34);
  if(detail){
   a.box(0xf6e1c5,0,y-.97,d/2+.47,w-.21,.19,1.13);
   a.box(iron,0,y-.18,d/2+.94,w-.2,.13,.12);
   a.box(0xddd6c0,w*.36,y-.53,d/2+.46,.94,.65,.52);
   for(const t of [-1,0,1])a.box(iron,w*.43*t,y-.59,d/2+.94,.072,.91,.083);
  }
 }
 a.box(pale,0,h,0,w+.21,.4,d+.3);
 if(rand()<.6)a.box(pick([0x40787d,0x8e4437,0x50696c]),0,h+.67,0,w*.94,.85,d*.87,0,.064);
 if(rand()<.82){
  a.pole(0xc7cbbe,w*.22,h+1.55,-d*.24,1.45,2.53);
  a.pole(0x81969b,w*.22,h+2.63,-d*.24,1.51,.14);
 }
}
export function settlements(far:Kit,local:Kit){
 street(local);
 // Inland residential blocks stay behind the interrupted shop frontages.
 const fronts=[
 [380,335,.23,680],[460,1190,-.14,600],[446,1835,.04,470],[579,542,.045,730],
 [834,1660,-.18,501],[666,2170,.71,310],
 [-1467,2774,.97,350],[-2212,2640,.3,141],[1759,2780,.61,228]
 ];
 for(const [x,n,h,len] of fronts){
  const start=new Kit(local.write,new Vector3(x,0,-n),h,local.label);
  for(let t=0;t<len;){
   const w=6+rand()*5,d=12+rand()*4,lot=start.child(rand()*1.55,0,-t-w*.5,Math.PI/2);
   const near=closest(lot.p.x,-lot.p.z);
   const y=land(lot.p.x,-lot.p.z,near);
   if(near.dist>78&&y>3&&Math.abs(lot.p.z+2469)>38&&Math.abs(lot.p.z+creek(lot.p.x))>68){
    lot.p.y=y;house(lot,w-.16,d,2+Math.floor(rand()*4),near.dist<120);
   }
   t+=w+(rand()<.135?5+rand()*12:.17);
  }
 }
 for(let i=0;i<65;i++){
  const x=520+rand()*525,n=260+rand()*1900;
  const k=new Kit(far.write,new Vector3(x,land(x,n),-n),.29*Math.sin(n/321)+rand()*.26);
  const h=16+rand()*38;
  k.box(pick(walls),0,h/2,0,25,h,22);
  k.box(iron,0,h+.7,0,16,2,14);
  for(let j=4;j<h;j+=4)k.box(0x647673,0,j,0,25.15,1.82,22.14);
 }
 // Detached homes gathered around courts, tea sheds and fish auction warehouses.
 for(const [x,n,count,h] of [[392,3550,15,.4],[948,4220,12,1.31],[1850,4440,13,.7],
   [2760,4960,12,.17],[3330,4980,17,.81],[4090,5310,12,.5],[4060,4570,16,-.55],[2820,3320,9,-.9],
   [1710,3010,13,1.22],[961,2780,20,.38],[-1500,2710,11,1.2],[-1940,2760,16,.6],[-1330,2320,8,.31]]){
  const court=new Kit(local.write,new Vector3(x,0,-n),h,local.label);
  for(let j=0;j<count;j++){
   const k=court.child((j%5-2)*29+rand()*8,0,(Math.floor(j/5)-1.5)*35+rand()*7,(j<10?0:Math.PI)+rand()*.41-.23);
   const a=k.p.x,b=-k.p.z,near=closest(a,b);
   k.p.y=land(a,b);
   if(near.dist<64||k.p.y<4||Math.abs(b-creek(a))<waterWidth(a)+25||Math.abs(land(a+8,b)-k.p.y)>4)continue;
   house(k,8+rand()*6,11+rand()*5,1+Math.floor(rand()*2),false);
   k.box(0xa69985,0,-1.74,0,19,3.46,23);
  }
 }
 for(let j=0;j<3;j++){
  const start=[6790,7630,11320][j];
  for(let u=0;u<163;u+=3.4+rand()*4.3){
   if((u>32&&u<47)||(u>107&&u<122))continue;
   const s=start+u;
   for(let layer=0;layer<5;layer++)for(let m=0;m<5;m++)
    onRoad(local,s+m*.75+layer%2*.32,-13.45).box([0x786957,0x95846f,0xa08d78,0x9a826a][(m+layer)%4],0,.12+layer*.35,0,.78,.33,.69+rand()*.13,rand()*.16);
  }
 }
 const tank=onRoad(far,9510,59);tank.p.y=land(tank.p.x,-tank.p.z);
 for(const x of [-3,3])for(const z of [-3,3])tank.pole(0xd2bf9a,x,8,z,.9,18);
 tank.pole(pale,0,19,0,12,8);tank.pole(0x529290,0,20,0,12.12,1.12);tank.cone(0xe8dec6,0,24,0,12,2.52);
 let previous:Kit|undefined;
 for(let s=115;s<3720;s+=41+rand()*17){
  const k=onRoad(local,s,s>700&&s<1360?23.34:14.33);
  if(s>2430&&s<2590||s>653&&s<732||s>1310&&s<1400||s>2930&&s<3040){
   previous=undefined;continue;
  }
  if(previous)for(const x of [-1.04,.81]){
   const a=previous.at(x,9.6,0),b=k.at(x,9.6,0);
   let from=a;
   for(let j=1;j<=5;j++){
    const to=a.clone().lerp(b,j/5);to.y-=1.28*Math.sin(Math.PI*j/5);
    local.beam(iron,from,to,.054);
    from=to;
   }
  }
  previous=k;
  for(let j=0;j<3;j++)k.pole(0xf1bd43,0,.77+.51*j,0,.313,.23);
  k.pole(0x777d72,0,5,0,.29,10.6);k.box(iron,0,9.52,0,2.57,.12,.12);
  k.box(iron,-2.15,8.69,0,4.47,.11,.16,0,0,-.13);k.box(pale,-4.31,8.99,0,1.34,.21,.56);
 }
}
function tree(k:Kit,h:number,kind:number){
 const bark=0x735a42;
 k.pole(bark,0,h*.31,0,h*.053,h*.7);
 if(kind===2){
  for(let j=0;j<8;j++)k.shape(2,j%2?0x6b893f:0x49733c,Math.sin(j*.785)*h*.132,h*.71,Math.cos(j*.785)*h*.132,h*.43,h*.048,h*.101,1.571-j*.785,0,.25-j*.072);
 }else if(kind===1){
  k.cone(pick([0x385d48,0x48674b,0x456747]),0,h*.61,0,h*.38,h*.85);
  k.cone(0x517355,0,h*.78,0,h*.29,h*.61);
 }else{
  const c=pick([0x487150,0x758944,0x567747,0x648753,0x889452]);
  k.orb(c,0,h*.73,0,h*.66,h*.61,h*.68);
  k.orb(c,h*.18,h*.57,h*.09,h*.52,h*.47,h*.45);
 }
}
export function vegetation(far:Kit,local:Kit){
 for(let j=0;j<2450;j++){
  const x=rand()*7810-2980,n=rand()*6910-236;
  if(shore(x,n)<22||x>145&&x<980&&n<2660||x<0&&n<1700)continue;
  const creekSide=Math.abs(n-creek(x));
  for(let i=0;i<5+rand()*10;i++){
   const a=x+(rand()+rand()-1)*149,b=n+(rand()+rand()-1)*120;
   const near=closest(a,b),s=near.s,d=near.dist;
   if(s>=11600&&s<14900&&d<92||s>17600&&s<18050&&near.side>0&&d<54)continue;
   if(s<0||d<20+rand()*19||creekSide<42||s<3850||s>14700&&s<17650||s>21200||s>10850&&s<12100&&near.side>0)continue;
   if(Math.abs(b-creek(a))<waterWidth(a)+7||s>18800&&d<44)continue;
   const y=land(a,b,near);if(y<5)continue;
   tree(new Kit(local.write,new Vector3(a,y-1.1,-b),rand()*6),7+rand()*11,s>12000&&s<14700||s>8100&&s<10500?1:0);
  }
 }
 for(let j=0;j<140;j++){
  const s=rand()*2990,k=onRoad(local,s,-20-rand()*14);
  if(s<130||s>1550&&s<2210||Math.abs(s-2538)<62||rand()<.36)continue;
  k.p.y=land(k.p.x,-k.p.z);
  tree(k,8+rand()*6,2);
 }
 // Cultivated patches follow the terraces. Break the rows for footpaths, drainage and tea carts.
 for(const [cx,cn,yaw] of [[2040,4580,.1],[2540,4690,.34],[3150,4740,.48],[3430,5020,.4],
  [3610,5470,-.62],[4080,5450,.1],[4350,4530,.41],[3810,4430,.56],[3640,4480,.67],[3470,4220,-.29]]){
  const start=new Kit(local.write,new Vector3(cx,0,-cn),yaw);
  for(let i=-19;i<=19;i++){
   if(Math.abs(i)===4)continue;
   for(let j=-14;j<14;j++){
    if(j===2||j===-8||Math.abs(i)*.71+Math.abs(j)>22)continue;
    const k=start.child(j*7.3,0,i*3.45+7*Math.sin(j*.13+i*.04),.124*Math.cos(j*.13+i*.04));
    const a=k.p.x,b=-k.p.z;const at=closest(a,b);
    if(at.dist<16||at.s>11600&&at.s<14900&&at.dist<100)continue;
    const z=land(a,b);k.p.y=z;
    const pitch=Math.atan((land(a+3.68*Math.cos(k.h),b-3.68*Math.sin(k.h))-land(a-3.68*Math.cos(k.h),b+3.68*Math.sin(k.h)))/7.36);
    k.box(i%3?0x778d38:0x728333,0,.03,0,7.6,1.95,2.23,0,0,pitch);
   }
  }
 }
 for(let i=0;i<360;i++){
  const x=rand()*2480-3170,n=rand()*1980+1560;
  if(Math.abs(shore(x,n))>56||closest(x,n).dist<31)continue;
  const h=5+rand()*11;
  far.shape(2,pick([0x716d5b,0x8c7b65,0x706858]),x,Math.max(-4,land(x,n)-3),-n,h*1.55,h*.96,h*.83,rand()*3,.25,rand()*.58);
 }
}
