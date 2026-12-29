import * as T from 'three';
import {Press,ink,silver,ivory,glass,amber,steel,black,type XYZ} from './haiching-body';
import {destination,line,shop,plate,service,shuttlePlate,backWindow,sideWindows,tailStack,hub} from './day-signs';
import {passengerCabin} from './bus-cabin';

const pi=Math.PI,cream=0xfff1c9,sea=0x087f80,deep=0x0a4352,coral=0xf34d2f,sun=0xffb52a;
const circle=new T.CylinderGeometry(1,1,1,18).rotateZ(pi/2);
const hole=new T.CircleGeometry(1,6).rotateY(pi/2);
const disk=new T.CylinderGeometry(1,1,1,12);
const oval=new T.SphereGeometry(.5,12,7);
const lens=0xef231d;
const busPaint=(route:number)=>route===1?0xc35325:sea;
const busSkirt=(route:number)=>route===1?0x722935:deep;
const vanPaint=(fish:boolean)=>fish?0x0b7888:0xb13825;
const vanBody=(fish:boolean)=>fish?0xfffbec:0xfff2ce;
function wheels(p:Press,half:number,r:number,front:number,back:number){
 for(const t of [-1,1])for(const z of [front,back]){
  const ring=(c:number,x:number,size:number,width:number,f=0)=>
   p.add(circle,c,f,[t*(half+x),r,z],[width,r*size,r*size]);
  ring(0x0e1620,-.053,1.039,.121);
  ring(black,-.044,1,.142);
  ring(0x151921,-.026,.926,.142);
  ring(silver,.044,.641,.035,1);
  ring(steel,.061,.514,.012);
  ring(silver,.072,.283,.037,1);
  for(let i=0;i<8;i++){
   const a=i*pi/4;
   p.add(hole,ink,0,[t*(half+.069),r+r*.395*Math.sin(a),z+r*.395*Math.cos(a)],[1,r*.078,r*.078],[0,t<0?pi:0,0]);
  }
  p.box(black,t*(half-.12),.226,z+r*1.16,.213,.334,.045);
 }
}
function tail(p:Press,t:number,x:number,y:number,z:number,w:number){
 p.box(ink,t*x,y,z,w,.783*w*4,.045,0,.02);
 for(const [i,c] of [lens,0xae120d,amber,ivory].entries()){
  const h=y+(.99-i*.66)*w;
  p.box(c,t*x,h,z+.027,w*.836,.548*w,.021,i===3?0:3);
  p.box(i===3?silver:0xff9676,t*x,h+w*.159,z+.041,w*.72,.071*w,.006,3);
 }
}

// 潮聲 62. Rear engine, split passenger doors and a low floor between axles.
export function localBus(route:number,atBay=false){
 const p=new Press(),box=p.box.bind(p),colour=busPaint(route);
 const skirt=busSkirt(route);
 box(ink,0,.427,0,2.29,.336,10.24,0,.11);
 box(cream,0,.906,0,2.462,1.171,10.28,1,.073);
 box(colour,0,.774,0,2.477,1.013,10.31,1,.102);
 box(skirt,0,.421,0,2.491,.314,10.346,1,.075);
 // The cab remains closed. Leave actual apertures between the window posts.
 box(ink,0,2.16,-4.337,2.48,1.388,1.672,0,.079);
 box(ink,0,1.492,0,2.48,.072,10.22);
 box(ink,0,2.786,0,2.48,.148,10.22);
 box(ink,0,1.554,4.995,2.08,.126,.23);
 box(ink,0,2.555,4.995,2.08,.41,.23);
 passengerCabin(p,route);
 box(cream,0,2.998,0,2.47,.266,10.325,1,.121);
 // Roof condenser and vents, visible in the chase camera on descents.
 box(0xe6e6d6,0,3.17,.16,1.78,.234,4.5,1,.087);
 for(const z of [-1.09,.17,1.44]){
  p.add(disk,steel,0,[0,3.283,z],[.481,.025,.481]);
  for(let j=-3;j<=3;j++)box(ink,0,3.303,z+j*.111,.83-Math.abs(j)*.075,.013,.063);
 }
 for(const t of [-1,1]){
  const yaw=pi*t/2;
  const edge=(c:number,y:number,z:number,h:number,d:number,x=1.244,f=0)=>box(c,t*x,y,z,.017,h,d,f);
  for(let i=0;i<7;i++){
   const z=-4.195+i*1.395;
   if(t===1&&(i===0||i===3)){
    edge(ink,1.618,z,2.46,1.348,1.25);
    for(const sign of [-1,1]){
     edge(glass,1.71,z+sign*(atBay?.58:.31),2.034,atBay?.15:.55,1.267,2);
     edge(amber,1.42,z+sign*(atBay?.48:.11),atBay?1.6:.61,.024,1.278);
    }
    if(atBay){
     edge(0xffe7ac,2.655,z,.079,1.17,1.273,3);
     box(steel,1.347,.358,z,.23,.076,1.13);
     edge(sun,.38,z,.038,1.13,1.464,3);
    }
    edge(sun,.415,z,.056,1.33,1.267);
    continue;
   }
   if(i===0)edge(glass,2.12,z,1.203,1.278,1.247,2);
   else box(ink,t*1.201,2.12,z-.6975,.094,1.192,.084);
   edge(black,2.506,z,.034,1.321,1.249);
   edge(black,2.62,z,.2,.04,1.249);
  }
  box(ink,t*1.133,2.16,4.976,.214,1.388,.292);
  edge(ink,2.848,0,.06,10.078);
  edge(skirt,1.456,0,.053,10.093);
  for(const [z,d] of (t>0?[[-2.11,2.78],[2.82,4.24]]:[[0,10.06]])){
   edge(sun,1.263,z,.092,d,1.25);
   edge(coral,1.187,z,.048,d,1.25);
  }
  p.mark(line,[t*1.262,.937,t===1?1.615:-.74],1.83,.487,yaw);
  p.mark(destination(route),[t*1.27,2.284,-2.805],1.286,.344,yaw,3);
  for(const z of [-4.63,-2.45,2.5,4.67])edge(amber,.563,z,.058,.146,1.264,3);
  for(let i=0;i<6;i++)edge(skirt,.732+i*.063,4.397,.031,.934,1.262);
  // Long-arm mirrors and rear marker lamps.
  p.bar(ink,[t*1.038,2.79,-5.07],[t*1.39,2.75,-5.224],.058);
  box(black,t*1.39,2.491,-5.21,.177,.534,.149,0,.049);
  box(glass,t*1.39,2.491,-5.13,.142,.466,.021,2);
  tail(p,t,1.034,.947,5.168,.219);
  box(lens,t*.959,2.998,5.16,.236,.064,.022,3);
  box(amber,t*.959,2.998,-5.16,.236,.064,.022,3);
  box(ink,t*.896,.828,-5.15,.5,.264,.074);
  box(ivory,t*.839,.842,-5.19,.307,.14,.036,3);
  box(amber,t*1.049,.842,-5.19,.082,.14,.036,3);
  p.bar(black,[t*.83,1.482,-5.2],[t*.29,1.822,-5.2],.032);
  box(ink,t*.312,1.824,-5.2,.635,.029,.022);
 }
 for(const end of [-1,1]){
  if(end<0)box(ink,0,1.972,-5.138,2.203,1.786,.068,0,.034);
  else{
   box(ink,0,1.35,5.138,2.203,.538,.068);
   box(ink,0,2.605,5.138,2.203,.51,.068);
   for(const t of [-1,1])box(ink,t*1.071,1.984,5.138,.085,.733,.068);
  }
  p.mark(destination(route),[0,2.596,end*5.181],1.864,.422,end<0?pi:0,3);
  box(silver,0,.474,end*5.177,2.27,.034,.028,1);
  p.mark(atBay?shuttlePlate:plate(route),[0,.519,end*5.203],.567,.187,end<0?pi:0);
 }
 box(glass,0,1.834,-5.176,2.13,1.021,.019,2);
 box(lens,0,2.33,5.19,.527,.04,.02,3);
 p.mark(line,[0,1.337,5.181],1.676,.455);
 for(let i=0;i<6;i++)box(skirt,0,.72+i*.056,5.167,1.591,.031,.026);
 box(ink,0,.326,5.159,2.25,.074,.052);
 for(const t of [-1,1])box(lens,t*.89,.374,5.192,.249,.044,.017,3);
 wheels(p,1.231,.483,-3.09,3.015);
 return p.finish();
}

// 海勤 1800. A short nose, tall insulated box, stamped rear doors and
// colour-coded rub strip. Fish vans have a compressor over the cab.
export function courier(fish:boolean){
 const p=new Press(),box=p.box.bind(p);
 const colour=vanPaint(fish),base=vanBody(fish),edge=fish?deep:0x632734;
 box(black,0,.364,0,1.68,.263,4.418,0,.08);
 box(base,0,.737,0,1.868,.843,4.49,1,.094);
 box(base,0,1.436,.828,1.864,1.505,2.876,1,.102);
 box(base,0,1.983,-.942,1.81,.213,1.288,1,.093);
 box(ink,0,1.083,-1.866,1.821,.121,.594);
 box(black,0,.381,0,1.913,.235,4.574,0,.071);
 box(colour,0,.591,0,1.891,.19,4.515,1,.06);
 // Sloping cab glass between two body-colour A pillars.
 p.face(glass,[[-.83,1.104,-2.118],[.83,1.104,-2.118],[.801,1.932,-1.508],[-.801,1.932,-1.508]],[0,1,-1],2);
 box(ink,0,.899,-2.254,.831,.37,.036);
 for(let i=0;i<3;i++)box(silver,0,.799+i*.089,-2.283,.798,.029,.021,1);
 box(ink,0,1.393,2.264,1.618,1.446,.016);
 for(const t of [-1,1]){
  const side:XYZ=[t,0,0],yaw=t*pi/2;
  p.bar(base,[.87*t,1.085,-2.096],[.834*t,1.96,-1.482],.091,1);
  p.bar(ink,[.75*t,1.122,-2.132],[.291*t,1.26,-2.038],.028);
  box(base,t*.871,1.526,-.473,.116,.899,.296,1);
  p.face(glass,[[t*.887,1.121,-2.032],[t*.886,1.12,-.586],[t*.883,1.912,-.586],[t*.845,1.911,-1.474]],side,2);
  box(ink,t*.909,1.096,-1.371,.047,.054,1.364);
  box(ink,t*.952,1.294,-1.742,.234,.066,.093);
  box(black,t*1.049,1.398,-1.742,.176,.279,.127,0,.044);
  box(glass,t*1.049,1.405,-1.676,.141,.233,.014,2);
  box(ink,t*.938,.956,-.627,.031,.056,.192);
  box(ink,t*.937,.861,-.431,.02,.563,.014);
  box(ink,t*.943,.721,.772,.021,.041,2.621);
  box(colour,t*.936,1.382,.839,.014,.974,2.563);
  p.mark(shop(fish),[t*.946,1.382,.839],2.493,.902,yaw);
  box(amber,t*.946,.782,-1.955,.016,.058,.115,3);
  box(ink,t*.639,.922,-2.242,.445,.244,.047);
  box(ivory,t*.594,.946,-2.274,.31,.127,.024,3);
  box(amber,t*.804,.913,-2.279,.083,.153,.026,3);
  box(base,t*.405,1.387,2.277,.784,1.411,.035,1);
  box(edge,t*.404,1.891,2.305,.681,.194,.026);
  box(glass,t*.404,1.89,2.326,.635,.14,.019,2);
  for(const y of [.844,1.767]){
   box(steel,t*.768,y,2.306,.166,.046,.046);
   box(silver,t*.821,y,2.33,.042,.104,.036);
  }
  tail(p,t,.828,1.231,2.302,.174);
  box(lens,t*.682,.388,2.289,.201,.038,.014,3);
  box(ink,t*.18,.918,2.305,.156,.05,.035);
 }
 // Wide paired door print. Preserve the centre rubber seal.
 p.mark(shop(fish),[0,1.42,2.308],1.381,.544);
 box(ink,0,1.587,2.315,.017,.997,.013);
 if(fish){
  p.mark(service,[0,.957,2.328],.786,.163);
  box(base,0,2.185,-.857,1.354,.307,1.068,1,.084);
  for(let i=0;i<4;i++)box(steel,0,2.184+i*.038,-1.394,1.091,.021,.024);
  for(const x of [-.326,.326]){
   p.add(disk,ink,0,[x,2.34,-.836],[.254,.009,.254]);
   for(let i=-2;i<=2;i++)box(silver,x,2.349,-.836+i*.087,.361,.013,.021);
  }
 }else{
  for(let i=-1;i<=1;i++)box(0xefdaae,i*.454,2.189,.79,.124,.026,2.6);
 }
 box(lens,0,2.113,2.28,.431,.053,.024,3);
 box(ink,0,.645,2.283,.537,.195,.041);
 p.mark(plate(fish?4:5),[0,.645,2.307],.483,.146);
 wheels(p,.934,.337,-1.439,1.472);
 return p.finish();
}

// 小滿 125. The step-through leaves the rider's shins exposed. Wheel
// centres, saddle and grips use the same anchors as the original rider.
export function cityScooter(){
 const p=new Press(),box=p.box.bind(p),paint=0xffffff;
 for(const z of [-.61,.58]){
  p.add(circle,ink,0,[0,.258,z],[.133,.258,.258]);
  p.add(circle,silver,1,[0,.258,z],[.146,.161,.161]);
  p.add(circle,black,0,[0,.258,z],[.15,.128,.128]);
  for(let j=0;j<3;j++)box(steel,0,.258,z,.156,.278,.025,1,0,[pi*j/3,0,0]);
  p.add(circle,silver,1,[0,.258,z],[.193,.057,.057]);
 }
 for(const t of [-1,1]){
  p.bar(steel,[t*.093,.253,-.621],[t*.09,.755,-.482],.048,1);
  p.bar(ink,[t*.14,.259,.622],[t*.14,.666,.478],.064);
  for(let i=0;i<5;i++)box(coral,t*.14,.344+i*.039,.59-i*.014,.072,.014,.078);
  p.bar(ink,[t*.197,1.011,-.485],[t*.362,1.255,-.422],.023);
  p.add(oval,ink,0,[t*.367,1.251,-.413],[.179,.102,.066],[0,0,t*.163]);
  p.add(oval,0x889ea5,1,[t*.367,1.251,-.396],[.148,.08,.049]);
  p.bar(silver,[t*.194,.811,.503],[t*.197,.864,.783],.032,1);
  box(amber,t*.186,.704,.734,.081,.067,.047,3);
  p.bar(silver,[t*.239,.628,.314],[t*.224,.717,.642],.023,1);
 }
 box(paint,0,.329,-.112,.406,.107,.737,1,.052);
 box(black,0,.398,-.081,.373,.046,.519);
 p.add(oval,paint,1,[0,.495,-.639],[.233,.162,.512]);
 p.add(oval,paint,1,[0,.667,-.51],[.535,.669,.347],[.163,0,0]);
 box(ink,0,.995,-.476,.676,.055,.065);
 p.add(oval,paint,1,[0,1,-.501],[.545,.233,.335]);
 p.add(oval,ivory,3,[0,1.01,-.633],[.318,.143,.088]);
 p.add(oval,black,0,[0,.636,.09],[.39,.422,.286]);
 p.add(oval,paint,1,[0,.646,.381],[.549,.389,.899]);
 box(ink,0,.833,.296,.452,.122,.752,0,.058);
 box(silver,0,.872,.777,.433,.033,.048,1);
 box(ink,0,.477,.756,.198,.435,.077,0,0,[-.17,0,0]);
 box(0x6a1426,0,.705,.76,.368,.133,.099,0,.042);
 box(lens,0,.721,.812,.331,.076,.032,3);
 box(0xff9a74,0,.743,.83,.261,.015,.012,3);
 box(0xcb2834,0,.365,.826,.136,.034,.01,3);
 p.mark(plate(12),[0,.513,.84],.253,.098);
 box(steel,-.149,.273,.333,.163,.196,.624,0,.07);
 box(ink,.193,.339,.514,.145,.143,.639,0,.066,[-.147,0,0]);
 box(silver,.263,.351,.55,.032,.085,.458,1,0,[-.147,0,0]);
 return p.finish();
}

// At the LOD boundary the few pixels of a route board or a delivery logo
// matter more than the hidden faces of stacked boxes. Keep the same atlas,
// finish ids, belt lines and axle positions in one opaque draw.
class Outline extends Press {
 end(c:number,z:number,x:number,y:number,w:number,h:number,f=0,facing=Math.sign(z)){
  const a=x-w/2,b=x+w/2;
  this.face(c,[[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z]],[0,0,facing],f);
 }
 side(c:number,x:number,y:number,a:number,b:number,h:number,f=0){
  this.face(c,[[x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a]],[Math.sign(x),0,0],f);
 }
 belt(c:number,x:number,z:number,lo:number,hi:number,f=0){
  for(const t of [-1,1]){
   this.end(c,t*z,0,lo,x*2,hi-lo,f);
   this.side(c,t*x,lo,-z,z,hi-lo,f);
  }
 }
 tyres(x:number,r:number,front:number,rear:number){
  // Keep the shaded gap between the rear tyres dark without a shadow pass.
  this.end(0x303c4b,rear+r,0,.04,x*1.86,.225);
  for(const t of [-1,1]){
   this.end(ink,front-r,t*(x-.09),0,.22,r);
   this.end(ink,rear+r,t*(x-.09),0,.22,r);
   for(const z of [front,rear])this.mark(hub,[t*(x+.04),r,z],r*1.72,r*2,t*pi/2);
  }
 }
}

export function busOutline(route:number){
 const p=new Outline(),skirt=busSkirt(route);
 p.tyres(1.231,.483,-3.09,3.015);
 p.belt(skirt,1.24,5.16,.264,.578,1);
 p.belt(busPaint(route),1.24,5.16,.578,1.28,1);
 p.belt(ink,1.24,5.16,1.28,2.865);
 p.belt(cream,1.24,5.16,2.865,3.131,1);
 p.face(cream,[[-1.24,3.131,-5.16],[1.24,3.131,-5.16],[1.24,3.131,5.16],[-1.24,3.131,5.16]],[0,1,0],1);
 p.box(0xe6e6d6,0,3.17,.16,1.78,.234,4.5,1);
 p.end(glass,-5.18,0,1.323,2.13,1.021,2);
 p.mark(backWindow,[0,1.984,5.18],2.056,.733,0,4);
 p.end(route===1?0x9b3e2d:0x096069,5.18,0,.707,1.591,.312,1);
 p.end(ink,5.18,0,.289,2.25,.074);
 p.mark(line,[0,1.337,5.19],1.676,.455);
 p.mark(plate(route),[0,.519,5.203],.567,.187);
 for(const t of [-1,1]){
  p.mark(destination(route),[0,2.596,t*5.181],1.864,.422,t<0?pi:0,3);
  p.end(black,-5.21,t*1.39,2.224,.177,.534);
  p.end(glass,-5.13,t*1.39,2.224,.177,.534,2,1);
  p.mark(tailStack,[t*1.034,.947,5.19],.219,.686,0,3);
  p.end(lens,5.18,t*.959,2.966,.236,.064,3);
  p.end(ivory,-5.19,t*.839,.772,.307,.14,3);
  p.mark(sideWindows,[t*1.25,2.12,0],9.72,1.188,t*pi/2,4);
  p.side(sun,t*1.25,1.217,-5.046,5.046,.092);
  p.mark(line,[t*1.262,.937,t===1?1.615:-.74],1.83,.487,t*pi/2);
  p.mark(destination(route),[t*1.27,2.284,-2.805],1.286,.344,t*pi/2,3);
 }
 for(const z of [-4.195,-.01])p.side(glass,1.267,.415,z-.66,z+.66,2.32,2);
 return p.finish();
}

export function vanOutline(fish:boolean){
 const p=new Outline(),base=vanBody(fish);
 p.tyres(.934,.337,-1.439,1.472);
 p.belt(black,.946,2.28,.264,.496);
 p.belt(vanPaint(fish),.946,2.28,.496,.686,1);
 p.belt(base,.946,2.28,.686,1.15,1);
 p.box(base,0,1.665,.828,1.864,1.05,2.876,1);
 p.box(base,0,1.983,-.942,1.81,.213,1.288,1);
 if(fish)p.box(base,0,2.185,-.857,1.354,.307,1.068,1);
 p.face(glass,[[-.87,1.15,-2.12],[.87,1.15,-2.12],[.87,1.94,-1.508],[-.87,1.94,-1.508]],[0,1,-1],2);
 p.face(base,[[-.946,1.15,-2.28],[.946,1.15,-2.28],[.946,1.15,-2.11],[-.946,1.15,-2.11]],[0,1,0],1);
 p.end(ink,-2.29,0,.714,.831,.37);
 p.mark(shop(fish),[0,1.42,2.308],1.381,.544);
 p.end(ink,2.32,0,.91,.032,1.19);
 p.end(ink,2.32,0,.546,.537,.195);
 p.mark(plate(fish?4:5),[0,.645,2.33],.483,.146);
 p.end(lens,2.29,0,2.087,.431,.053,3);
 if(fish)p.mark(service,[0,.957,2.328],.786,.163);
 for(const t of [-1,1]){
  const x=t*.87;
  p.face(glass,[[x,1.15,-2.12],[x,1.15,-.586],[x,1.94,-.586],[x,1.94,-1.508]],[t,0,0],2);
  p.mark(shop(fish),[t*.956,1.382,.839],2.493,.902,t*pi/2);
  p.end(ink,2.326,t*.404,1.794,.681,.194);
  p.mark(tailStack,[t*.828,1.231,2.331],.174,.545,0,3);
  p.end(lens,2.29,t*.682,.369,.201,.038,3);
  p.end(ivory,-2.3,t*.594,.883,.31,.127,3);
 }
 return p.finish();
}

export function scooterOutline(paint:number){
 const p=new Outline();
 p.box(ink,0,.258,0,.133,.516,1.676);
 p.box(paint,0,.663,.381,.477,.307,.82,1);
 p.box(paint,0,.694,-.52,.48,.673,.287,1);
 p.end(0x6a1426,.8,0,.639,.385,.133);
 p.end(lens,.812,0,.683,.331,.076,3);
 p.end(ivory,-.68,0,.939,.318,.143,3);
 p.mark(plate(12),[0,.513,.86],.253,.098);
 p.end(ink,.79,0,.265,.197,.173);
 p.end(steel,.827,.201,.272,.156,.149);
 return p.finish();
}
