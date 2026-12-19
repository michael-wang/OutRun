import * as T from 'three';
import {Press,ink,ivory,silver,glass} from './haiching-body';
import {cooler,shop,stop} from './day-signs';
import {point,sample} from './route';
import {localBus} from './day-bodies';
import {pickupBay} from './station-pickup';
import {bayDeck,busX,pickupAt,stationTerrace} from './station-terrace';

const sea=0x00847f,gold=0xffb32a,navy=0x123e5a;
function school(){
 const p=new Press(),ball=new T.SphereGeometry(1,10,6);
 // 95 cm boarding island between the local lane and the cycle path.
 p.box(0x878782,0,.02,0,.95,.16,5.2);
 for(const z of [-2.1,2.1]){
  p.box(sea,.27,1.55,z,.121,3,.121);
  p.bar(sea,[.27,2.15,z],[-.88,2.93,z],.085);
  p.box(gold,.27,.36,z,.18,.56,.18);
 }
 p.box(ivory,-.39,2.91,0,1.55,.15,4.65);
 p.box(sea,-.39,3.04,0,1.63,.2,4.68);
 p.box(gold,-1.206,2.94,0,.04,.053,4.68);
 p.box(navy,-.74,2.95,2.34,2.68,.58,.11,0,.05);
 p.mark(stop,[-.74,2.95,2.402],2.58,.49);
 p.mark(stop,[-1.21,3.04,.4],1.03,.19,-Math.PI/2);
 p.box(navy,.32,1.33,-1.56,.08,1.7,.99);
 p.box(ivory,.262,1.33,-1.56,.045,1.58,.87);
 for(let i=0;i<6;i++){
  p.box(i===2?gold:sea,.228,1.91-i*.209,-1.81,.038,.109,.103);
  p.box(navy,.228,1.91-i*.209,-1.48,.038,.044,.414);
 }
 // Caps, satchels and gym uniforms. Both children wait inside the raised kerb.
 function student(x:number,z:number,bag:number){
  for(const t of [-1,1]){
   p.box(ivory,x+t*.086,.31,z,.1,.4,.1);
   p.box(ink,x+t*.086,.16,z+.022,.13,.104,.214);
   p.bar(0xf7bf90,[x+t*.174,.926,z],[x+t*.223,.687,z+.09],.085);
  }
  p.box(navy,x,.547,z,.32,.21,.221);
  p.box(ivory,x,.797,z,.34,.386,.215,0,.05);
  p.box(bag,x,.798,z-.142,.366,.371,.168,0,.04);
  for(const t of [-1,1])p.box(bag,x+t*.12,.905,z,.045,.199,.249);
  p.add(ball,0xf3ba83,0,[x,1.126,z],[.167,.184,.16]);
  p.add(ball,ink,0,[x,1.16,z-.062],[.183,.178,.144]);
  p.add(ball,gold,0,[x,1.248,z],[.202,.125,.196]);
  p.box(gold,x,1.224,z+.146,.361,.041,.254);
  for(const t of [-1,1])p.box(ink,x+t*.062,1.124,z+.149,.022,.041,.025);
 }
 student(-.151,1.38,0xda4924);student(.145,-.437,0x1879aa);
 return p.finish();
}

function wharf(){
 const p=new Press(),red=0xe94c2a,ice=0xa0e3ec;
 p.box(navy,.13,.04,0,3.5,.19,5.65);
 for(const z of [-2.49,2.49]){
  p.box(silver,1.44,1.63,z,.14,3.24,.14);
  p.bar(navy,[1.44,1.76,z],[-1.32,2.63,z],.081);
 }
 for(let i=0;i<14;i++){
  const z=i*.4-2.6,c=i%2?ivory:0x136f9a;
  p.box(c,0,2.985,z,3.74,.092,.404,0,0,[0,0,.176]);
  p.box(c,-1.83,2.53,z,.082,.33,.4);
 }
 p.box(navy,0,3.015,2.83,3.69,1.64,.13);
 p.mark(shop(true),[0,3.182,2.903],3.55,1.205);
 p.mark(cooler,[0,2.409,2.903],3.55,.363);
 p.box(0x548294,1.53,1.41,0,.12,2.45,4.98);
 for(const z of [-1.7,-.5,.7,1.9])for(let i=0;i<(z<0?4:2);i++){
  const y=.33+.401*i,x=z<0?.17:-.92;
  p.box(i%2?ice:ivory,x,y,z,.918,.369,1.12);
  p.box(i%2?navy:sea,x,y+.169,z,.943,.07,1.16);
  for(const t of [-1,1])p.box(red,x+t*.296,y,z,.037,.379,1.145);
 }
 const fish=new T.SphereGeometry(1,10,5);
 for(const z of [.7,1.9]){
  p.box(sea,-.92,.967,z,.93,.136,1.12);
  for(let i=0;i<3;i++){
   const x=-1.204+i*.294;
   p.add(fish,silver,0,[x,1.052,z],[.123,.099,.373]);
   p.add(fish,glass,0,[x,1.105,z],[.081,.055,.314]);
   p.box(ink,x-.078,1.09,z+.229,.04,.04,.04);
   p.add(fish,navy,0,[x,1.06,z-.354],[.126,.049,.083]);
  }
 }
 return p.finish();
}

export function dayStops(scene:T.Scene,mesh:(g:T.BufferGeometry)=>T.Mesh,panes:()=>T.Mesh){
 function corner(s:number,x:number,name:string,geometry:T.BufferGeometry){
  const obj=mesh(geometry);obj.name=name;obj.visible=false;
  point(s,x,0,obj.position);obj.rotation.y=-sample(s).h;
  scene.add(obj);
  return (player:number)=>{obj.visible=s-player<310&&player-s<85;};
 }
 const schoolStop=corner(1482,15.48,'62 · 海風國小站',school());
 const fishStop=corner(3418,14.08,'白帆鮮魚 · 漁港取貨口',wharf());
 // This is a parked service on the upper forecourt, outside the traffic pool.
 const bay=mesh(pickupBay());
 bay.name='62 · 山海車站接送區';
 point(pickupAt,0,0,bay.position);bay.rotation.y=-sample(pickupAt).h;
 const terrace=mesh(stationTerrace());
 terrace.position.copy(bay.position);terrace.rotation.y=bay.rotation.y;
 terrace.name='山海車站 · 上站迴車道';terrace.castShadow=false;
 terrace.visible=false;scene.add(terrace);
 const bus=mesh(localBus(1,true));
 bus.position.set(busX,bayDeck+.02,-2);
 bus.rotation.y=Math.PI;
 bus.add(panes());bay.add(bus);bay.visible=false;scene.add(bay);
 return (s:number)=>{
  schoolStop(s);fishStop(s);
  bay.visible=s>pickupAt-360&&s<pickupAt+105;
  terrace.visible=s>pickupAt-650&&s<pickupAt+255;
 };
}
