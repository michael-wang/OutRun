import * as T from 'three';
import {Press,ink,steel,ivory,silver,glass,type XYZ} from './haiching-body';
import {stationBay} from './day-signs';

// The upper loop is on a straight. Local +X goes away from the highway,
// +Z looks back towards the tea shops. Keep the pavement outside the rail.
export const pickupAt=14565,bayDeck=.48;
const petrol=0x006963,navy=0x103847,sun=0xffb619,red=0xef3928,skin=0xffbf88;
const round=new T.SphereGeometry(.5,8,5);
const wheel=new T.CylinderGeometry(.325,.325,.188,10).rotateZ(Math.PI/2);

function meet(p:Press,x:number,z:number,colour:number,turn:number,pose:'wave'|'child'|'case'|'umbrella'){
 const child=pose==='child',s=child?.77:1;
 const at=(u:number,v:number,w:number):XYZ=>[x+s*(u*Math.cos(turn)+w*Math.sin(turn)),bayDeck+.17+s*v,z+s*(w*Math.cos(turn)-u*Math.sin(turn))];
 const box=(c:number,u:number,v:number,w:number,a:number,b:number,d:number)=>
  p.box(c,...at(u,v,w),s*a,s*b,s*d,4,0,[0,turn,0]);
 const oval=(c:number,u:number,v:number,w:number,a:number,b:number,d:number)=>
  p.add(round,c,4,at(u,v,w),[s*a,s*b,s*d],[0,turn,0]);
 for(const t of [-1,1]){
  const step=pose==='case'?.184:.069;
  p.bar(ink,at(t*.1,.84,0),at(t*.126,.103,step*t),s*.137);
  box(ink,t*.126,.063,step*t+.042,.152,.102,.244);
  const up=(pose==='wave'||child)&&t===1,hold=pose==='umbrella'&&t===-1;
  const elbow=at(t*(up?.399:.29),up?1.49:1.057,.082);
  const hand=at(t*(up?.482:hold?.266:.349),up?1.81:hold?1.31:.809,hold?.28:up?.19:.015);
  p.bar(colour,at(t*.159,1.346,0),elbow,s*.145,4);
  p.bar(colour,elbow,hand,s*.12,4);
  p.add(round,skin,4,hand,[s*.13,s*.179,s*.131]);
 }
 oval(colour,0,1.103,0,.455,.717,.353);
 box(colour,0,.949,0,.359,.34,.276);
 oval(colour,0,1.323,0,.472,.215,.34);
 oval(skin,0,1.556,.04,.31,.364,.32);
 oval(ink,0,1.631,-.031,.367,.314,.341);
 if(child){
  oval(sun,0,1.709,.007,.415,.215,.416);
  box(sun,0,1.681,.203,.329,.033,.188);
  box(red,0,1.096,-.21,.416,.53,.256);
  for(const t of [-1,1])box(red,t*.153,1.248,0,.055,.34,.341);
 }else if(pose==='case'){
  box(steel,.367,.591,.014,.185,.451,.038);
  box(0xe75e29,.367,.312,.011,.378,.532,.298);
  for(const t of [-1,1])box(ink,.367+t*.124,.047,.011,.084,.09,.187);
 }else if(pose==='umbrella'){
  const X=at(-.266,1.31,.28);
  p.bar(steel,X,at(-.266,2.239,.28),.029);
  // Scalloped fabric under tension, eight steel spokes and a short ferrule.
  const shade=at(-.266,2.228,.28);
  const rim=(a:number,r:number,h:number):XYZ=>[shade[0]+r*Math.cos(a),shade[1]-h,shade[2]+r*Math.sin(a)];
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,b=a+Math.PI/4;
   const c=i%2?0xff5735:red;
   p.face(c,[shade,rim(a,.508,.074),rim(b,.508,.074)],[0,1,0],4);
   const edge=[rim(a,.841,.318),rim((a+b)/2,.813,.267),rim(b,.841,.318)];
   for(const normal of [1,-1])p.face(c,[rim(a,.508,.074),...edge,rim(b,.508,.074)],[0,normal,0],4);
   p.bar(0xffb277,shade,rim(a,.508,.074),.015);
  }
  p.bar(ink,shade,rim(0,0,-.102),.042);
 }
}

function taxi(p:Press){
 // A yellow station cab with a roof lamp, red plate and black door checks.
 const x=16.14,y=bayDeck,z=-14.58;
 const box=(c:number,u:number,v:number,w:number,a:number,b:number,d:number,f=1)=>
  p.box(c,x+u,y+v,z+w,a,b,d,f);
 box(ink,0,.378,0,1.78,.37,4.58);
 box(sun,0,.677,0,1.835,.508,4.66);
 box(glass,0,1.161,-.11,1.62,.576,2.43,2);
 box(sun,0,1.459,-.11,1.642,.119,2.475);
 box(0xffcd50,0,1.625,-.07,.738,.229,.315,3);
 for(const t of [-1,1]){
  p.box(glass,x,y+1.143,z-.11+t*1.52,1.61,.831,.066,2,0,[t*.811,0,0]);
  for(const j of [-1,1]){
   p.add(wheel,ink,0,[x+.883*t,y+.329,z+1.455*j],[1,1,1]);
   p.add(wheel,silver,1,[x+.94*t,y+.329,z+1.455*j],[.51,.66,.66]);
  }
  for(const w of [-1.33,-.089,1.12])box(sun,t*.804,1.166,w,.064,.58,.084);
  box(ivory,t*.66,.701,2.338,.443,.145,.064,3);
  for(let i=0;i<11;i++)box(ink,.921*t,.819,(i-5)*.178,.021,.094,.094);
 }
 box(ink,0,.64,2.349,.88,.245,.052);
 box(0xc4292d,0,.411,2.353,.454,.198,.038);
}

export function pickupBay(){
 const p=new Press(),y=bayDeck;
 // Boarding island and the short covered walk to the shop arcade.
 p.box(0x535862,22.1,y-1.21,-6,17.42,2.42,38);
 p.box(0xbeb6a5,15.91,y+.077,-.31,5,.184,23.62);
 p.box(sun,18.07,y+.178,-.32,.143,.019,22.89,4);
 for(let j=0;j<5;j++)p.box(ivory,16.04,y+.009,-18.4+j*.82,4.01,.016,.388);
 for(const z of [-9.5,-5,-.5]){
  p.box(petrol,14.53,y+1.94,z,.18,3.59,.18);
  p.bar(petrol,[14.53,y+2.47,z],[17.67,y+3.71,z],.148);
  p.box(0xffbb45,14.53,y+1.2,z,.191,.368,.191,4);
 }
 p.box(navy,16.06,y+3.72,-5,4.76,.243,10.77);
 p.box(petrol,16.06,y+3.898,-5,4.87,.159,10.91,4);
 p.box(0xffca5f,13.661,y+3.695,-5,.043,.086,10.76,3);
 for(const x of [15,17.6])p.box(ivory,x,y+3.583,-5,.135,.056,10.6,3);
 p.box(0xb56b41,15.12,y+.654,-5,.541,.136,5.5,4);
 for(const z of [-7.2,-5,-2.8])p.box(navy,15.12,y+.4,z,.39,.503,.15);
 const angle=-.58;
 p.box(navy,15.964,y+4.46,.294,5.606,1.326,.226,0,0,[0,angle,0]);
 p.mark(stationBay,[15.89,y+4.46,.408],5.449,1.158,angle,3);
 taxi(p);
 meet(p,16.38,-7.8,0x1a7886,-1.28,'case');
 meet(p,15.99,-4.27,0xd75038,-.65,'wave');
 meet(p,18.03,2.63,0xf4b33c,-1.07,'case');
 meet(p,16.27,.54,ivory,-1.04,'child');
 meet(p,14.83,.26,0x1ebcad,1.37,'umbrella');
 meet(p,15.09,5.79,0xfe9943,1.82,'wave');
 return p.finish();
}
