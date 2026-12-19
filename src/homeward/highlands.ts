import * as T from 'three';
import {Kit,onRoad,type Label} from './kit';
import {sample} from './route';
import {ridgeSheet,ridgeSigns,type RidgeArt} from './ridge-signs';
import {teaHills,teaWorks,teaVillage} from './tea-country';

const cream=0xffefd5,sky=0x71afbb,iron=0x314252,blue=0x135d93,white=0xf9f9ec;
const brick=0xb63927,green=0x156654,steel=0xaebdc0,gold=0xffaf23,half=Math.PI/2;

// Keep the face of the beds stepped rather than flattening the cut slope.
function cabbage(p:Kit,x:number,y:number,z:number,i:number){
 p.shape(6,i%3?0x61a147:0x49914e,x,y,z,1.32,.66,1.29,i);
 p.shape(6,i%2?0xc8e977:0xb4e26f,x,y+.36,z,.933,.92,.96,i);
 p.shape(6,0x87c851,x-.34,y+.17,z+.18,.52,.89,.93,0,0,.59);
}
function rows(k:Kit,lo:number,hi:number,side:number,compact:boolean){
 for(let i=0;i<4;i++){
  for(let s=lo+i*6;s<hi-i*5;s+=10){
   const d=22+i*7.9+1.79*Math.sin(s*.036),p=onRoad(k,s,side*d);
   p.p.y=sample(s).y+(side===1?[.04,1.13,3.09,6.56]:[.09,.63,1.65,3.87])[i];
   const incline=Math.atan(sample(s).g);
   p.box(0x798242,0,-1.61,0,8.58,3.36,10.67,0,incline);
   p.box(0x906642,0,.07,0,7.81,.29,10.62,0,incline);
   for(const t of [-1,0,1]){
    const x=t*2.23;
    p.box(0x728333,x,.46,0,1.78,.75,10.51,0,incline);
    if(t!==-side||i>0)continue;
    const n=compact?4:6;
    for(let j=0;j<n;j++){
     const z=(j+.5)*10/n-5;
     cabbage(p,x,.84-z*sample(s).g,z,j);
    }
   }
  }
 }
}
// A short-wheelbase island truck. Vegetable baskets ride inside the rails,
// while the dairy chassis carries a horizontal stainless collection tank.
function hauler(p:Kit,art:RidgeArt,milk:boolean){
 const paint=milk?white:0x1056a3;
 p.box(iron,0,.64,-.15,2.21,.4,5.76);
 p.box(paint,0,1.77,1.86,2.47,2.12,2.06);
 p.box(0x18364b,0,2.24,1.86,2.51,.95,2.13);
 p.box(paint,0,2.83,1.86,2.6,.21,2.21);
 p.box(steel,0,.77,2.99,2.65,.25,.29);
 p.box(blue,0,1.37,2.917,2.51,.23,.091);
 p.box(iron,0,1.04,2.949,1.32,.32,.17);
 for(const t of [-1,1]){
  for(const z of [-2.07,1.82]){
   p.shape(1,0x162029,t*1.11,.564,z,1.12,.38,1.12,0,0,half);
   p.shape(1,steel,t*1.11,.564,z,.66,.426,.66,0,0,half);
  }
  p.box(paint,t*1.22,2.21,2.87,.1,1.16,.111);
  p.box(iron,t*1.5,2.14,2.64,.17,.54,.31);
  p.box(iron,t*1.38,2.36,2.64,.31,.08,.1);
  p.shape(5,0xffefc0,t*.941,1.07,2.95,.48,.258,.131);
 }
 p.box(paint,0,1.02,-1.25,2.52,.31,4.06);
 if(milk){
  p.shape(1,steel,0,2.18,-1.27,2.33,3.64,2.33,0,half);
  for(const z of [-3.05,-2.48,-1.24,-.06,.49])p.shape(1,blue,0,2.18,z,2.39,.119,2.39,0,half);
  p.pole(iron,0,3.43,-1.17,.72,.22);
  const a=p.child(-1.213,2.12,-1.24,half);
  a.box(white,0,0,0,2.54,1.19,.106);
  art.put(a,art.milk,0,0,.064,2.5,1.15);
 }else{
  for(const t of [-1,1])p.box(blue,1.23*t,1.43,-1.25,.1,.74,4.14);
  for(const z of [-2.47,-1.22,.02]){
   p.box(gold,0,1.82,z,2.31,1.36,1.16);
   p.box(0xda5816,0,1.86,z,2.33,.124,1.21);
   for(const t of [-1,1])cabbage(p,t*.54,2.48,z,1);
  }
  art.put(p.child(-1.29,1.51,-1.26,half),art.cabbage,0,0,0,2.67,.66);
 }
}
function warehouse(a:Kit,art:RidgeArt,milk:boolean){
 const roof=milk?brick:0x32797e;
 a.box(0x91846d,0,-4.46,0,37,9,26);
 a.box(milk?0xb24e34:cream,0,4.82,-4,34,9.78,15.5);
 for(const t of [-1,1]){
  a.box(roof,0,10.82,-4+t*4.81,36.4,.431,10.23,0,t*.267);
  a.box(cream,0,9.35,-4+t*9.61,36.6,.41,.34);
  a.box(0x18384a,17*t,6.81,-4,.23,1.93,12.52);
  for(let j=-3;j<=3;j++)a.box(white,17.18*t,6.81,-4+j*1.96,.23,2.23,.15);
 }
 a.box(white,0,12.31,-4,36.46,.23,.47);
 for(const x of [-11,0,11]){
  a.box(iron,x,3.01,3.91,9.28,6.02,.33);
  a.box(milk?cream:sky,x,7.52,3.88,9.56,1.77,.24);
  for(let j=-2;j<=2;j++)a.box(iron,x+j*1.8,7.51,4.03,1.66,1.47,.21);
  for(let j=0;j<4;j++)a.box(steel,x,5.84-.32*j,4.13,9.11,.26,.18);
  a.shape(5,0xfff0bd,x,4.84,8,5.21,.129,.33);
 }
 a.box(roof,0,5.99,7.44,36,.37,7.63,0,.133);
 for(const x of [-16.52,-5.41,5.41,16.52]){
  a.box(milk?cream:green,x,2.75,10.48,.39,5.61,.41);
  for(let j=0;j<4;j++)a.box(j%2?iron:gold,x,.39+j*.34,10.48,.426,.29,.45);
 }
 const sign=milk?art.dairy:art.cabbage;
 a.box(cream,0,9.11,8.11,23.13,5.79,.55);
 art.put(a,sign,0,9.11,8.421,22.76,5.52);
 for(const t of [-1,1])a.box(iron,10*t,6.12,8.1,.21,1.15,.21);
 const end=a.child(17.41,4.96,-4,-half);
 end.box(cream,0,0,0,14.47,3.77,.44);
 art.put(end,sign,0,0,.24,14.31,3.61);
}
export function highFarm(k:Kit,art:RidgeArt,compact:boolean){
 rows(k,8730,8860,-1,compact);
 rows(k,9010,9160,1,compact);
 rows(k,9250,9340,1,compact);
 const yard=onRoad(k,9206,41,0,1.12);yard.p.y=sample(9206).y+2.15;
 warehouse(yard,art,false);
 hauler(yard.child(-9,.09,9,-.86),art,false);
 for(let j=0;j<10;j++){
  const x=(j%5)*2.09+.39,z=j<5?6.86:9.24,h=1+j%3;
  for(let i=0;i<h;i++){
   yard.box(i%2?0xe9781b:gold,x,.55+i*.928,z,1.942,.91,1.57);
   for(let u=-2;u<=2;u++)yard.box(0xa24b14,x+.347*u,.59+i*.928,z+.8,.21,.29,.042);
  }
  for(const t of [-1,1])cabbage(yard,x+.45*t,h*.928+.23,z,1);
 }
 yard.box(cream,10.84,5.37,11.28,11.1,2.64,.22);
 art.put(yard,art.station,10.84,5.37,11.41,11,2.6);
 // Open sided blue-net grading shed on the service yard.
 const shed=yard.child(13.32,0,10.4);
 for(let j=-2;j<=2;j++)shed.box(j%2?cream:green,j*1.36,3.52,0,1.366,.14,5.1,0,.28);
 shed.box(green,0,.86,1.49,6.18,1.64,1.92);
 art.put(shed,art.produce,0,.97,2.49,3.44,1.42);
 for(let i=-2;i<=2;i++)cabbage(shed,i*1.19,1.97,1.44,i);
 // Follow the lower ring of the existing municipal tank. Keep the sign,
 // roof, antenna and position of the tower intact.
 const tower=onRoad(k,9510,60);tower.p.y=213.23;
 for(let i=0;i<16;i++){
  const a=tower.child(0,0,0,i*Math.PI/8);
  a.box(0x147572,0,26.28,13.36,1.08,9.57,.73,0,.467);
  a.box(0xe27135,0,21.32,11.36,1.14,.82,.88);
 }
 for(const h of [5.3,18.99]){
  tower.pole(0x188489,0,h,0,h<10?25.9:18.5,1.21);
  tower.pole(cream,0,h+.86,0,h<10?26.1:18.66,.49);
 }
 // Compact nursery tunnels climbing the near bank.
 for(let j=0;j<3;j++){
  const a=onRoad(k,8940+j*31,32,0,.04);a.p.y=sample(8940+j*31).y+1.71;
  a.box(0x718540,0,-1.73,0,11,3.5,27.42);
  a.box(0x96b8af,0,1.31,0,10.5,2.73,26.96);
  for(let i=-2;i<=2;i++)a.box(i%2?0xb0d8d2:0xc6e0da,i*2,4-i*i*.33,0,2.48,.251,27,0,0,-i*.28);
  for(const z of [-13.44,-6.72,0,6.72,13.44]){
   for(let i=-2;i<=2;i++)a.box(0x408b88,i*2,4.14-i*i*.33,z,2.48,.157,.16,0,0,-i*.28);
   a.box(steel,-5.28,1.41,z,.18,3,.18);
  }
  a.box(0x326457,0,1.71,13.5,4.5,3.51,.19);
 }
}

export function pasture(k:Kit,art:RidgeArt){
 // Place the collection barn behind the cows; the gap between the two
 // original fence runs stays open. No fence or cattle are replaced.
 const barn=onRoad(k,10344,62,0,.72);barn.p.y=226.7;
 warehouse(barn,art,true);
 // Retaining wall, weep holes and a rail on the edge of the loading apron.
 barn.box(0x908b73,0,-2.41,13.12,37,4.88,.39);
 for(let i=-6;i<=6;i++){
  barn.box(cream,i*2.96,.62,13.09,.15,1.17,.14);
  barn.box(iron,i*2.96,-1.36,13.36,.37,.23,.11);
  if(i%2===0)barn.box(0x646753,i*2.96,-2.4,13.34,.25,4.89,.34);
 }
 for(const y of [.64,1.18])barn.box(cream,0,y,13.14,36.75,.12,.16);
 hauler(barn.child(7.3,.09,9.76,-1.41),art,true);
 for(const x of [-10.6,10.6]){
  barn.box(cream,x,13.56,-4,5.44,3.33,5.72);
  for(let i=0;i<4;i++)barn.box(0x65392d,x,12.91+i*.59,-4,5.65,.312,5.94);
  barn.pole(white,x,15.06,-4,8.95,.34);
  barn.cone(0xad3523,x,16.53,-4,9.16,2.84);
 }
 for(let j=0;j<6;j++){
  const x=-13+j%3*3.15,y=1.51+Math.floor(j/3)*2.82;
  barn.shape(1,0xe8b153,x,y,9.43,2.91,2.84,2.91,0,half);
  barn.shape(1,0xbe773c,x,y,10.87,1.51,.09,1.51,0,half);
 }
 const shop=onRoad(k,10332,28,0,1.1);shop.p.y=222.86;
 shop.box(0x8b795e,0,-1.66,0,19,3.39,11);
 shop.box(white,0,2.59,-.98,14.91,5.08,6.69);
 shop.box(blue,0,4.96,-.98,15.38,.36,7.12);
 shop.box(blue,0,.59,-.98,15.04,1.14,6.82);
 const flank=shop.child(7.49,2.58,-1,-half);
 flank.box(iron,0,0,0,5,2.32,.14);
 for(let i=-1;i<=1;i++)flank.box(sky,i*1.6,0,.08,1.46,2,.07);
 flank.box(blue,0,1.36,.33,5.4,.17,1.13,0,.25);
 shop.box(blue,0,4.02,2.47,15.13,1.08,.38);
 shop.box(iron,0,2.16,2.44,10,2.36,.2);
 for(let j=-6;j<=6;j++)shop.box(j%2?blue:white,j*1.22,3.61,3.84,1.23,.18,3.73,0,.26);
 shop.box(blue,0,.73,3.21,10,1.46,1.87);
 art.put(shop,art.dairy,0,.79,4.17,5.84,1.36);
 // Enamel milk bottle, matching the signwriting on the tanker.
 shop.pole(white,0,9.47,-.71,5.4,9.12);
 shop.cone(white,0,15.56,-.71,5.4,3.19);
 shop.pole(white,0,15.83,-.71,3.28,2.43);
 shop.pole(brick,0,17.29,-.71,3.71,.71);
 for(const y of [6.55,12.72])shop.pole(blue,0,y,-.71,5.46,.517);
 const badge=shop.child(0,9.6,-.71,-.47);
 badge.box(white,0,0,2.68,4.63,2.32,.16);
 art.put(badge,art.milk,0,0,2.78,4.58,2.23);
 for(let j=-4;j<=4;j++){
  shop.pole(cream,j*.82,1.86,3.67,.421,.778);
  shop.pole(brick,j*.82,2.31,3.67,.33,.158);
 }
 for(let j=0;j<4;j++){
  const a=onRoad(k,10168+j*14,-26-j%2*3,.28,.48);
  for(let i=0;i<3;i++){
   a.shape(1,0xe1b764,i*2.66,1.02,0,2.48,2.31,2.48,0,half);
   a.shape(1,0xfad883,i*2.66,1.02,1.17,1.89,.08,1.89,0,half);
  }
 }
}

type Draw=(k:Kit,art:RidgeArt,compact:boolean,labels:Label[])=>void;
export function highlands(scene:T.Scene,model:(draw:(k:Kit)=>void)=>T.Group,labels:Label[],compact:boolean){
 const sites:[number,number,string,Draw][]=[
  [7870,9930,'雲頂 · 高山蔬菜',highFarm],
  [9270,11030,'雲頂 · 山谷牧場',pasture],
  [10580,12680,'望海 · 茶寮',teaHills],
  [11880,13490,'望海 · 茶莊',teaWorks],
  [12810,14980,'望海 · 雨中茶村',teaVillage],
 ];
 let sheet:T.Texture|null=null;
 const sections=sites.map(([from,to,name,draw])=>{
  let root:T.Group|undefined,panels:ReturnType<RidgeArt['build']>|undefined;
  return (s:number)=>{
   if(s>=from&&s<to){
    if(!root){
     const art=ridgeSigns(()=>sheet??=ridgeSheet());
     root=model(k=>draw(k,art,compact,labels));
     root.name=name;panels=art.build();root.add(panels);scene.add(root);
    }
   }else if(root&&panels){
    root.removeFromParent();root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});
    panels.geometry.dispose();panels.material.dispose();root=undefined;panels=undefined;
   }
   return !!root;
  };
 });
 return (s:number)=>{
  let active=false;
  for(const section of sections)if(section(s))active=true;
  if(!active&&sheet){sheet.dispose();sheet=null}
 };
}
