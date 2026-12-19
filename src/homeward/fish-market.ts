import {Vector3} from 'three';
import {Kit,onRoad,type Label} from './kit';
import type {MarketSigns} from './market-signs';

const ivory=0xfff2d0,blue=0x09677c,deep=0x123849,shade=0x112637,steel=0x558595,
 sea=0x0d9698,red=0xe84322,gold=0xffaf29,ice=0xc2e9e8,brick=0xa33420;
const glow=(k:Kit,x:number,y:number,z:number,w:number,h:number,d:number)=>
 k.shape(5,0xffdda3,x,y,z,w,h,d);

// Profile of the folded metal roof. High edges face the approach like
// filling sails. The old shed remains below as the roof of the work floor.
export function marketRoof(hall:Kit){
 for(let i=0;i<3;i++){
  const a=hall.child(-22.4+i*22.4,0,0);
  for(const [x,y,x1,y1] of [[-11.2,10.99,-4.6,11.24],[-4.6,11.24,1.2,12.17],[1.2,12.17,6.4,13.97],[6.4,13.97,11.2,10.99]]){
   const pitch=Math.atan2(y1-y,x1-x),length=Math.hypot(y1-y,x1-x)+.1;
   a.box(i===1?sea:blue,(x+x1)/2,(y+y1)/2,0,length,.43,27.9,0,0,pitch);
   a.box(ivory,(x+x1)/2,(y+y1)/2,14,length,.484,.33,0,0,pitch);
   a.box(sea,(x+x1)/2,(y+y1)/2-.32,13.89,length,.164,.19,0,0,pitch);
  }
  for(let j=-5;j<=5;j++){
   const x=j*1.94,h=x<0?.61+.105*(x+10):Math.min(1.66+x*.32,3.66-(x-6)*.59);
   a.box(deep,x,10.34+h/2,12.82,1.95,h,.28);
   a.box(steel,x,10.4+h/2,13,1.73,h-.22,.055);
   a.box(ivory,x-.88,10.4+h/2,13.1,.09,h,.16);
  }
 }
 hall.box(deep,0,9.98,13.02,67.35,.87,.36);
 hall.box(red,0,10.46,13.18,67.48,.19,.22);
 hall.box(blue,0,8.78,12.92,67.4,1.98,.42);
 hall.box(ivory,0,7.78,13.05,67.52,.23,.33);
 for(const side of [-1,1])for(let j=0;j<4;j++)
  hall.box(j%2?sea:deep,side*22.57,8.15+j*.406,13.16,21.96,.209,.11);
}

// The sign, the clock and the full-depth glazed entries sit in front of
// the old gable. Its cross street stays open to the sea.
export function marketGate(front:Kit,sign:Kit,art:MarketSigns){
 front.box(deep,0,7.49,.7,25.7,6.44,.59);
 for(let j=-6;j<=6;j++){
  const x=j*1.93;
  front.box(j%2?0x347689:0x246279,x,6.68,1.04,1.78,3.76,.12);
  front.box(ivory,x-.91,6.54,1.12,.091,4.5,.161);
 }
 for(const x of [-11.89,-5.96,0,5.96,11.89]){
  front.box(ivory,x,4.68,1.11,.52,9.21,.71);
  front.box(sea,x,1.12,1.14,.63,2.14,.81);
  front.beam(ivory,front.at(x,5.04,1.25),front.at(x,8.03,3.26),.265);
 }
 for(const x of [-8.93,-2.98,2.98,8.93]){
  front.box(shade,x,2.45,1.05,5.57,4.37,.21);
  for(const t of [-1,1])front.box(steel,x+t*1.36,2.21,1.19,2.57,3.73,.14);
 }
 front.box(blue,0,7.98,2.15,26.81,.41,3.97);
 front.box(red,0,7.96,4.16,26.9,.26,.18);
 front.box(ivory,0,7.76,4.15,26.87,.14,.14);
 front.box(shade,-8.83,6.33,1.29,5.47,2.67,.36);
 art.put(front,art.clock,-8.83,6.33,1.49,5.16,2.44);
 sign.box(deep,0,0,0,26.9,5.43,.68);
 sign.box(ivory,0,.09,.098,26.98,5.12,.6);
 sign.box(0x0d5468,0,.09,.23,26.69,4.85,.46);
 sign.box(red,0,-2.66,.01,27,.25,.71);
 sign.sign('白帆漁港',0x0d5468,0,.08,.494,19.34,4.63);
 art.put(sign,art.logo,-11.39,.086,.49,3.56,3.56);
 art.put(sign,art.badge,11.36,.086,.49,2.82,3.53);
 for(const t of [-1,1])sign.box(gold,t*9.84,.08,.5,.088,3.71,.085);
 for(const x of [-10,-5,0,5,10]){
  sign.box(deep,x,2.94,.67,.11,.11,1.31);
  sign.box(deep,x,2.87,1.29,.95,.23,.41);
  glow(sign,x,2.719,1.29,.84,.076,.36);
 }
}

function bin(k:Kit,c:number,x:number,y:number,z:number){
 k.box(c,x,y+.26,z,1.16,.51,.88);
 k.box(c===ivory?ice:deep,x,y+.52,z,1.19,.064,.92);
 k.box(deep,x,y+.37,z+.45,.31,.076,.03);
}

function coldStore(k:Kit,art:MarketSigns){
 // The low building at the junction shares the mark of the delivery van.
 const yard=onRoad(k,3419,31,0,Math.PI/2);
 const wall=yard.child(11.54,0,-4,-Math.PI/2);
 wall.box(deep,0,3.27,.06,12.19,6.36,.15);
 wall.box(sea,0,.48,.16,12.13,.79,.12);
 art.put(wall,art.mural,0,3.46,.154,11.66,5.54);
 for(const x of [-5.97,5.97])wall.box(ivory,x,3.26,.28,.23,6.27,.31);
 wall.box(red,0,6.43,.26,12.62,.21,.52);
 for(const x of [-4,0,4]){
  wall.box(deep,x,6.35,.69,.085,.076,.93);
  wall.box(blue,x,6.29,1.13,.92,.19,.33);
  glow(wall,x,6.16,1.13,.81,.072,.29);
 }
 yard.box(deep,0,5.59,6.9,24.94,1.48,.33);
 yard.box(red,-6.44,5.76,7.12,11.94,.13,.036);
 vendor(yard.child(1.27,.092,8.42,1.25),blue,red,true);
 yard.box(ice,0,6.32,7.13,25,.24,.39);
 yard.box(red,0,4.85,7.08,25,.15,.19);
 art.put(yard,art.dispatch,5.3,5.61,7.092,6.32,1.34);
 for(const x of [-8,0,8]){
  yard.box(shade,x,2.49,2.18,7.14,4.9,.21);
  for(let i=0;i<(x<0?4:11);i++)yard.box(steel,x,4.81-i*.21,2.37,6.87,.196,.15);
  for(const t of [-1,1]){
   yard.box(sea,x+t*3.76,2.4,5.94,.41,4.82,.42);
   for(let j=0;j<3;j++)yard.box(gold,x+t*3.76,.36+j*.433,5.94,.43,.185,.44);
  }
  glow(yard,x,4.59,6.01,3.6,.092,.18);
 }
 for(let i=0;i<3;i++)for(let j=0;j<=i;j++)bin(yard,j===1?blue:ivory,-2.59+1.23*i,.1+j*.57,7.6);
}

function lanterns(k:Kit,x:number,n:number,y:number,z:number){
 const start=x-(n-1)*.71;
 k.box(deep,x,y+.79,z,n*1.43,.083,.09);
 for(let i=0;i<n;i++){
  const local=start+i*1.42;
  k.box(deep,local,y+.55,z,.038,.47,.038);
  k.orb(i%3===1?gold:red,local,y,z,.79,1.014,.79);
  for(const t of [-1,1])k.pole(shade,local,y+t*.458,z,.381,.12);
  k.pole(red,local,y-.658,z,.079,.29);
 }
}

// Staff stay within the bays. A stack of foam trays is being moved from
// the first auction lots to the loading doors, away from the through road.
function vendor(k:Kit,apron:number,cap:number,carry=false){
 const skin=0xd79366;
 k.box(shade,0,.018,0,.53,.034,.49);
 for(const t of [-1,1]){
  const foot=k.at(t*.122,.067,t*.072);
  k.beam(0x2c485a,foot,k.at(t*.112,.852,0),.158);
  k.box(0x203034,t*.122,.108,t*.072+.053,.176,.207,.31);
  k.box(gold,t*.122,.221,t*.072,.173,.057,.18);
  k.beam(ivory,k.at(t*.189,1.334,.078),k.at(t*.277,1.091,.212),.143);
  k.beam(skin,k.at(t*.277,1.091,.212),k.at(t*.254,1.13,.422),.103);
 }
 k.box(ivory,0,1.121,.048,.46,.558,.326,0,.122);
 k.box(apron,0,.958,.224,.433,.69,.075);
 k.box(ice,0,1.18,.267,.154,.053,.019);
 k.orb(skin,0,1.562,.122,.345,.383,.324);
 k.orb(shade,0,1.602,.065,.359,.346,.288);
 k.pole(cap,0,1.746,.098,.425,.167);
 k.box(cap,0,1.691,.29,.376,.056,.251);
 if(carry){
  k.box(ice,0,1.173,.536,.83,.305,.474);
  k.box(ivory,0,1.347,.536,.88,.073,.527);
  k.box(sea,0,1.193,.78,.49,.068,.028);
 }
}

function stand(k:Kit,id:number,art:MarketSigns){
 const colour=[sea,brick,blue,sea,brick,blue][id];
 const rail=k.child(2.83,0,2.03,-1.14);
 // Enamel blade signs read in sequence on the drive past the stalls.
 rail.box(deep,0,4.13,0,3.56,.967,.157);
 rail.box(deep,0,3.41,0,.106,.891,.11);
 art.put(rail,art.bay(id),0,4.13,.09,3.45,.786);
 for(const t of [-1,1]){
  k.box(steel,t*2.98,1.71,1.55,.113,3.32,.128);
  k.beam(deep,k.at(t*2.98,2.38,1.54),k.at(t*2.98,3.24,2.62),.068);
 }
 for(let j=-5;j<=5;j++){
  const x=j*.604,c=j%3===0?ivory:colour;
  k.box(c,x,3.624,.81,.605,.082,4.28,0,.234);
  k.box(c,x,2.988,2.885,.605,.342,.086);
 }
 k.box(shade,0,3.095,2.836,6.67,.098,.11);
 k.box(deep,0,.525,1.03,5.77,1.042,1.42);
 k.box(colour,0,.576,1.75,5.71,.676,.06);
 k.box(ivory,0,.94,1.79,5.81,.063,.07);
 k.box(steel,0,1.034,1.08,5.96,.122,1.64);
 const hot=id===2||id===4;
 vendor(k.child(id%2?.57:-.58,.012,-.04,.63),colour,id%2?gold:ivory);
 for(const t of [-1,1])k.box(ice,t*1.53,.57,1.798,2.32,.054,.029);
 art.put(k,art.logo,0,.548,1.796,.52,.52);
 if(id===0||id===3){
  // Red dial scale with a wide weighing pan.
  k.box(red,1.126,1.317,1.47,.515,.435,.417);
  k.shape(1,ivory,1.126,1.344,1.692,.341,.044,.341,0,Math.PI/2);
  k.box(red,1.151,1.378,1.727,.021,.161,.018,0,0,-.56);
  k.box(steel,1.126,1.594,1.47,.753,.102,.48);
 }
 for(const x of [-1.88,0,1.88]){
  glow(k,x,2.807,1.34,.54,.09,.32);
  k.pole(deep,x,3.214,1.34,.035,.81);
  k.cone(red,x,2.978,1.34,.701,.301,.701);
  if(hot){
   k.pole(steel,x,1.285,1.02,.809,.424);
   k.pole(ice,x,1.506,1.02,.88,.069);
   k.box(shade,x,1.584,1.02,.218,.09,.128);
   for(const t of [-1,1])for(let j=0;j<3;j++)k.pole(j%2?blue:ivory,x+t*.647,1.185+j*.094,1.38,.334,.123);
   continue;
  }
  k.box(ice,x,1.144,1.14,1.74,.19,1.08);
  k.box(0x66a5ad,x,1.243,1.14,1.64,.021,.93);
  for(let j=-2;j<=2;j++){
   const col=id===1||id===4?0xfa9774:j%2?0xa6cfcd:steel;
   k.shape(6,col,x+j*.294,1.31,1.11,.24,.165,.688,.178);
   k.box(deep,x+j*.294+.049,1.338,1.39,.067,.056,.074);
  }
 }
}

// Recessed counters below the existing arcade signs. Work in the
// storefront frame to leave the parked scooters and sidewalk clear.
function arcade(k:Kit,labels:Label[],art:MarketSigns){
 const centre=onRoad(k,3230,20).p;
 for(const a of labels){
  if(a.w<5||a.h>1.5||Math.hypot(a.x-centre.x,a.z-centre.z)>140)continue;
  const shop=new Kit(k.write,new Vector3(a.x,a.y,a.z),a.angle);
  const food=a.text==='漁港麵店'||a.text==='海產',fish=a.text==='魚行',cold=a.text==='冰廠';
  if(!food&&!fish&&!cold)continue;
  const colour=cold?blue:fish?sea:brick;
  const t=shop.child(-1,-3.865,-1.42);
  t.box(colour,0,.674,0,2.76,1.29,1.32);
  t.box(ice,0,1.338,0,2.89,.092,1.43);
  t.box(ivory,0,.328,.68,2.77,.071,.044);
  glow(t,0,2.764,-.69,2.39,.064,.091);
  if(food){
   for(const x of [-.85,0,.85]){
    t.pole(steel,x,1.559,.08,.637,.356);
    t.pole(ice,x,1.762,.08,.682,.075);
    t.box(deep,x,1.84,.08,.184,.096,.101);
   }
   t.box(steel,0,2.32,.643,2.8,.083,.081);
   for(const x of [-1.312,1.312])t.box(steel,x,1.862,.643,.061,.92,.061);
  }else{
   art.put(t,art.logo,0,.834,.669,.72,.72);
   for(const x of [-.65,.65])bin(t,cold?ice:ivory,x,1.391,0);
   for(let j=0;j<(cold?3:2);j++)bin(t,j%2?sea:ivory,2.91,.02+j*.562,.31);
  }
 }
}

// The nine bays reuse the authored 7 m column grid and the apron slab.
export function marketStreet(k:Kit,art:MarketSigns,labels:Label[]){
 arcade(k,labels,art);
 coldStore(k,art);
 const hall=onRoad(k,3462,33,0,Math.PI/2);
 hall.box(0x706c62,0,.258,8.41,65,.018,13.92);
 const stalls=[4,3,1,-1,-2,-4];
 for(let i=4;i>=-4;i--){
  const x=i*7,p=hall.child(x,.27,0);
  p.box(shade,0,3.82,1.37,6.96,7.52,.44);
  for(let j=0;j<5;j++)p.box(steel,0,6.69-j*.208,1.67,6.89,.147,.21);
  p.box(blue,3.5,3.89,10.91,.534,7.72,.64);
  p.box(ivory,3.5,1.25,10.91,.59,2.46,.7);
  p.box(deep,0,6.945,11.267,7,1.04,.26);
  p.beam(steel,p.at(3.5,4.62,10.91),p.at(3.5,7.35,13.39),.206);
  p.beam(steel,p.at(3.5,4.62,10.91),p.at(3.5,7.35,7.83),.206);
  glow(p,0,6.67,10.43,4.52,.102,.26);
  const flag=p.child(3.49,5.996,13.75,-.957);
  flag.box(deep,0,.996,0,.086,.69,.086);
  p.box(deep,3.49,7.253,13.236,.112,.149,1.21);
  flag.box(deep,0,0,0,1.479,1.51,.148);
  art.put(flag,art.tag(4-i),0,0,.082,1.392,1.411);
  const id=stalls.indexOf(i);
  if(id>=0){
   stand(p.child(0,0,12.409),id,art);
   lanterns(p,0,5,5.34,12.11);
  }else{
   vendor(p.child(.67,.051,14.19,i===2?1.29:-1.021),sea,gold,true);
   p.box(steel,0,.016,12.5,6.27,.028,5.92);
   for(const t of [-1,1]){
    p.box(gold,t*2.21,.032,12.5,.111,.02,5.96);
    for(let j=0;j<3;j++)bin(p,j===2?ivory:sea,t*2.53,j*.553,13.83);
   }
   for(let j=-2;j<=2;j++)p.box(j%2?blue:ivory,j*1.17,6.03,11.57,1.12,.921,.068);
  }
 }
}
