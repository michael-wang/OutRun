import * as T from 'three';
import {printedPanels,type Panel} from './market-signs';

const boat:Panel=[4,4,438,102],pennant:Panel=[452,4,219,102],number:Panel=[681,4,337,102];
const ice:Panel=[4,114,406,178],repair:Panel=[418,114,406,178],crate:Panel=[832,114,186,82];
const canvas:Panel=[4,301,406,202],soup:Panel=[418,301,406,202],catchTag:Panel=[832,204,186,88];
const cart:Panel=[832,301,186,83],fish:Panel=[832,392,186,111];

function sheet(){
 if(typeof document==='undefined')return null;
 const root=document.createElement('canvas');root.width=1024;root.height=512;
 const c=root.getContext('2d')!,cream='#fff3d4',navy='#072f51',blue='#007597',sun='#ff5126',gold='#ffc44a',aqua='#14b6bc';
 function rect(x:number,y:number,w:number,h:number,col:string){c.fillStyle=col;c.fillRect(x,y,w,h);}
 function disc(x:number,y:number,r:number,col:string){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();}
 function path(d:string,col:string){c.fillStyle=col;c.fill(new Path2D(d));}
 function text(s:string,x:number,y:number,size:number,width:number,col:string){
  c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
  c.font='900 '+size+'px "Arial Black","Microsoft JhengHei","Noto Sans TC",sans-serif';
  c.fillText(s,x,y,width);
 }
 function draw([u,v,w,h]:Panel,col:string,art:()=>void){
  c.save();c.translate(u,v);rect(-2,-2,w+4,h+4,col);
  c.beginPath();c.rect(0,0,w,h);c.clip();art();c.restore();
 }
 function surf(y:number){
  for(const [i,col] of [aqua,cream,navy].entries()){
   c.save();c.translate(-8*i,y+10*i);path('M-22 0 Q0 -25 32 0 T96 0 T160 0 T224 0 T288 0 T352 0 T416 0 T480 0 V70 H-22Z',col);c.restore();
  }
 }
 draw(boat,cream,()=>{
  disc(55,49,41,sun);path('M20 67Q51 52 59 10L60 67Z M67 32L87 67H67Z',cream);
  text('滿 潮 壹 號',266,55,76,313,navy);rect(0,94,438,8,blue);
 });
 draw(number,navy,()=>{text('CT4 - 0628',168,52,58,319,cream)});
 draw(pennant,'#cf2717',()=>{
  disc(54,54,42,gold);surf(78);text('大漁',140,42,63,133,cream);
 });
 draw(ice,blue,()=>{
  for(let i=0;i<6;i++){
   c.save();c.translate(76,80);c.rotate(i*Math.PI/3);rect(-5,-67,10,67,cream);
   path('M-28 -47L0 -26L28 -47V-36L0 -14L-28 -36Z',cream);c.restore();
  }
  text('白帆製冰',274,62,60,239,cream);text('碎冰・冰柱',274,119,36,222,gold);surf(164);
 });
 draw(repair,'#f9bf40',()=>{
  disc(82,86,72,navy);
  for(let i=0;i<3;i++){
   c.save();c.translate(82,86);c.rotate(i*2*Math.PI/3);
   path('M0 0C-41 -31 -15 -79 22 -52Q45 -27 0 0',cream);c.restore();
  }
  disc(82,86,14,sun);text('海生',277,54,77,209,navy);text('船 機 修 理',277,127,39,221,navy);
 });
 draw(crate,cream,()=>{text('白帆鮮魚',93,43,44,177,navy);rect(0,72,186,10,sun)});
 draw(catchTag,navy,()=>{text('卸魚區',93,46,52,169,cream)});
 draw(canvas,'#12694e',()=>{
  for(let i=0;i<11;i++)rect(i*39,0,18,23,cream);
  text('順風帆布',203,89,81,366,cream);text('船篷・網具・修補',203,158,32,321,gold);
 });
 draw(soup,'#c43825',()=>{
  disc(86,102,70,cream);path('M32 98H143Q87 202 32 98Z',navy);
  for(let i=0;i<3;i++){c.save();c.translate(57+i*27,38);path('M5 0Q-8 22 9 32L7 51Q25 31 12 21Z',sun);c.restore();}
  text('港邊',278,60,62,189,cream);text('魚湯',278,140,82,186,gold);
 });
 draw(cart,'#094579',()=>text('白帆  08',92,43,45,169,cream));
 draw(fish,cream,()=>{disc(60,48,37,sun);path('M17 58Q66 8 138 46L171 21L166 53L173 78L133 67Q73 94 17 58Z',navy);disc(51,52,5,cream);surf(96)});
 const map=new T.CanvasTexture(root);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function quaySigns(){
 return {...printedPanels(sheet,'白帆 · 船名與港街招牌'),boat,pennant,number,ice,repair,crate,canvas,soup,catchTag,cart,fish};
}
export type QuaySigns=ReturnType<typeof quaySigns>;
