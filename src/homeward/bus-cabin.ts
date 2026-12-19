import * as T from 'three';
import {Press,ink,steel,ivory,type XYZ} from './haiching-body';

// 潮聲 62 · nose -Z. A continuous pane behind the mullions on the left,
// two on the right, either side of the exit. Shared across all three runs.
export function busWindows(){
 const p=new Press();
 for(const t of [-1,1]){
  for(const [a,b] of (t<0?[[-3.53,4.87]]:[[-3.53,-.68],[.66,4.87]])){
   const x=t*1.227;
   p.face(0xffffff,[[x,1.51,a],[x,2.74,a],[x,2.74,b],[x,1.51,b]],[t,0,0]);
  }
 }
 p.face(0xffffff,[[-1.06,1.6,5.135],[-1.06,2.37,5.135],[1.06,2.37,5.135],[1.06,1.6,5.135]],[0,0,1]);
 return p.finish();
}

const head=new T.SphereGeometry(.5,8,5);
const shoulders=new T.SphereGeometry(.5,8,3);
const crown=new T.SphereGeometry(.5,8,3,0,2*Math.PI,0,1.84);
const cloth=new T.CylinderGeometry(.5,.43,1,6,1,true);
const detail=new T.IcosahedronGeometry(.5);
const yellow=0xffbd29,mint=0x58acac,uniform=0xdce9df,navy=0x243853;
type Hair='cap'|'crop'|'bob'|'bun'|'grey';

// Only the part above the window belt is visible. The head can turn
// independently of the shoulders, including the child looking out to sea.
function passenger(p:Press,x:number,y:number,z:number,shirt:number,style:Hair,yaw:number,wave=false){
 const school=style==='cap',skin=school?0xf7bc87:0xdba27a;
 const hair=style==='grey'?0x928c84:style==='bob'?0x452d2b:0x22212a;
 const width=school?.318:.382,turn=wave?.66:0;
 const shoulder=(u:number,v:number,w:number):XYZ=>[x+u*Math.cos(turn)+w*Math.sin(turn),y+v,z+w*Math.cos(turn)-u*Math.sin(turn)];
 const at=(u:number,v:number,w:number):XYZ=>[x+u*Math.cos(yaw)+w*Math.sin(yaw),y+v,z+w*Math.cos(yaw)-.034];
 // Finish 4 gives the riders a little diffuse light from the cabin ceiling.
 p.add(cloth,shirt,4,[x,y-.415,z],[width,.425,.247],[.08,turn,0]);
 p.add(shoulders,shirt,4,[x,y-.217,z],[width*1.11,.174,.268],[0,turn,0]);
 p.add(cloth,skin,4,[x,y-.134,z-.022],[.117,.134,.118]);
 p.add(cloth,shirt===uniform?navy:shirt,4,[x,y-.162,z-.01],[.174,.049,.166]);
 p.add(head,skin,4,at(0,0,0),[.214,.269,.226],[0,yaw,0]);
 p.add(crown,hair,4,at(0,.012,.019),[.254,.282,.268],[.53,yaw,0]);
 if(style==='bun')p.add(detail,hair,4,at(0,.09,.133),[.144,.143,.132]);
 if(style==='bob')p.add(cloth,hair,0,at(0,-.051,.055),[.258,.155,.186],[0,yaw,0]);
 if(school){
  p.add(crown,yellow,4,at(0,.088,.006),[.288,.19,.309],[.12,yaw,0]);
  p.add(detail,yellow,4,at(0,.071,-.139),[.257,.035,.201],[-.07,yaw,0]);
 }
 for(const t of [-1,1]){
  p.add(detail,skin,4,at(t*.106,-.019,-.006),[.047,.07,.051]);
  p.box(ink,...at(t*.041,-.008,-.09),.016,.021,.018,0,0,[0,yaw-t*.39,0]);
  if(shirt===uniform)p.bar(navy,shoulder(t*.1,-.173,.059),shoulder(t*.112,-.25,-.104),.031);
  if(wave&&t<0)continue;
  p.bar(shirt,shoulder(t*width*.39,-.219,0),shoulder(t*width*.45,-.403,-.092),.099,4);
 }
 if(wave){
  const elbow:XYZ=[x-.19,y-.309,z-.13],wrist:XYZ=[x-.193,y-.081,z-.243];
  p.bar(shirt,shoulder(-.127,-.215,0),[x-.16,y-.28,z-.054],.103,4);
  p.bar(skin,[x-.16,y-.28,z-.054],elbow,.069,4);
  p.add(cloth,skin,4,[x-.192,y-.19,z-.188],[.078,.267,.078],[-.46,0,0]);
  p.add(detail,skin,4,[wrist[0],y-.049,wrist[2]],[.06,.094,.099],[0,.45,0]);
  for(const i of [-1.5,-.5,.5,1.5])p.bar(skin,[x-.193+i*.009,y-.04,z-.243+i*.017],
   [x-.193+i*.014,y+.053-Math.abs(i-.26)*.014,z-.243+i*.029],.016,4);
  p.bar(skin,wrist,[x-.151,y-.029,z-.195],.023,4);
  for(const t of [-1,1])p.bar(0x8f4835,at(0,-.059,-.104),at(t*.026,-.049,-.095),.009);
 }
}

export function passengerCabin(p:Press,route:number){
 const box=p.box.bind(p);
 // Raised rear bench above the engine, two single rows by the low floor.
 const seats=[-2.58,-1.62,-.64,.37,1.36,2.32,3.22,4.16];
 const seat=(x:number,z:number,top:number)=>{
  box(0x173649,x,top-.147,z+.219,.444,.352,.094,0,0,[.11,0,0]);
  box(mint,x,top-.016,z+.236,.445,.071,.113,4);
  box(0x163346,x,top-.014,z+.295,.19,.036,.01);
 };
 box(0x233342,0,2.713,.7,2.408,.052,8.54);
 for(const t of [-1,1]){
  for(const [i,z] of seats.entries()){
   if(t>0&&(i===2||i===3))continue;
   const top=i>=6?1.813:i>=4?1.733:1.674;
   seat(t*.89,z,top);
   if(i>=6)seat(t*.427,z,top);
  }
  box(0xb0c3bb,t*.66,2.609,.46,.035,.036,7.55);
  box(0xfadf9d,t*.68,2.677,.65,.093,.009,7.94);
  for(const z of [-2.94,-.82,1.97,3.83]){
   box(0xe3a633,t*.616,2.084,z,.039,1.146,.039);
   box(0xc8452c,t*.616,1.767,z,.057,.104,.059);
  }
  for(let i=0;i<6;i++){
   const z=-2.4+i*1.06;
   box(steel,t*.66,2.533,z,.018,.15,.026);
   box(ivory,t*.66,2.412,z,.026,.027,.135);
   for(const d of [-1,1])p.bar(ivory,[t*.66,2.465,z],[t*.66,2.413,z+d*.068],.018);
  }
 }
 seat(0,seats[7],1.813);
 // Stagger the occupied seats. Leave space by the two folding doors.
 passenger(p,-.89,1.91,seats[0],0xd47955,'bun',.53);
 passenger(p,.89,1.971,seats[1],0x83b7be,'grey',-.45);
 passenger(p,-.89,1.95,seats[2],uniform,'bob',-.24);
 passenger(p,-.89,1.994,seats[4],0x7296bc,'crop',.3);
 passenger(p,.89,1.994,seats[5],route===0?uniform:0xee9650,route===0?'cap':'bun',-.87);
 passenger(p,-.427,2.088,seats[6],0xad5547,'grey',.06);
 passenger(p,-.94,2.043,seats[7]-.095,route===0?uniform:0xe2ab56,route===0?'cap':'bob',route===0?1.87:1.14,route===0);
 passenger(p,.89,2.096,seats[7],0x62afab,'bun',-.63);
}
