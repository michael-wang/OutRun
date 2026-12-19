import * as T from 'three';
import {Kit,onRoad,type Label,vehicle} from './kit';
import {railway,stationWalk as crossingAt} from './places';
import {reflectionLayer} from './shower';
import {point,sample} from './route';
import {bayDeck,courtY,pickupAt} from './station-terrace';

// The line and the bus loop sit on the valley floor. An upper entrance spans
// the viaduct and descends to the near corner of the existing station plaza.
const teal=0x205363,oxide=0x317979,iron=0x202b39,cedar=0x914d37,stone=0xc6c0a9,brass=0xd39049;
const lamp=(k:Kit,c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>
 k.shape(5,c,x,y,z,w,h,d);

function passenger(k:Kit,x:number,y:number,z:number,c:number,h:number,d=1){
 const p=k.child(x,y,z,d*.54);
 p.orb(0x453839,.034,h*.912,0,h*.17,h*.184);
 p.orb(c,0,h*.593,0,h*.253,h*.49,h*.182);
 for(const t of [-1,1]){
  p.beam(iron,p.at(0,h*.414,t*.044),p.at(t*d*.134,.074,t*.111),.114);
  p.beam(c,p.at(0,h*.71,t*.123),p.at(-t*d*.142,h*.43,t*.164),.085);
 }
 if(d>0){
  p.beam(iron,p.at(-.14,h*.44,.12),p.at(-.47,.28,.17),.034);
  p.box(0x733831,-.48,.294,.16,.32,.51,.23,0,0,.095);
 }else p.orb(0x59362a,.19,h*.602,0,.28,h*.338,.33);
}

// Copper standing seams, paired upswept eaves, and a clerestory along the crest.
function roof(k:Kit,y:number,width:number,depth:number,lit:boolean){
 for(const t of [-1,1]){
  k.box(teal,0,y,t*depth*.25,width,.42,depth*.535,0,.22*t);
  k.box(oxide,0,y-depth*.051,t*depth*.504,width+.34,.47,.44);
  if(lit)lamp(k,0xffc86b,0,y-depth*.051-.31,t*depth*.467,width-.6,.126,.18);
  for(let x=-width*.5+.42;x<width*.5;x+=2.5){
   k.box(0x548580,x,y+.244,t*depth*.25,.114,.09,depth*.51,0,.22*t);
   k.box(cedar,x,y-depth*.063-.31,t*depth*.43,.21,.19,depth*.235,0,.24*t);
  }
 }
 k.box(brass,0,y+depth*.06+.137,0,width+.39,.31,.48);
}

// Same four o'clock as the valley platform. The upper dial faces the road.
function exitClock(k:Kit){
 k.shape(1,iron,0,0,0,6.14,.56,6.14,0,Math.PI/2);
 k.shape(1,brass,0,0,.26,5.81,.23,5.81,0,Math.PI/2);
 for(let j=-12;j<=12;j++){
  const y=j*.21;
  lamp(k,0xffe6ac,0,y,.41,2*Math.sqrt(6.99-y*y),.218,.101);
 }
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  k.box(iron,Math.sin(a)*2.215,Math.cos(a)*2.215,.51,.132,j%3?.277:.573,.065,0,0,-a);
 }
 k.box(iron,0,.87,.57,.182,2.193,.095);
 k.box(iron,.62,-.31,.58,1.813,.238,.103,0,0,-.464);
 k.shape(1,0xc32d1b,0,0,.652,.361,.13,.361,0,Math.PI/2);
}

function arrivals(k:Kit){
 // Clear the mullions. A family greets a traveller with a roller bag.
 for(const [x,h,d] of [[-18.92,1.7,1],[-17.25,1.84,-1],[-15.18,1.59,-1],[-12.48,1.72,1],
  [-11.68,1.25,-1],[-10.36,1.81,1],[10.08,1.85,-1],[11.71,1.35,1],[12.43,1.72,1],
  [15.27,1.6,-1],[17.37,1.74,-1],[18.63,1.53,1]]){
  const p=k.child(x,9.98,3.295);
  const height=h*1.18,child=h<1.4,coat=child?0xbd4522:iron;
  p.orb(iron,0,height*.905,0,.358,.408,.344);
  p.orb(coat,0,height*.602,0,.558,height*.479,.365);
  if(child)p.box(0xff9f23,d*.039,height*.994,0,.465,.152,.317);
  for(const t of [-1,1]){
   const hand=t===d&&(child||x===10.08||x===-12.48);
   p.beam(iron,p.at(t*.091,height*.404,0),p.at(t*.215,.058,0),.148);
   const elbow=p.at(t*.38,height*(hand?.789:.551),0);
   p.beam(coat,p.at(t*.159,height*.715,0),elbow,.129);
   p.beam(iron,elbow,p.at(t*.477,height*(hand?1.035:.43),0),.104);
  }
  if(!child&&x!==12.43){
   p.beam(iron,p.at(-.43,height*.43,0),p.at(-.598,.48,0),.046);
   p.box(0x573135,-.632,.336,0,.362,.637,.283,0,0,-.16);
  }
 }
 for(const t of [-1,1]){
  k.box(iron,t*14.72,10.4,3.687,11.62,.067,.082);
  for(let j=0;j<6;j++)k.box(iron,t*(9.45+j*2),10.14,3.69,.057,.596,.07);
 }
}

export function concourse(root:Kit){
 const k=onRoad(root,crossingAt);
 // The underside clears the full racing surface and both rails. Both lifts
 // stand on the shoulders of the lower lots, never on the viaduct itself.
 k.box(iron,0,8.89,0,50,1.37,7.7);
 k.box(cedar,0,9.31,0,50,.6,8.16);
 k.box(0x283349,0,11.6,0,49,4.3,5.85);
 for(let j=-12;j<=12;j++){
  const x=j*1.72;
  const pane=[0xe7954b,0xf9b764,0xffd99b,0xf8b877,0xe49b52][(j+15)%5];
  lamp(k,pane,x,11.68,3.01,1.7,3.78,.17);
  k.box(iron,x-.842,11.72,3.19,.109,4.23,.31);
  k.box(oxide,x,12.58,3.18,1.72,.11,.2);
  if(j%3===0)k.box(cedar,x-.856,11.55,3.62,.29,4.58,.5);
  if(j%4===0)k.box(teal,x+.52,11.67,3.22,.063,3.7,.1);
 }
 arrivals(k);
 for(const z of [-2.8,0,2.8]){
  k.box(iron,0,8.16,z,44,.34,.62);
  lamp(k,0xffcf80,0,7.97,z,26,.071,.22);
 }
 for(const side of [-1,1]){
  lamp(k,0xffc15d,0,8.7,side*3.897,46,.145,.119);
  k.box(teal,0,8.31,side*3.88,45,.35,.26);
  k.box(0x194048,0,9.82,side*3.77,48,.63,.51);
  for(let j=0;j<6;j++){
   const a=side*(12.5+j*1.6);
   k.box(iron,a,7.97,0,.6,.67,7.36);
  }
  const core=k.child(side*24,0,0);
  // A half-storey difference and a larger lantern roof identify the seaward lift.
  const top=side>0?18.42:15.34;
  core.box(stone,0,(top-20)/2,0,8.17,top+20,11.56);
  core.box(teal,0,2,5.86,7.57,22,.28);
  for(let i=0;i<5;i++){
   lamp(core,i===3?0xffc66b:0xd9894c,-2.76+i*1.38,4.6,6.073,1.17,16.56,.18);
   core.box(cedar,-3.42+i*1.38,4.6,6.27,.116,17.1,.42);
  }
  for(let j=-2;j<=2;j++){
   core.box(iron,0,4.44+j*3.86,6.28,7.54,.32,.51);
   core.box(cedar,0,4.13+j*3.86,6.29,7.54,.114,.36);
   core.box(oxide,0,2.48+j*3.86,6.29,7.54,.12,.32,0,0,(j%2?.39:-.39)*side);
  }
  for(const z of [-4.96,-2.8,0,2.8,4.96])core.box(teal,-side*4.105,.45,z,.21,2*top-1,.39);
  for(let n=0;n<4;n++)core.box(oxide,-side*4.14,12.5-3.83*n,0,.29,.31,11.4);
  core.box(cedar,0,13.08,6.28,9.4,.43,1.21);
  lamp(core,0xffcb84,0,12.81,6.76,8.83,.105,.25);
  core.box(iron,0,top-2.3,0,8.53,2.71,11.73);
  for(let j=-3;j<=3;j++)lamp(core,0xffce80,j*1.08,top-2.26,5.92,.89,2.05,.18);
  for(let j=-5;j<=5;j++)lamp(core,0xffb875,-side*4.34,top-2.26,j*1.04,.22,2,.82);
  for(const j of [-1,1]){
   core.box(oxide,j*3.89,1,5.93,.78,2*top,.92);
   core.box(0xab7352,j*3.42,1,6.487,.17,2*top,.16);
  }
  roof(core,top,11.82,14.5,true);
  if(side>0)exitClock(core.child(0,9.54,6.99));
  for(const t of [-1,1]){
   const x=t*4.26;
   core.box(cedar,x,8.86,6.28,.312,8.45,.51);
   lamp(core,0xffae56,x,8.86,6.57,.095,8.26,.091);
   core.beam(cedar,core.at(x,top-2.11,5.71),core.at(t*5.61,top-1.04,6.89),.256);
  }
  core.box(oxide,0,-.74,7.6,9.7,.52,4.4,0,.13);
  // Trussed knees frame the road without reducing the sight distance.
  for(const z of [-3,3])k.beam(teal,k.at(side*20,2.84,z),k.at(side*14.67,8.29,z),.7);
 }
 roof(k,14.37,43.74,10.62,true);
 for(const t of [-1,1]){
  for(let j=0;j<5;j++){
   const x=t*(10.05+2.22*j);
   k.box(cedar,x,13.438,4.296,.29,.34,2.41);
   k.box(brass,x,13.43,5.517,.322,.293,.103);
  }
  lamp(k,0xffb252,t*14.62,13.58,5.614,11.69,.099,.104);
  for(const v of [-1,1]){
   const a=t*(8.03+v*.221);
   k.box(brass,a,11.57,4.728,.078,3.85,.087);
  }
 }
 k.box(iron,0,11.57,4.25,17.53,4.22,.85);
 lamp(k,0xffc979,0,9.42,4.46,17.29,.134,.17);
 // A sheltered path runs from the plaza lift to the station, across the bus
 // approach at canopy height. The support line is on the pedestrian side.
 const base=railway(root,1);
 base.box(teal,45.26,6.47,-31.24,27,.36,4.51);
 base.box(teal,38.7,6.47,-54.65,4.94,.36,49.31);
 for(let j=0;j<7;j++){
  base.pole(iron,37.43,3.04,-32-j*7.4,.23,6.89);
  lamp(base,0xffd080,38.81,6.17,-32-j*7.4,.23,.18,6.28);
 }
 // Stairs to the produce market on the inland slope.
 const stairs=k.child(-29,-1,0);
 for(let i=0;i<16;i++){
  stairs.box(stone,-i*1.43,-i*.65-3.44,0,1.49,6.9,5.2);
  stairs.box(oxide,-i*1.43,4.65-i*.65,0,1.73,.21,6.6,0,0,.425);
  if(i%3===0)for(const side of [-1,1])stairs.pole(iron,-i*1.43,2.19-i*.65,side*2.54,.22,4.85);
 }
}

// At the far door of the upper lobby the walk follows the hill, then runs
// on the sea side of the feeder. The last landing faces the valley bus stop.
export function stationPath(){
 const base=railway(new Kit(()=>{}),1);
 const top=point(pickupAt).y+bayDeck+.17;
 const hillside=[[14606.5,27.4,0],[14613,27.4,0],[14634,27,.62],[14654,27,.96],
  [14674,27,1.15],[14694,27,1.36],[14714,27,1.67],[14734,27,2.12]].map(([s,d,drop])=>{
   const v=point(s,d);v.y=top-drop;return v;
  });
 const valley=[[382,-135,26.1],[355,-132,25.12],[334,-128,24.27],[284,-120,20.38],
  [223,-103,15.25],[166,-83,10.3],[111,-64,5.52],[83,-56,3.15],[69,-56,2.01],
  [62,-62,1.25],[59,-72,.42],[59,-80,-.12]].map(([x,z,y])=>base.at(x,y,z));
 return [...hillside,...valley];
}

function descent(root:Kit){
 const path=stationPath();
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],d=b.clone().sub(a),length=d.length();
  const h=Math.atan2(d.x,-d.z),grade=Math.asin(d.y/length);
  const k=new Kit(root.write,a.clone().lerp(b,.5),h);
  const overhang=i>=16?1.36:.58;
  k.box(0xadac9c,0,-.27,0,3.05,.54,length+overhang,0,grade);
  k.box(brass,0,.014,0,.18,.023,length+.24,0,grade);
  const spans=Math.ceil(length/11);
  for(const side of [-1,1]){
   k.box(teal,side*1.39,.95,0,.12,.16,length+overhang,0,grade);
   k.box(oxide,side*1.39,.42,0,.08,.12,length+overhang,0,grade);
   for(let j=0;j<spans;j++){
    const t=(j+.5)/spans-.5;
    k.pole(iron,1.39*side,.47+d.y*t,-t*Math.hypot(d.x,d.z),.12,1.04);
    if(side===1&&j===0)lamp(k,0xffce82,1.39,1.05+d.y*t,-t*Math.hypot(d.x,d.z),.21,.18,.21);
    if(side===1)k.pole(0x898b81,0,-9.21+d.y*t,-t*Math.hypot(d.x,d.z),1.12,17.6);
   }
  }
 }
 const lot=railway(root,1);
 // Walk behind the waiting queue to the existing covered hall entrance.
 lot.box(stone,57.84,-.45,-80,4.82,.64,3.82);
 lot.box(stone,42.34,-.46,-80,11.81,.54,3.82);
 for(let i=0;i<10;i++)lot.box(0xfff3cf,48.66+i*.74,-.237,-80,.38,.039,3.24);
 lot.box(brass,42.19,-.173,-80,11.43,.034,.21);
 lot.box(stone,38.75,-.48,-76,3.62,.56,6.68);
}

function clockAndHall(root:Kit){
 const k=railway(root,1),hall=k.child(23,.7,-105);
 const clock=hall.child(0,17,-34,Math.PI/2);
 clock.shape(1,teal,0,0,-9.06,9.6,.47,9.6,0,Math.PI/2);
 // Lit dial sits within the round metal housing.
 for(let i=-14;i<=14;i++){
  const r=i*.29;
  lamp(clock,0xffe194,0,r,-9.39,2*Math.sqrt(18.3-r*r),.31,.29);
 }
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  clock.box(iron,Math.sin(a)*3.63,Math.cos(a)*3.63,-9.64,.25,j%3?.43:.91,.24,0,0,-a);
 }
 clock.box(iron,0,1.34,-9.67,.34,3.06,.17);
 clock.box(iron,1.22,-.55,-9.68,3.05,.39,.19,0,0,-.435);
 for(const t of [-1,1]){
  hall.box(teal,8.12*t,10.5,-34,.53,21.78,12.4);
  lamp(hall,0xffb445,8.44*t,6.8,-34,.14,9.4,3.73);
  hall.box(oxide,t*10.86,8.86,0,1.19,.54,62.78);
  for(let j=-25;j<=25;j+=6){
   hall.box(iron,10.94*t,6.22,j,.23,5,.23);
   hall.box(cedar,10.97*t,5.8,j+2.57,.98,10.58,.46);
  }
  lamp(hall,0xffc27c,11.58*t,10.79,0,.18,.32,62);
  lamp(hall,0xffc771,t*8.77,22.83,-34,.16,.46,13.82);
 }
 const canopy=hall.child(0,0,0,Math.PI/2);
 roof(canopy,13.46,63,24.94,true);
 roof(hall.child(0,0,-34),25.21,19,16,true);
 for(const t of [-1,1]){
  lamp(k,0xffdb8d,12.69*t,5.68,-111,.21,.19,121);
  for(let i=0;i<10;i++)lamp(k,0xffc868,t*8.31,5.4,-58-11.6*i,4.06,.17,.48);
 }
}

// Facing the 62 terminus. The short return of the arcade and the projecting
// blade face oncoming drivers, the long counter serves the boarding island.
function bento(a:Kit){
 a.box(0xb7aa92,0,.19,7.7,18.5,.54,6.7);
 a.box(iron,0,1.17,6.38,12.94,1.44,1.22);
 a.box(cedar,0,1.11,7.03,13.23,1.15,.14);
 a.box(0xffe6b9,0,1.78,6.48,13.42,.125,1.52);
 for(let j=-6;j<=6;j++){
  a.box(0x682627,j,1.09,7.138,.063,1.09,.083);
  a.box(j%2===0?0xa7261e:0xc03c22,j,3.59,7.29,.967,.901,.08);
  a.box(0xffc361,j,3.219,7.337,.946,.068,.04);
  if(j%4){
   const h=.11*(2+(j+6)%4);
   a.box(stone,j,1.841+h*.5,6.67,.66,h,.65);
   a.box(0xce4232,j,1.855+h,6.67,.67,.053,.67);
   a.box(0xf4bc72,j,1.848+h,6.67,.108,.088,.673);
  }
 }
 for(const x of [-6,-1,4]){
  a.orb(iron,x,2.227,5.91,.51,.78,.381);
  a.orb(0xd1996a,x,2.719,5.95,.324,.39,.34);
  a.pole(0xf8ecd2,x,2.883,5.94,.41,.152);
 }
 for(let j=-2;j<=2;j++){
  const x=j*3.89;
  a.pole(iron,x,3.48,8.83,.093,1.03);
  for(let j=-3;j<=3;j++){
   const r=.377*Math.sqrt(1-j*j/14);
   lamp(a,j%2?0xed3517:0xff6623,x,3.14+j*.128,8.83,2*r,.131,2*r);
  }
  a.pole(brass,x,2.667,8.83,.354,.126);
  a.pole(0xc12b1a,x,2.42,8.83,.108,.426);
 }
 const blade=a.child(9.18,7.55,7.68,-1.24);
 for(const y of [6.2,8.48])a.box(iron,8.8,y,6.04,.115,.151,3.57);
 blade.box(iron,0,0,0,1.862,5.271,.456);
 blade.sign('山海便當',0xa5261b,0,0,.24,1.73,5.13);
 for(const x of [-1,1])lamp(blade,0xffb93b,x*.896,0,.237,.056,5.21,.06);
 for(const x of [-7.4,7.4]){
  const u=a.child(x,.46,8.47);
  passenger(u,0,0,0,0x2e7481,1.73,1);
  u.box(0xcf492a,0,.707,.425,.415,.38,.264);
 }
}

// Awnings and counter windows registered to the baked shop signs. These
// follow the individual facade rotations and ground levels, even on the bend.
function teaStreet(root:Kit,signs:Label[]){
 for(const a of signs){
  if(a.w<7||a.h>2||a.x<1600||a.x>1950||a.z> -3160||a.z< -3600||a.angle<1.4||a.angle>5.3)continue;
  if(!['古早味','茗香茶莊','雲海民宿','麵館','雜貨','高山烏龍','紅茶冰','山海客棧','伴手禮'].includes(a.text))continue;
  const shop=new Kit(root.write,new T.Vector3(a.x,a.y,a.z),a.angle);
  const w=a.w,tea=a.text.includes('茶')||a.text.includes('烏龍');
  const trim=tea?0x367567:0xac342a;
  shop.box(iron,0,.88,.01,w+.34,.19,.56);
  lamp(shop,0xffd788,0,.828,.334,w,.083,.13);
  for(let i=-4;i<=4;i++){
   shop.box(i%2?trim:0xffe5ad,i*w/9,-.89,.46,w/9,.098,1.57,0,.237);
   shop.box(i%2?trim:0xffe5ad,i*w/9,-1.15,1.19,w/9,.21,.095);
   shop.box(iron,i*w/9,-2.25,-3.79,.077,3.1,.12);
  }
  shop.box(cedar,0,-3.31,-3.6,w-.82,.89,.58);
  shop.box(brass,0,-2.82,-3.54,w-.66,.11,.67);
  for(const t of [-1,1]){
   shop.box(iron,w*.47*t,-1.88,-.64,.19,3.78,.17);
   shop.box(trim,w*.478*t,.04,.24,.134,1.44,.29);
   for(let i=0;i<3;i++)shop.box(0x284553,w*.24*t,1.17+i*.53,-3.05,w*.42,.053,.17);
  }
  const side=a.angle<4?1:-1;
  for(let i=0;i<3;i++){
   const x=side*(w*.42-.7*i);
   shop.pole(iron,x,-1.41,.6,.039,.62);
   lamp(shop,i===1?0xffcb64:0xff6233,x,-1.78,.6,.41,.52,.41);
   shop.pole(iron,x,-2.04,.6,.21,.09);
  }
 }
 // The forecourt opens through the existing 14.52 km driveway. A smaller
 // covered tea counter on the uphill side opens onto the service lane.
 const court=onRoad(root,pickupAt);
 court.box(0x868988,16.4,courtY(59)-.13,61,7,.44,15.9);
 for(let i=0;i<5;i++)vehicle(court.child(15+i*.92,courtY(59)+.09,56+Math.sin(i*5),i*.17),'scooter',i%2?teal:0x884331,false);
 for(const [s,d,width,tall] of [[14490,28,14,2],[14507,29,17,1],[14542,35.6,18,2],[14566,-30.6,18,1]]){
  const side=Math.sign(d),a=onRoad(root,s,d,s===14542?.44:-.13,side*Math.PI/2);
  const wall=side>0?0x9e5642:0x537d77,top=tall*3.8+1.3;
  a.box(stone,0,-3,1.46,width+.33,6,15.61);
  a.box(wall,0,top/2,-.9,width,top,10.42);
  a.box(iron,0,2.06,4.44,width-.76,3.82,.48);
  for(let i=0;i<8;i++){
   const x=width*(i-3.5)/8;
   lamp(a,(i+s)%5===0?0x86cbd2:i%2?0xffbc66:0xe28e4f,x,2.14,4.72,width/8-.24,2.62,.137);
   a.box(0x3c4142,x,2.79,4.83,width/8,.092,.08);
   if(tall>1){
    a.shape(i%3?0:5,i%3?0x284853:0xffc370,x,6.31,4.43,width/8-.42,2.05,.16);
    a.box(iron,x,5.64,4.92,.07,.93,.07);
   }
  }
  if(tall>1){
   a.box(iron,0,6.12,4.92,width,.098,.087);
   a.box(stone,0,5.23,4.74,width,.29,1.06);
   a.box(0xb8c0b4,-width*.31,6.19,4.67,1.27,.84,.58);
   a.shape(1,iron,-width*.311,6.17,4.99,.67,.086,.67,0,Math.PI/2);
  }
  for(const t of [-1,1]){
   a.box(iron,t*(width/2-.31),2.29,8,.32,4.58,.35);
   if(s!==14542)for(const i of [0,1]){
    const x=t*(width*.2+i*.71);
    passenger(a,x,.07,6.3+i*.57, i?0x764038:0x175565,1.56+.17*i,t);
   }
  }
  a.box(oxide,0,4.5,6.79,width+.6,.35,5.81,0,.071);
  lamp(a,0xffd9a3,0,4.13,8.81,width-.5,.136,.26);
  a.box(teal,0,4.7,9.58,width+.62,1.27,.31);
  if(s===14542)bento(a);
  if(s!==14507)a.sign(s===14490?'茶園直售':s===14542?'山海便當':'製茶所',s===14542?0x993922:0x136854,0,4.74,9.79,width*.72,1.68);
  roof(a,top+.62,width+.98,11.89,false);
 }
 upperStation(court);
}

// Upper entrance above the valley platforms. Keep the inside of the
// turning circle planted, and carry the yellow line to the covered walk.
function upperStation(court:Kit){
 const floor=bayDeck+.17,k=court.child(0,floor,0);
 // Shop arcade and landing opposite the painted crossing.
 k.box(stone,32.9,-.6,11.56,18.5,1.18,8);
 k.box(brass,26.27,.002,10,5.3,.022,.26);
 k.box(brass,28.79,.01,11.92,.26,.022,4.02);
 for(let j=0;j<6;j++)k.box(stone,29.5,-.21-j*.166,32.5+j*.45,8.5,.2,.49);
 // The bus doors and the taxi kerb share a single, step-free passenger island.
 k.box(stone,24.17,-.21,-37,22.9,.431,11.5);
 k.box(oxide,15.1,3.13,-21.6,3.76,.22,22.65,0,0,.073);
 k.box(teal,13.27,2.98,-21.6,.15,.31,22.64);
 k.box(oxide,20.45,3.19,-34.17,14.7,.23,4.61);
 lamp(k,0xffcb72,19.42,3.06,-32.11,11.6,.09,.103);
 for(let j=0;j<=5;j++){
  const z=-10.77-j*4.56;
  k.box(iron,13.84,1.43,z,.155,3.1,.155);
  k.beam(iron,k.at(13.84,2.03,z),k.at(16.39,3.08,z),.14);
  lamp(k,0xffcc89,15.61,2.97,z-1,.13,.083,2.12);
  if(j>0)k.box(oxide,13.82,.78,z+2.28,.1,.09,4.59);
 }
 for(const x of [17.8,21.8])k.box(teal,x,1.51,-35.94,.19,3.04,.19);
 // A warm ticket lobby framed by the same copper roof as the clock hall.
 const gate=k.child(27.4,0,-38.25);
 gate.box(stone,0,2.6,0,13.75,5.2,7.24);
 gate.box(iron,0,2.1,3.65,12.9,4.2,.22);
 for(let j=-5;j<=5;j++){
  const x=j*1.12;
  lamp(gate,Math.abs(j)<=1?0xffdc93:0xdb8843,x,1.88,3.8,1.025,3.68,.12);
  if(Math.abs(j)>1)gate.box(teal,x,1.05,3.9,1.11,.101,.09);
 }
 for(const t of [-1,1]){
  gate.box(cedar,t*6.6,2.55,4.39,.32,5.1,.36);
  gate.beam(cedar,gate.at(t*6.6,3.55,4.39),gate.at(t*5.39,4.72,4.39),.22);
 }
 roof(gate,5.93,16.9,10.47,true);
 gate.box(teal,0,5.91,5.56,10.84,1.96,.4);
 gate.sign('車站入口',0x154456,0,5.93,5.78,10.54,1.75);
 gate.box(brass,0,6.93,5.6,11.21,.13,.64);
 // Ticket validators, a backlit departures board and a tiled side return.
 for(const x of [-1.75,-.63,.49,1.89]){
  gate.box(teal,x,.53,4.47,.28,1.06,.98);
  gate.box(stone,x,1.09,4.47,.31,.13,1);
  lamp(gate,0x7affae,x,.94,4.98,.135,.118,.034);
 }
 gate.box(iron,-4.14,2.41,4.02,3.56,1.6,.19);
 for(let i=0;i<4;i++){
  lamp(gate,i===1?0xff7949:0xffd863,-5.21,2.89-i*.3,4.13,.89,.13,.05);
  lamp(gate,0xffdd82,-3.51,2.89-i*.3,4.13,1.76-.17*(i%3),.13,.05);
 }
 for(let i=0;i<5;i++){
  const z=-2.84+i*1.41;
  gate.box(cedar,-6.98,2.38,z-.68,.25,4.8,.17);
  lamp(gate,0xf4b256,-6.91,2.47,z,.12,2.31,1.17);
 }
 gate.box(teal,-7,1,0,.21,1.18,7.39);
 gate.box(cedar,0,4.12,3.93,13.7,.19,.43);
 for(const x of [-4.8,4.8])lamp(gate,0xffbc69,x,3.92,4.19,3.3,.07,.12);
 for(const [x,z,t] of [[16.18,-11.19,1],[15.27,-16.8,-1],[15.78,-24.58,1],[22.42,-33.77,-1],[26.06,-32.73,1],[28.41,-33.17,-1]]){
  passenger(k,x,0,z,t>0?0xd97732:0x29776d,t>0?1.76:1.58,t);
 }

 // Planted middle of the loop. Stone borders, sunken greens and flowering
 // shrubs sit beyond the swept ends of the bus, leaving both doors in view.
 k.box(0x877d72,33.28,.034,-5.43,16.7,.52,25.35);
 k.box(0x52683d,33.28,.279,-5.43,16.38,.18,25.06);
 for(const t of [-1,1])k.box(stone,33.28+t*8.17,.356,-5.43,.41,.25,25.35);
 for(const [x,z,h] of [[29,4,6.4],[35,-4.5,9.1],[28,-12,7.83],[38,-14,6],[47,-32,9],[50,-20,7],[16.8,-43,7.1],[37,-41,10],[41,5,7.7]]){
  k.pole(0x493832,x,h*.28,z,.42,h*.68);
  for(let j=0;j<7;j++){
   const dx=Math.sin(j*2.4)*.19*h,dz=Math.cos(j*2.4)*.19*h;
   k.shape(6,j%2?0x26634b:0x497745,x+dx,h*(.61+j*.045),z+dz,h*.54,h*.4,h*.52,j);
  }
 }
 for(let j=0;j<27;j++){
  const z=6.3-j*.89;
  k.shape(6,j%2?0x466b38:0x627e37,26.11,.79,z,1.95,1.16,1.72,j);
  if(j%4)k.shape(6,j%3?0xe26060:0xf8a27e,25.86,1.23,z,1.21,.53,.99,j);
 }
 for(const x of [51.1,55.74,61.6]){
  const y=x<53?0:x<60?-1.66:-5.08;
  for(let j=0;j<6;j++){
   const z=-37+j*8.18;
   k.shape(6,j%2?0x648947:0x526f3a,x,y+.68,z,3.8,2.3,11.6);
  }
 }
 // Guard the exposed side of the hill. Keep the sea visible over the rail.
 for(let j=0;j<21;j++){
  const z=-42+j*4.5,y=courtY(z);
  court.pole(teal,51.53,y+.56,z,.18,1.17);
  if(j)for(const v of [.44,1.08])court.beam(stone,court.at(51.53,y+v,z),court.at(51.53,courtY(z-4.5)+v,z-4.5),.12);
 }
}

// Wind-sheared crowns and small groups on the uphill side of the departure.
// Leave the chevrons, ramp, and the downhill view of the clock uncovered.
function teaBank(root:Kit){
 for(const [at,d,count] of [[14406,26,5],[14453,23,4],[14619,-23,7],[14661,-32,9],
  [14717,-22,5],[14776,-26,7],[14823,-29,6],[14867,-38,4],[14905,-57,5]]){
  for(let i=0;i<count;i++){
   const s=at+13*Math.sin(i*1.73+at),offset=d+6*Math.cos(i*2.3+at);
   const k=onRoad(root,s,offset,-2.36-.055*Math.abs(offset)-(s>14852?(s-14852)*.119:0));
   const h=10.8+Math.sin(s*3.21)*4.06;
   k.pole(0x453735,0,h*.36,0,.48,h*.91);
   for(let j=0;j<11;j++){
    const a=2.4*j+s,v=1-j*.041,r=h*.29*(1.21-v);
    const x=r*Math.sin(a),z=r*Math.cos(a),diam=h*(.39-.18*v);
    k.shape(6,[0x25494b,0x3a6152,0x315759,0x3b654f][(j+i)%4],
     x,v*h,z,diam,h*.157,diam*1.13,a,.09,.16);
    k.shape(6,0x608675,x+.26,v*h+.056*h,z,diam*.74,h*.122,diam*.89,a,.08,.17);
   }
  }
 }
}

function nameplate(){
 const c=document.createElement('canvas');c.width=1536;c.height=352;
 const ctx=c.getContext('2d')!;
 ctx.fillStyle='#113341';ctx.fillRect(0,0,c.width,c.height);
 ctx.lineWidth=5;ctx.strokeStyle='#f3b659';ctx.strokeRect(12,12,1512,328);
 ctx.fillStyle='#fff5ce';ctx.textBaseline='middle';ctx.textAlign='center';
 ctx.shadowColor='#ffa734';ctx.shadowBlur=19;
 ctx.font='bold 181px "Microsoft JhengHei", sans-serif';
 ctx.fillText('山 海 車 站',831,133,1135);
 ctx.font='bold 57px "Segoe UI", sans-serif';ctx.fillText('S H A N H A I    S T A T I O N',830,281);
 ctx.strokeStyle='#ffda90';ctx.lineWidth=10;ctx.beginPath();ctx.arc(169,176,104,0,2*Math.PI);ctx.stroke();
 ctx.beginPath();ctx.moveTo(94,195);ctx.lineTo(147,130);ctx.lineTo(178,172);ctx.lineTo(208,145);ctx.lineTo(249,195);ctx.stroke();
 for(const y of [209,229]){ctx.beginPath();ctx.moveTo(122,y);ctx.lineTo(217,y);ctx.stroke()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(17.24,3.94),new T.MeshBasicMaterial({map}));
 sign.position.copy(point(crossingAt,0,11.57));
 const h=sample(crossingAt).h;
 sign.position.x-=4.76*Math.sin(h);sign.position.z+=4.76*Math.cos(h);
 sign.rotation.y=-sample(crossingAt).h;sign.layers.enable(reflectionLayer);
 return sign;
}

// Tint the glazing towards the head, silhouette the commuters, and let the
// same highlights enter the existing planar reflection without a bloom pass.
function glazing(){
 const material=new T.MeshBasicMaterial();
 material.onBeforeCompile=shader=>{
  const vary='varying vec2 pane; varying float sizeY;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pane=uv;sizeY=length(instanceMatrix[1].xyz);`);
  shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float litPane=smoothstep(1.,2.,sizeY);
   float warm=1.-smoothstep(.0,.67,abs(pane.y-.78));
   float edge=1.-smoothstep(.37,.56,abs(pane.x-.5));
   vec3 frost=outgoingLight*vec3(1.35,1.25,1.17);
   frost*=.67+.25*warm+.11*edge;
   frost+=vec3(.8,.53,.34)*exp(-30.*abs(pane.y-.886))*edge;
   frost=mix(frost,vec3(.07,.092,.145),.64*smoothstep(.19,1.,1.-pane.y));
   outgoingLight=mix(outgoingLight,frost,litPane);
   #include <opaque_fragment>`);
 };
 return material;
}

type Model=(draw:(k:Kit)=>void)=>T.Group;
export function mountainStation(scene:T.Scene,model:Model,signs:Label[],label:(a:Label)=>T.Mesh){
 const glass=glazing();
 function lightWindows(group:T.Group){
  for(const m of group.children)if(m instanceof T.InstancedMesh&&m.material instanceof T.MeshBasicMaterial)
   m.material=glass;
 }
 let concourseGroup:T.Group|undefined,street:T.Group|undefined;
 return (s:number)=>{
  // Assemble the tea shops once while preparing the start, like the port.
  // Keep the original reveal and release point. The concourse streams separately.
  if(s<=14820){
   if(!street){
    const plaques:T.Mesh[]=[];
    street=model(k=>{
     teaStreet(new Kit(k.write,undefined,0,a=>plaques.push(label(a))),signs);
     teaBank(k);
    });
    lightWindows(street);
    street.name='站前 · 茶街';street.add(...plaques);scene.add(street);
   }
   street.visible=s>=13420;
  }else if(street){
   for(const m of street.children)if(m instanceof T.InstancedMesh)m.dispose();
   street.removeFromParent();street=undefined;
  }
  if(s>=13820&&s<=15580){
   if(concourseGroup)return;
   concourseGroup=model(k=>{concourse(k);clockAndHall(k);descent(k)});
   lightWindows(concourseGroup);
   concourseGroup.name='山海車站 · 雨廊';
   concourseGroup.add(nameplate());scene.add(concourseGroup);
  }else if(concourseGroup){
   for(const mesh of concourseGroup.children){
    if(mesh instanceof T.InstancedMesh)mesh.dispose();
    else if(mesh instanceof T.Mesh){mesh.material.map.dispose();mesh.material.dispose();mesh.geometry.dispose()}
   }
   concourseGroup.removeFromParent();concourseGroup=undefined;
  }
 };
}
