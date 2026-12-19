import * as T from 'three';

// One sheet for all three vehicles and both street corners. Coordinates
// follow Press's 1024 × 256 UV space, with the top right left white.
type Tile=[number,number,number,number];
export const destination=(i:number):Tile=>[2,2+i*51,201,45];
export const line:Tile=[2,155,201,55],stop:Tile=[2,215,201,38];
export const shop=(fish:boolean):Tile=>[212,fish?2:99,265,91];
export const service:Tile=[212,196,265,55];
export const panes=(i:number):Tile=>[487,2+111*(i%2),254,105];
// A side bay spans two seats. The full strip fits the wide rear window.
export function sideWindow(i:number):Tile{
 const [x,y]=panes(i);
 return [x+(i%4<2?1:135),y,117,105];
}
export const cooler:Tile=[487,224,254,29];
export const plate=(i:number):Tile=>[751+87*(i%3),31+28*Math.floor(i/3),81,23];
export function daySigns(){
 if(typeof document==='undefined')return null;
 const sheet=document.createElement('canvas');sheet.width=2048;sheet.height=512;
 const c=sheet.getContext('2d')!;c.scale(2,2);
 const cream='#fff4d8',blue='#07334c',teal='#007f7b',red='#eb4f2b',gold='#ffbd42';
 function rect(x:number,y:number,w:number,h:number,col:string){
  c.fillStyle=col;c.fillRect(x,y,w,h);
 }
 function disc(x:number,y:number,r:number,col:string){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 function shape(d:string,col:string){c.fillStyle=col;c.fill(new Path2D(d));}
 function text(s:string,x:number,y:number,w:number,size:number,col:string){
  c.font='900 '+size+'px "Arial Black","Microsoft JhengHei","Noto Sans TC",sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y,w);
 }
 function tile([x,y,w,h]:Tile,color:string,draw:()=>void){
  c.save();c.translate(x,y);rect(-1,-1,w+2,h+2,color);
  c.beginPath();c.rect(0,0,w,h);c.clip();draw();c.restore();
 }
 rect(0,0,1024,256,'white');
 ['海風國小','山海車站','白燈港'].forEach((name,i)=>tile(destination(i),'#0a141f',()=>{
  text('62',28,24,51,43,'#ffe264');text(name,124,24,136,34,'#ff9326');
  for(let y=2;y<45;y+=2)rect(0,y,201,.36,'#0a141f55');
 }));
 tile(line,cream,()=>{
  disc(30,23,19,red);
  shape('M0 33Q17 17 32 31T66 26L66 33Q50 48 31 38T0 42Z',teal);
  shape('M0 46Q17 33 32 43T66 37L66 43Q48 59 30 49T0 53Z',blue);
  text('海 風 客 運',134,20,124,27,blue);text('S E A   B R E E Z E',135,43,122,11,teal);
 });
 tile(stop,teal,()=>{
  rect(0,0,48,38,gold);text('62',24,21,39,31,blue);
  text('海風國小',122,20,137,30,'white');
 });
 tile(shop(true),'#fffbec',()=>{
  disc(47,41,35,'#f76b3f');
  shape('M6 50Q34 14 78 37L95 21L88 40L98 53L76 47Q37 81 6 50Z',blue);
  shape('M12 52Q44 59 71 44Q41 71 12 52Z',cream);disc(26,43,4,cream);
  shape('M0 73Q25 55 48 68T102 62V70Q74 89 47 77T0 82Z',teal);
  text('白帆鮮魚',182,37,152,40,blue);rect(111,64,141,3,red);
  text('漁 港 直 送',181,78,137,15,teal);
 });
 tile(shop(false),'#fff2ce',()=>{
  disc(49,45,39,'#b82d1b');
  shape('M19 45Q18 36 32 35Q42 18 55 31Q77 22 81 45Z M20 49H80Q70 73 50 73Q29 73 20 49Z',cream);
  rect(68,14,3,33,gold);rect(73,11,3,33,gold);
  text('山海便當',182,37,147,39,'#8e241a');text('熱 呼 呼 ・ 手 作',182,72,147,16,'#a44422');
 });
 tile(service,blue,()=>{text('低溫配送',132,29,235,45,'white');});
 tile(cooler,red,()=>{text('漁　港　取　貨　口',127,16,236,23,cream);});
 for(let i=0;i<2;i++)tile(panes(i),'#29455d',()=>{
  // Seat backs, school uniforms, overhead rail and hanging straps seen
  // through reflective glass, without transparent interior draws.
  rect(0,30,254,8,'#546f7e');rect(0,9,254,2,'#98aaa7');
  for(let j=0;j<5;j++){
   const x=20+j*53;
   rect(x,11,2,12,'#c4c7ac');rect(x-4,23,10,3,'#d3ccaf');
   if((i+j)%3!==1){
    const y=57+6*((i+j)%2);
    disc(x+2,y,11,'#b18c6f');disc(x-1,y-6,12,'#172534');
    rect(x-11,y,6,12,'#172534');
    rect(x-12,y+12,27,29,j%3?'#9fb9c0':'#b68745');
    rect(x-9,y+12,4,28,'#27445b');
    if(j===2&&i===1){
     rect(x-13,y-10,28,4,gold);rect(x-11,y-15,21,6,gold);
     c.strokeStyle='#cc9974';c.lineWidth=4;c.beginPath();
     c.moveTo(x+11,y+19);c.lineTo(x+18,y+11);c.lineTo(x+17,y);c.stroke();
     disc(x+17,y,3.7,'#e3b18c');
    }else if((j+i)%2)disc(x-10,y,6,'#172534');
   }
   rect(x-22,76,21,33,'#152634');rect(x-21,76,19,6,'#658887');
  }
  shape('M26 0H54L6 105H-22Z M68 0H75L26 105H20Z','#bcefff14');
 });
 for(let i=0;i<24;i++)tile(plate(i),i<3?'#15755a':'#fffef4',()=>{
  text((i<3?'HF':i<12?'BT':'MU')+'-'+(6231+73*i),40,12,76,20,i<3?'white':'#122238');
 });
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}
