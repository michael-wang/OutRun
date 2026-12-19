import * as T from 'three';
import {printedPanels,type Panel} from './market-signs';

// One sheet for the farms, tea works and village. The large emblems read
// through the bends, the smaller enamel boards identify individual trades.
const cabbage:Panel=[4,4,501,124],dairy:Panel=[517,4,502,124],tea:Panel=[4,136,501,124];
const station:Panel=[517,136,502,124],milk:Panel=[4,268,244,110],produce:Panel=[256,268,249,110];
const cup:Panel=[517,268,246,110],kiln:Panel=[771,268,248,110],garden:Panel=[4,386,501,122];
const shelter:Panel=[517,386,246,122],snack:Panel=[771,386,248,122];

export function ridgeSheet(){
 if(typeof document==='undefined')return null;
 const page=document.createElement('canvas');page.width=1024;page.height=512;
 const c=page.getContext('2d')!,ink='#133447',white='#fff3d7',gold='#ffc65f',leaf='#17584c',red='#ad3c22',sea='#115688';
 function path(col:string,d:string){c.fillStyle=col;c.fill(new Path2D(d))}
 function oval(col:string,x:number,y:number,w:number,h:number,angle=0){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
 }
 function enamel([u,v,w,h]:Panel,title:string,bg:string,color:string,icon?:()=>void){
  c.save();c.translate(u,v);c.fillStyle=bg;c.fillRect(-2,-2,w+4,h+4);
  c.strokeStyle=color;c.lineWidth=2.6;c.strokeRect(6,6,w-12,h-12);
  if(icon)icon();
  const start=icon?124:0;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
  c.font='900 '+(w<300?63:82)+'px "Microsoft JhengHei","Noto Sans TC",sans-serif';
  c.fillText(title,(w+start)/2,h*.54,w-start-30);c.restore();
 }
 enamel(cabbage,'雲頂菜行',leaf,white,()=>{
  oval('#90cc42',68,58,41,40);oval('#d0ed79',67,49,26,27);
  path('#51a952','M18 52Q78 54 79 106Q24 104 18 52M117 45Q118 95 72 105Q73 66 117 45');
  path(white,'M30 64Q53 69 66 91Q85 65 106 59L69 103Z');
 });
 enamel(dairy,'山谷牧場',sea,white,()=>{
  for(const x of [30,108])oval(ink,x,42,20,11,x>50?-.4:.4);
  oval(white,69,59,41,46);oval(ink,48,46,16,24,.5);
  oval(white,51,51,4,5);oval(ink,84,51,4,5);oval('#ffa380',69,84,37,22);
  for(const x of [55,82])oval(ink,x,84,5,6);
 });
 function sprout(){
  oval(gold,66,61,47,47);oval(leaf,55,54,11,25,-.65);oval(leaf,85,47,10,24,.74);
  path(leaf,'M24 76Q34 57 66 73T108 70Q97 104 71 92Z');
  path(white,'M30 78Q43 64 66 77T105 74Q90 96 65 83T30 78');
 }
 enamel(tea,'望海茶莊','#43271f',gold,sprout);
 enamel(station,'雲頂集貨場',red,white);
 enamel(milk,'鮮 乳',white,sea);enamel(produce,'高麗菜',white,leaf);
 enamel(cup,'奉 茶',red,white);enamel(kiln,'焙 茶',ink,gold);
 enamel(garden,'望海茶寮',leaf,white,sprout);
 enamel(shelter,'茶村站',leaf,white);enamel(snack,'茶葉蛋','#7d241d',gold);
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function ridgeSigns(sheet:()=>T.Texture|null){
 return {...printedPanels(sheet,'山路 · 琺瑯招牌'),cabbage,dairy,tea,station,milk,produce,cup,kiln,garden,shelter,snack};
}
export type RidgeArt=ReturnType<typeof ridgeSigns>;
