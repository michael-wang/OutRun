import {sample} from '../../src/homeward/route';
import {rim} from '../../src/homeward/network';
import {Vector3} from 'three';
import {link} from './links';
import {parkedPickup} from './parked-pickup';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {street} from './street';
import {pale,iron} from '../../src/homeward/places';
import {smooth,rand,footing,outerShore as shore,closest,upland as land,waterWidth,creek} from './land';

const walls=[0xe4cfb7,0xd2be95,0xafc5b9,0xd4a07a,0xd3b5a2,0xd1d2bd,0xbb9780];
const pick=<T>(a:T[])=>a[Math.floor(rand()*a.length)];
function house(a:Kit,w:number,d:number,floors:number,detail:boolean){
 const pad=footing(a,w+.6,d+.6);
 // Keep the same random choices for all subsequent plots when a lot is too steep.
 if(pad.drop>5)a=new Kit(()=>{});
 a.p.y=pad.top;
 a.box(0x958979,0,-(pad.drop+2)/2,0,w+.6,pad.drop+2,d+.6);
 const h=3.26*floors+.69,c=pick(walls),glass=pick([0x455759,0x416275,0x3f6863]);
 a.box(c,0,h/2,0,w,h,d);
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
// A back lane links the three existing side streets. Leave views through
// the drying yards to the last houses on higher ground behind the quay.
export function portLanes(k:Kit){
 const site=(s:number,d:number,h=0)=>{
  const a=onRoad(k,s,d,0,h);
  a.p.y=land(a.p.x,-a.p.z)+.19;
  return a;
 };
 const lane=(s:number)=>48+4*Math.sin(s*.017)+12*smooth(Math.min(s-3370,3550-s)/51);
 for(let s=2600;s<3750;s+=10){
  link(k,site(s,lane(s)).p,site(s+10,lane(s+10)).p,5.56,0x847f74,.92);
 }
 const alleys=[2678,2843,3013,3180,3325,3600,3704];
 for(const s of alleys){
  let prev=site(s,lane(s));
  for(let d=lane(s)+7;d<104;d+=7){
   const p=site(s,d);
   link(k,prev.p,p.p,4.5,0x928877,.86);prev=p;
  }
 }
 for(const s of alleys){
  for(const t of [-1,1]){
   for(const [i,dist] of [12,26,43,59].entries()){
    if(i===3&&(s===3704||s===2678&&t<0||s===3325||s===3600))continue;
    if((s===3600&&t<0||s===3704&&t>0)&&i===2)continue;
    const u=s+t*dist;
    const a=site(u,lane(u)+13+4*Math.sin(.27*u),1.58+.09*Math.sin(u));
    const w=9+2*Math.cos(u),floors=i===2&&t>0?4:i%2?2:3;
    if(footing(a,w+.6,12.7).drop>5)continue;
    house(a,w,12.1,floors,true);
    for(let j=0;j<floors;j++){
     for(const z of [-1.8,1.8])a.box(pale,w/2+.06,1.85+j*3.26,z,.12,1.56,.24);
     a.box(iron,w/2+.38,2.93+j*3.26,0,.92,.18,7.31,0,0,-.12);
     if(j>0)a.box(pale,w/2+.29,1.34+j*3.26,-4.6,.67,.8,1.29);
    }
    if(i===1){
     const tree=site(u+7,lane(u+7)+8);
     tree.pole(0x76593b,0,3,0,.54,7);
     tree.orb(0x578940,0,7.16,0,7.43,7.36,7.52);
    }
   }
   for(const d of [81,100]){
    const u=s+t*(11+1.2*Math.sin(s+d));
    house(site(u,d,t>0?1.13:1.79),11,12.2,d===81?3:2,false);
   }
  }
 }
 // The open loading court connects the port sign to the back street.
 for(const [s,d] of [[2979,33],[2996,39],[3025,42],[3041,31],[3086,36]]){
  const a=site(s,d);
  a.pole(0x694631,0,2.4,0,.43,5.2);
  a.orb(0x4a7e4c,0,5.4,0,6.9,6.25,6.8);
  const row=a.child(-4,.06,0,.31);
  row.box(0x96866f,0,-.28,0,6.4,1.23,10);
  parkedPickup(row.child(0,.33,-1,.18),0x4283a9);
 }
 const turn=site(3013,lane(3013));
 link(k,onRoad(k,3013,14,.04).p,turn.p,7.5,0x848282,1.5);
 for(const [s,roof] of [[2961,0xa84e39],[3064,0x207777],[3419,0x3e6a80],[3516,0xaf4937]]){
  const yard=site(s,31,Math.PI/2);
  yard.p.y=sample(s).y;
  yard.box(0xb5a995,0,-1.56,0,27,3.28,23);
  yard.box(0xe9cc9c,0,3.14,-4,23,6.3,12);
  yard.box(roof,0,6.72,-2,25,.42,18,0,.077);
  for(const x of [-8,0,8]){
   yard.box(0x345569,x,2.56,2,6.9,4.91,.23);
   yard.pole(0xfdf1cc,x+3.65,3.12,6,.26,6.24);
  }
  vehicle(yard.child(-6,.1,8,1.4),'van',0x518696);
  for(let i=0;i<8;i++)yard.box(i%3?0x3c9ca4:0xffb954,3+i%4*1.42,.54+.9*Math.floor(i/4),6.71,1.29,.9,1.58);
 }
}
export function settlements(far:Kit,local:Kit,art?:Kit){
 street(local,art);
 // Inland residential blocks stay behind the interrupted shop frontages.
 const fronts=[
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
  }
 }
 for(let j=0;j<3;j++){
  const start=[6790,7630,11320][j];
  for(let u=0;u<163;u+=3.4+rand()*4.3){
   if((u>32&&u<47)||(u>107&&u<122))continue;
   const s=start+u;
   for(let layer=0;layer<5;layer++)for(let m=0;m<5;m++){
    // Keep the retaining wall outside the same swept rim as the guardrail.
    const at=s+m*.75+layer%2*.32;
    onRoad(local,at,-Math.max(13.45,rim(at,-1)+1.45)).box([0x786957,0x95846f,0xa08d78,0x9a826a][(m+layer)%4],0,.12+layer*.35,0,.78,.33,.69+rand()*.13,rand()*.16);
   }
  }
 }
 let previous:Kit|undefined,lastLamp=-Infinity;
 for(let s=115;s<3720;s+=41+rand()*17){
  const k=onRoad(local,s,s>465&&s<2100?23.55:15.35);
  if(s>1350&&s<1820||s>800&&s<1000||s>2430&&s<2590||s>653&&s<732||s>1310&&s<1400||s>2930&&s<3040){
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
  if(s-lastLamp>=72){
   k.box(iron,-2.15,8.69,0,4.47,.11,.16,0,0,-.13);k.box(pale,-4.31,8.99,0,1.34,.21,.56);
   lastLamp=s;
  }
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
   if(s>=11600&&s<15290&&d<92||s>17600&&s<18050&&near.side>0&&d<54)continue;
   if(s>5890&&s<6735&&near.side>0&&d<122||s>8950&&s<9730&&near.side>0&&d<96||s>4110&&s<4670&&d<100||s<0||d<20+rand()*19||creekSide<42||s<3850||s>14700&&s<17650||s>21200||s>10850&&s<12100&&near.side>0)continue;
   if(Math.abs(b-creek(a))<waterWidth(a)+7||s>18800&&d<44)continue;
   const y=land(a,b,near);if(y<5)continue;
   tree(new Kit(local.write,new Vector3(a,y-1.1,-b),rand()*6),7+rand()*11,s>12000&&s<14700||s>8100&&s<10500?1:0);
  }
 }
 for(let j=0;j<140;j++){
  const s=rand()*2990,k=onRoad(local,s,-20-rand()*14);
  if(s<130||s>1550&&s<2210||Math.abs(s-2538)<62||rand()<.36)continue;
  k.p.y=land(k.p.x,-k.p.z);
  const h=8+rand()*6;
  if(s<2378)tree(k,h,2);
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
    if(at.dist<rim(at.s,Math.sign(at.side))+4.6||at.s>11600&&at.s<14900&&at.dist<100)continue;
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
