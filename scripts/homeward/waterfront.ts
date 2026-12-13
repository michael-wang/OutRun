import {Vector3} from 'three';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {berths,iron,pale,red} from '../../src/homeward/places';
import {rand,shore,land,closest} from './land';
import {person,tin} from './street';

export function waterfront(far:Kit,local:Kit,fleet=far){
 // Open harbour on the outside of the left sweep. Set fishing boats broadside on long berths.
 const wharf=onRoad(far,3200),k=onRoad(local,3200);
 wharf.p.y=k.p.y=0;
 wharf.box(0xb2aaa0,-24,-1.29,-55,22,9.7,303);
 wharf.box(iron,-34.8,3.58,-55,.6,.46,303);
 for(let j=0;j<3;j++){
  const p=wharf.child(-86,0,80-j*137);
  p.box(0xbab5a1,0,1.3,0,103,4.6,7);
  for(let i=0;i<8;i++)p.pole(iron,-48+13*i,3.84,2.88,.6,.82);
 }
 const line=new Kit(fleet.write,wharf.p,wharf.h);
 for(const [i,f] of berths.entries()){
  const p=line.child(i<6?-45:-61,0,-f,rand()*.15-.07);
  const paint=[0x267ca1,0xe97545,0x246d68,pale][i%4];
  p.orb(0x213e50,0,.36,0,9.8,5.25,33);
  p.box(paint,0,2,0,8.9,2,27.4);
  p.box(pale,0,3.13,0,9.1,.36,27.8);
  p.box(pale,0,5.05,4,7.5,3.9,11);
  p.box(0x215064,0,6.45,4,7.65,1.4,11.18);
  p.box(paint,0,7.52,4,8.72,.67,12);
  if(i%3!==1){
   p.box(pale,0,8.9,5,6.23,2.79,7.85);
   p.box(0x285063,0,9.43,5,6.44,1.1,8.03);
   p.box(paint,0,10.45,5,7,.55,8.6);
   p.pole(iron,0,11.39,6,.66,1.8);
   p.box(pale,0,12.2,6,3.9,.48,.6);
  }
  p.pole(iron,0,12.5,3,.38,13);
  p.box(iron,0,15.1,3,10,.17,.38);
  p.box(i%2?red:0xffb632,1.61,18.2,3,3.2,1.7,.17);
  p.beam(iron,p.at(0,4,-7),p.at(0,13,-14),.39);
  p.beam(iron,p.at(0,13,-14),p.at(0,17,3),.074);
  for(let j=-11;j<12;j+=3.6)p.orb(0xf49038,4.54,2.4,j,.92,1,1);
  for(const side of [-1,1])person(p.child(side*2.55,3.36,-6+rand()*3,rand()*3),'work');
 }
 // Dock cranes overhang the wet side only. Breakwater beacon closes the view ahead.
 for(const [i,f] of [11,148,291].entries()){
  const p=wharf.child(i===2?-72:-32,3.56,-f);
  if(i===2)wharf.box(iron,-52,1.6,-f,36,3.91,6);
  if(i===2)p.box(0xb0a58b,0,-3.54,0,24,7.09,26);
  p.pole(iron,0,3.4,0,3,7.5);
  p.box(0xf1b335,0,9,0,5,5,6.1);
  p.box(0x355968,0,9.25,0,5.1,1.67,6.22);
  p.beam(0xf5ad36,p.at(0,11,0),p.at(-17,26,3),1.1,1.3);
  p.beam(iron,p.at(-17,26,3),p.at(-17,14,3),.13);
  p.beam(iron,p.at(-17,26,3),p.at(1,17,-1),.2);
  p.box(iron,0,14,0,.61,6,1.3);
 }
 wharf.box(0x978f83,-145,.7,-366,225,5,16);
 wharf.pole(red,-235,9,-366,6,14);
 wharf.pole(pale,-235,16.6,-366,7,2);
 for(let i=0;i<12;i++){
  const p=k.child(-26,3.56,79-i*23);
  for(let j=0;j<4+i%4;j++)p.box(j%3===0?0x328599:pale,j%4*1.39,.55+Math.floor(j/4)*.87,0,1.28,.94,1.05);
  person(p.child(1,0,2,2.9),'work');person(p.child(-2,0,-1.7,-.8),'walk');
  if(i%3===0)vehicle(p.child(-1,0,-7,.08),'van',0x3e7495);
 }
 const hall=onRoad(local,3462,33,0,Math.PI/2);
 hall.box(0xb0ab97,0,-3,0,68,6.5,31);
 hall.box(0xa7b0ab,0,4,-6,65,8.4,14);
 tin(hall,67,26,9.6,0x408485);
 for(let j=-28;j<=28;j+=7){
  hall.pole(iron,j,4.1,11,.45,8.2);
  hall.box(0x72a4a4,j,.74,6,5,1,2);
  person(hall.child(j-1,.27,8,2.2),'work');
 }
 hall.sign('白帆漁港　拍賣場',0x115875,0,8.74,13.23,22,3.53);
 const port=onRoad(local,2996,15.64);
 port.pole(iron,0,3.5,0,.41,7.3);
 port.sign('↖ 白帆漁港',0x116278,0,6.2,.25,8.26,2.03);

 // Beach groups gather under shade or near the wash. Keep the promenade clear of traffic.
 for(let j=0;j<51;j++){
  const n=375+j*34+rand()*24;
  let x=200;
  while(x>-224&&shore(x,n)>0)x-=2;
  const p=new Kit(local.write,new Vector3(x,0,-n));
  for(let i=0;i<3+j%4;i++){
   const swimmer=p.child(-4-rand()*14,-1.06-rand()*.22,rand()*13-7,rand()*6);
   if(shore(swimmer.p.x,-swimmer.p.z)>-1)continue;
   person(swimmer,'swim');
   if(i%3===0)swimmer.pole(i===0?0xffad29:red,0,1.19,0,1.13,.21);
  }
  for(let i=0;i<7;i++){
   const a=p.child(6+rand()*31,0,rand()*20-10,rand()*6);
   const ax=a.p.x,b=-a.p.z;
   if(closest(ax,b).dist<21||shore(ax,b)<3)continue;
   a.p.y=land(ax,b);
   person(a,i%4===0?'wave':'walk');
   if(i===2)a.orb(0xff6a33,1.13,.42,.42,.91,.91);
  }
 }
 for(const start of [341,688,1096,1310,1695,1856]){
  for(let i=0;i<9;i++){
   const p=onRoad(local,start+i*3.12+rand(),-12.9-rand()*2.3,-.066,Math.PI*(i%2));
   person(p,i%4===2?'wave':'walk');
  }
 }
 for(const s of [619,1060,1717]){
  const p=onRoad(local,s,-24);
  p.p.y=land(p.p.x,-p.p.z);
  for(const x of [-1.45,1.45])for(const z of [-1.4,1.4])p.pole(pale,x,1.45,z,.14,5.8);
  p.box(pale,0,3,0,4,.32,4);
  p.box(0xc85038,0,4,0,3,2,2);
  tin(p,5,4.4,5.54,0xf9b236);person(p.child(0,3.21,1.36));
  p.pole(iron,-1.8,6,0,.1,6.1);p.box(red,-1.05,8.4,0,1.5,1.04,.09);
 }
}
