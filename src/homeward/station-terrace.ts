import {Press,ivory,type XYZ} from './haiching-body';
import {sample} from './route';

// Survey in the straight's frame. +Z returns to the tea village. The opening
// in the highway rail is 16 m wide, centred 45 m before the bus stop.
export const pickupAt=14565,bayDeck=.42,busX=20.1;
const stone=0xc6c3af,slate=0x596572,ochre=0xffba32;
const roadY=(z:number)=>sample(pickupAt-z).y-sample(pickupAt).y;
export function courtY(z:number){
 if(z<=12)return bayDeck;
 if(z>=37)return roadY(z)+.025;
 return bayDeck+(roadY(37)+.025-bayDeck)*(z-12)/25;
}

type Section={x:number;z:number;dx:number;dz:number;left:number;right:number};
// Centreline + drive direction. Tighten to the kerb at the two open doors.
// Inbound and outbound lanes share the driveway, with a 13.2 m radius return.
export function busLoop(){
 const lane:Section[]=[];
 const line=(x:number,z:number,dx:number,dz:number,left=2.87,right=2.87)=>
  lane.push({x,z,dx,dz,left,right});
 const arc=(x:number,z:number,r:number,start:number,end:number,steps:number)=>{
  for(let i=0;i<=steps;i++){
   const a=start+(end-start)*i/steps;
   const turn=Math.sign(end-start);
   line(x+r*Math.cos(a),z+r*Math.sin(a),-turn*Math.sin(a),turn*Math.cos(a));
  }
 };
 line(12.42,48.08,1,0);
 arc(33.3,34.88,13.2,Math.PI/2,0,10);
 line(46.5,12,0,-1);
 arc(33.3,-14,13.2,0,-Math.PI,20);
 line(busX,-8,0,1,2.87,1.69);
 line(busX,12,0,1,2.87,1.69);
 line(busX,20,0,1,2.87,1.69);
 arc(9.5,31.4,10.6,0,1.16,9);
 line(12.42,41.63,-1,0);
 return lane;
}

export function stationTerrace(){
 const p=new Press(),up:XYZ=[0,1,0];
 const at=(x:number,z:number,y=0):XYZ=>[x,courtY(z)+y,z];
 const panel=(c:number,x:number,r:number,z:number,t:number,y:number,f=4)=>
  p.face(c,[at(x,z,y),at(r,z,y),at(r,t,y),at(x,t,y)],up,f);

 // Cut the forecourt into the hillside. The two outer benches and the toe
 // descend into the existing terrain, including behind the bento shop.
 for(const [x,r,base,end] of [[12.41,53,0,0],[53,54,0,-1.45],[54,58,-1.45,-2],[58,60,-2,-4.8],
  [60,65,-4.8,-5.6],[65,73,-5.6,-14],[73,84,-14,-28]]){
  const height=(u:number,z:number)=>courtY(z)+base-(u-x)*(base-end)/(r-x);
  const rows=[-69,-56,-46,-36,-17,0,12,37,53,68,84,95];
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i];
   const corner=(u:number,z:number):XYZ=>[u,height(u,z)-.038-Math.max(0,-46-z,z-84)*.64,z];
   const shade=x<53?0x77807d:x===53||x===58?0x79766a:i%2?0x47724b:0x4d7850;
   p.face(shade,[corner(x,a),corner(r,a),corner(r,b),corner(x,b)],up,4);
  }
 }
 // Ground apron meets the shoulder on the highway side, including at both corners.
 for(const [a,b] of [[-46,12],[12,37],[37,53],[53,84]]){
  p.face(0x807968,[at(12.41,a,-.038),at(12.41,b,-.038),at(12.41,b,-2.2),at(12.41,a,-2.2)],[-1,0,0],4);
 }
 const loop=busLoop();
 for(let i=1;i<loop.length;i++){
  const a=loop[i-1],b=loop[i];
  const offset=(v:Section,d:number,h:number)=>at(v.x-v.dz*d,v.z+v.dx*d,h);
  const strip=(c:number,l:number,r:number,u:number,v:number,h:number,f:number)=>
   p.face(c,[offset(a,l,h),offset(a,r,h),offset(b,v,h),offset(b,u,h)],up,f);
  strip(slate,-a.left,a.right,-b.left,b.right,0,0);
  strip(ivory,-a.left+.08,-a.left+.21,-b.left+.08,-b.left+.21,.022,4);
  strip(ochre,a.right-.22,a.right-.075,b.right-.22,b.right-.075,.025,4);
 }
 // Painted arrows, a green crossing to the bento arcade and the boarding edge.
 const arrow=(x:number,z:number,dx:number,dz:number)=>{
  const v=(a:number,b:number)=>at(x+a*dx-b*dz,z+a*dz+b*dx,.032);
  p.face(ivory,[v(-2,-.18),v(.36,-.18),v(.36,.18),v(-2,.18)],up,4);
  p.face(ivory,[v(.3,-.81),v(2.13,0),v(.3,.81)],up,4);
 };
 arrow(22,48.08,1,0);arrow(46.5,2,0,-1);arrow(33.3,-27.2,-1,0);arrow(20.1,26,0,1);
 panel(ochre,12.48,29,44.97,45.16,.032);
 panel(ivory,12.62,13.1,39.48,44.71,.034);
 panel(0x437e70,18.42,24.58,8.26,11.76,.032);
 for(let i=0;i<8;i++)panel(ivory,18.5+i*.756,18.91+i*.756,8.43,11.59,.052);
 for(const [x,r] of [[18.41,18.94],[23.65,23.1]]){
  p.face(stone,[at(x,8.42,.17),at(r,8.42,.065),at(r,11.59,.065),at(x,11.59,.17)],up,4);
 }
 // Tiled footway along the inside rail, draining towards the driveway.
 for(const [a,b,x,r] of [[-41,-14,16.9,16.9],[-14,-8,16.9,18.41],[-8,12,18.41,18.41],
  [12,20,18.41,18.41],[20,31,18.41,16.55]]){
  p.face(stone,[at(12.51,a,.166),at(x,a,.166),at(r,b,.166),at(12.51,b,.166)],up,4);
  panel(ochre,15.78,16.09,a,b,.18);
  p.face(0xaaa597,[at(x,a,.166),at(r,b,.166),at(r,b,-.052),at(x,a,-.052)],[1,0,0],4);
 }
 p.face(0xaaa597,[at(12.51,31,.166),at(16.55,31,.166),at(16.55,31,-.06),at(12.51,31,-.06)],[0,0,1],4);
 panel(ochre,15.78,18.41,9.84,10.13,.185);
 panel(ochre,15.78,18.41,1.88,2.17,.185);
 panel(ochre,15.78,27.31,-33.81,-33.48,.193);
 panel(ochre,27,27.31,-34.67,-33.48,.194);
 // Shallow shade under the stopped coach and taxi.
 panel(0x263342,18.81,21.47,-7.06,3.05,.035,0);
 panel(0x303943,19.06,21.09,-13.82,-9.31,.035,0);
 return p.finish();
}
