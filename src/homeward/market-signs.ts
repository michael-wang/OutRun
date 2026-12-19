import * as T from 'three';
import type {Kit} from './kit';

// Hand-painted gable, enamel shop signs, door numbers and auction board.
// Their quads share one draw and are released with the harbour.
export type Panel=[number,number,number,number];
const mural:Panel=[4,4,504,248],logo:Panel=[516,4,120,120],badge:Panel=[644,4,120,120];
const clock:Panel=[772,4,248,120],dispatch:Panel=[516,132,504,120];
const fronts=['白帆鮮魚','東岸小卷','阿春魚丸','現撈海產','漁港魚湯','漁會供銷部'];
const bay=(i:number):Panel=>[4+(i%3)*340,260+Math.floor(i/3)*72,332,64];
const tag=(i:number):Panel=>[4+i*113,406,104,101];
function paint(){
 if(typeof document==='undefined')return null;
 const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=768;
 const c=sheet.getContext('2d')!;c.scale(1.5,1.5);
 const navy='#103952',teal='#007779',gold='#ffc15a',red='#e84d2d',milk='#fff3cf',sea='#13a2ae';
 function fill(x:number,y:number,w:number,h:number,color:string){
  c.fillStyle=color;c.fillRect(x,y,w,h);
 }
 function tile([x,y,w,h]:Panel,color:string,draw:()=>void){
  c.save();c.translate(x,y);fill(-2,-2,w+4,h+4,color);
  c.beginPath();c.rect(0,0,w,h);c.clip();draw();c.restore();
 }
 function words(s:string,x:number,y:number,width:number,size:number,color:string){
  c.font='900 '+size+'px "Arial Black","Microsoft JhengHei","Noto Sans TC",sans-serif';
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,width);
 }
 function path(d:string,col:string){c.fillStyle=col;c.fill(new Path2D(d));}
 function circle(x:number,y:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 function waves(){
  for(let i=0;i<3;i++){
   c.save();c.translate(-14*i,15*i);
   path('M-50 0 Q0 -33 50 0 T150 0 T250 0 T350 0 T450 0 T550 0 L560 100 H-50Z',[sea,milk,navy][i]);c.restore();
  }
 }
 tile(mural,milk,()=>{
  circle(116,123,94,red);
  path('M-6 172Q78 66 164 120L221 84L204 133L224 159L165 145Q81 212-6 172Z',navy);
  path('M5 172Q83 175 155 144Q85 197 5 172Z',milk);circle(53,145,7,milk);
  words('白帆鮮魚',359,79,246,58,navy);
  fill(242,126,235,4,red);words('漁 港 直 送',360,158,235,33,teal);
  c.translate(0,209);waves();
 });
 tile(logo,teal,()=>{
  circle(60,60,55,milk);circle(60,60,51,teal);circle(82,39,14,gold);
  path('M21 71 Q56 51 59 15 L59 71 Z M64 30L90 71H64Z M22 76H96L83 86H35Z',milk);
  path('M32 90Q45 84 60 90 T88 90Q60 108 32 90Z',gold);
 });
 tile(badge,red,()=>{
  c.strokeStyle=milk;c.lineWidth=4;c.strokeRect(6,6,108,108);
  words('朝',59,34,86,48,milk);words('市',59,84,86,48,milk);
 });
 tile(clock,'#102232',()=>{
  words('今日拍賣',124,24,214,32,gold);
  fill(14,45,220,2,'#49716e');words('05 : 30',124,84,207,55,'#ff8132');
  for(let y=0;y<120;y+=4)fill(0,y,248,1,'#10223266');
 });
 tile(dispatch,navy,()=>{
  fill(0,0,108,120,red);words('01',54,61,89,65,milk);
  words('低 溫 配 送',305,48,350,61,milk);
  words('B A I F A N    /    C O L D    S T O R E',303,95,348,17,gold);
 });
 for(const [i,s] of fronts.entries())tile(bay(i),[teal,red,navy,teal,'#a63121','#224961'][i],()=>{
  fill(4,4,324,2,gold);fill(4,58,324,2,gold);
  words(s,166,33,302,43,milk);
 });
 for(let i=0;i<9;i++)tile(tag(i),i===4?red:teal,()=>{
  words('0'+(i+1),52,54,92,61,milk);
  fill(9,9,86,4,gold);fill(9,88,86,4,gold);
 });
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}

export function printedPanels(paint:()=>T.Texture|null,name:string){
 const pos:number[]=[],uv:number[]=[],index:number[]=[];
 function put(k:Kit,[u,v,w,h]:Panel,x:number,y:number,z:number,width:number,height:number){
  const start=pos.length/3;
  for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){
   pos.push(...k.at(x+(s-.5)*width,y+(t-.5)*height,z).toArray());
   uv.push((u+s*w)/1024,1-(v+(1-t)*h)/512);
  }
  index.push(start,start+1,start+2,start,start+2,start+3);
 }
 function build(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:paint()}));
  m.name=name;return m;
 }
 return {put,build};
}

export function marketSigns(){
 return {...printedPanels(paint,'白帆 · 市場字牌'),logo,mural,tag,clock,badge,dispatch,bay};
}
export type MarketSigns=ReturnType<typeof marketSigns>;
