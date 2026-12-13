import {arcade} from './street-art';
import {Kit,onRoad,vehicle} from '../../src/homeward/kit';
import {sample} from '../../src/homeward/route';
import {iron,pale} from '../../src/homeward/places';
import {bikeway,cycleway} from '../../src/homeward/network';
import {rand} from './land';

const coats=[0x268787,0xea7941,0xe34738,0x405e92,0xffc345,0xebead8,0xb0536a];
const paint=[0xd05743,0xf8efcd,0x448194,0xffab58,0x414d5d];
const shades=[0x247776,0xa44637,0x3b597e,0xae702e,0x40824d];
const tiles=[0xe1cbb2,0x9db5ab,0xbb8a6d,0xdcb77d,0xabbfc3,0xd3b398];
export function person(k:Kit,pose:'walk'|'wave'|'work'|'stand'|'swim'='stand',coat=coats[Math.floor(rand()*coats.length)]){
 const walking=pose==='walk',working=pose==='work',wet=pose==='swim';
 const skin=0xbc805a,head=working?1.43:1.61,z=working?.32:0;
 k.orb(skin,0,head,z,.36,.4,.35);
 k.orb(0x302d2d,0,head+.105,z-.04,.382,.248,.36);
 if(working){
  k.pole(0xd8aa5d,0,head+.16,z,.77,.064);
  k.cone(0xf2cf83,0,head+.28,z,.55,.24);
 }
 k.shape(2,coat,0,1.064,z*.52,.56,.79,.41,0,working?.39:0);
 for(const t of [-1,1]){
  if(!wet)k.beam(0x36495e,k.at(t*.125,.83,0),k.at(t*.15,.058,walking?.28*t:.01),.171,.22);
  const reach=pose==='wave'&&t===1;
  k.beam(skin,k.at(.225*t,1.31,z*.81),k.at(t*(reach||wet?.58:.34),reach?1.88:wet?1.17:.78,working?.59:walking?-.25*t:.09),.149,.16);
 }
}
export function tin(k:Kit,w:number,d:number,y:number,c:number){
 k.box(c,0,y,0,w,.34,d,0,.072);
 for(let i=1;i<w;i+=1.1)k.box(iron,i-w/2,y+.18,0,.064,.092,d,0,.072);
}
const zones=[
 {start:60,end:396,uses:['海口冰菓','住','旅社','早點','住','機車行','住','麵店'],set:15},
 {start:537,end:826,uses:['民宿','住','海味小館','冷飲','住','泳具','旅社'],set:20},
 {start:986,end:1295,uses:['住','租車','早餐','住','冰店','旅社','住','藥局'],set:25},
 {start:1666,end:1710,uses:['民宿','住','陶藝','住','茶行','咖啡'],set:20},
 {start:1892,end:2198,uses:['住','五金','住','住','診所','住','燒餅'],set:20},
 {start:2630,end:2942,uses:['住','魚丸','魚具','住','修配','南北貨','住'],set:16},
 {start:3100,end:3360,uses:['漁港麵店','海產','冰廠','住','海釣','魚行','船具'],set:17},
 {start:3568,end:3750,uses:['住','魚行','住','五金','住','住'],set:19},
 {start:17740,end:17928,uses:['民宿','住','海鮮','住','茶舖','住'],set:19},
];
export function street(k:Kit,art?:Kit){
 for(const [zone,{start,end,uses,set}] of zones.entries()){
  const port=zone===5||zone===6||zone===7;
  let s=start,prev=-1,j=0;
  while(s<end-10){
   const convenience=zone===0&&j===4;
   const use=convenience?'山海便利商店':uses[j%uses.length],shop=use!=='住';
   const w=convenience?14:6+rand()*4.5,d=9.4+rand()*4;
   const p=sample(s+w/2),recess=rand()*1.56+(convenience?2.8:j%6===2?1.9:0);
   const lot=onRoad(k,s+w/2,set+recess+5.7+d/2,0,Math.PI/2+(rand()-.5)*.038);
   // Keep each arcade apron flush with the street, including recessed shops
   // behind the school cycleway and the harbour parking row.
   const centre=s+w/2,school=centre>=bikeway.start&&centre<=bikeway.end;
   const reach=set+recess+5.7-(school?cycleway(centre)+1.7:15.85);
   lot.p.y=p.y-.16;
   let style=(j+zone+Math.floor(rand()*4))%tiles.length;
   if(prev===style)style=(style+2)%tiles.length;
   prev=style;
   const floors=convenience?2:port&&j%5===3?1:2+Math.floor(rand()*(zone>2?2:3));
   const y=4.26+(floors-1)*3.18,c=tiles[style],shade=convenience?0x11705d:shades[(zone+j*3)%5];
   const face=lot.child(0,0,d/2);
   lot.box(c,0,(y-5)/2,0,w,y+5,d);
   const apron=Math.max(7.2,reach);
   face.box(0xbdb5a0,0,-1.88,apron*.5,w+.28,4,apron);
   const dusk=start>17000;
   face.box(shop?0x314d51:iron,0,1.94,.04,w-.59,3.58,.18);
   if(dusk&&shop)for(const t of [-1,1]){
    face.shape(7,j%3===1?0x9bf5ff:0xffb762,t*w*.22,2,.15,w*.39,2.68,.08);
    face.shape(7,0xffe2a5,t*w*.25,3.51,3.38,w*.45,.18,.32);
   }
   for(const t of [-1,1]){
    face.box(c,t*(w*.5-.29),2,2.93,.5,4,.61);
    face.box(pale,t*w*.165,1.85,.172,.12,3.54,.12);
   }
   face.box(c,0,3.91,1.56,w,.53,3.61);
   // A recessed arcade under projecting tiled balconies. Outdoor units attach to side walls.
   for(let level=1;level<floors;level++){
    const h=5.8+(level-1)*3.18,depth=1.63+(style%3)*.32;
    face.box(c,0,h,depth/2,w,3.21,depth);
    lot.box(0x4b626a,0,h,0,w+.066,1.68,d*.6);
    for(const x of [-1,1])lot.box(c,x*w*.5,h,.6,.19,1.71,.31);
    face.box(0x3e606a,0,h,depth,w*.79,1.94,.14);
    if(dusk&&(j+level)%3!==0)
     face.shape(7,(j+level)%4?0xffca79:0x9eefff,j%2?w*.19:-w*.19,h,depth+.1,w*.33,1.74,.07);
    face.box(pale,0,h,depth+.1,.17,2,.12);
    face.box(c,0,h-.79,depth+.58,w-.19,.79,1.12);
    face.box(iron,0,h-.28,depth+1.11,w-.22,.12,.12);
    for(let r=0;r<4;r++)face.box(pale,0,h-1.13+r*.22,depth+1.15,w-.22,.025,.035);
    if((j+level)%3!==0||port){
     const x=(style%2?1:-1)*(w*.5-.89);
     face.box(0xe4dec9,x,h+.28,depth+.41,1.22,.81,.72);
     face.shape(1,iron,x-.15,h+.28,depth+.801,.61,.08,.61,0,Math.PI/2);
    }
   }
   lot.box(pale,0,y,.83,w+.12,.39,d+2.12);
   if(port||j%3!==0){
    lot.box(iron,0,y+.53,-.35,w*.86,1.13,d*.63);
    tin(lot,w*.96,d*.81,y+1.18,style%2?0x457577:0x9f5242);
   }
   if(j%4!==2)lot.pole(0xc0cbc9,w*.28,y+1.76,-d*.29,1.55,2.85);
   if(shop){
    face.box(shade,0,4,3.47,w,1.15,.44);
    face.sign(use,shade,0,4,3.72,w-.16,1.12);
    if(port||j%3===0||convenience){
     const f=face.child(w*.38,5.87,4.36,-Math.PI/2);
     f.box(iron,0,0,0,1.42,4.67,.29);
     f.sign(convenience?'便利商店':use,shade,0,0,.16,1.34,4.57);
     f.sign(convenience?'便利商店':use,shade,0,0,-.16,1.34,4.57,Math.PI);
    }
    if(convenience)face.box(0xf4b842,0,3.26,3.48,w,.29,.43);
    else if(port||j%3===1){
     face.box(shade,0,3,3.22,w-.4,.25,2.47,0,.16);
     for(let x=.71;x<w-.6;x+=1.06)face.box(pale,x-w/2,3.02,3.22,.33,.268,2.47,0,.16);
     face.box(0xb59767,-1,.68,2.3,2.63,1.21,1.22);
    }
   }
   if(art){
    arcade(art,face,w,floors,style,j+zone,shop,dusk);
    if(!j&&[0,1,5,8].includes(zone)){
     const wall=new Kit(art.write,face.p,face.h,art.label);
     wall.sign(['潮汐街口','海風浴場','','','','白帆朝市','','','風口庄'][zone],0x164963,w*.5+.032,2.18,-d*.5,d-.35,3.89,-Math.PI/2);
    }
   }
   const count=convenience?6:shop?1+j%3:j%2;
   for(let i=0;i<count;i++){
    const a=face.child(-w*.39+1.28*i,.13,5.6+rand()*.52,.25+rand()*.32);
    vehicle(a,'scooter',paint[(j+zone+i)%5],convenience&&i===1);
   }
   if(shop||j%3===1){
    person(face.child(w*.21,.13,2.31,rand()*2),'stand');
    if(shop&&j%3!==1)person(face.child(.22,.13,3.66,1.7),'walk');
    if(convenience)for(let i=0;i<4;i++)person(face.child(2+i,.13,4+rand()*1.8,rand()*3),i===2?'wave':'stand');
   }
   const gap=1+Math.abs(p.k)*45*w+(j%6===4||rand()<.096?6+rand()*6:rand()*.88);
   s+=w+gap;j++;
  }
 }
}
