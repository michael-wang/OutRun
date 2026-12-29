import * as T from 'three';

// One sheet for all three vehicles and both street corners. Coordinates
// follow Press's 1024 × 256 UV space, with the top right left white.
type Tile=[number,number,number,number];
export const destination=(i:number):Tile=>[2,2+i*51,201,45];
export const line:Tile=[2,155,201,55],stop:Tile=[2,215,201,38];
export const shop=(fish:boolean):Tile=>[212,fish?2:99,265,91];
export const service:Tile=[212,196,265,55];
export const cooler:Tile=[487,224,254,29];
export const stationBay:Tile=[487,2,254,54],shuttlePlate:Tile=[487,62,81,23];
// The gap between the bay sign and the cooler. Leave gutters for the small mips.
export const backWindow:Tile=[490,98,144,52],sideWindows:Tile=[490,174,246,31];
export const tailStack:Tile=[659,96,18,55],hub:Tile=[703,105,32,32];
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
 tile(stationBay,teal,()=>{
  rect(0,0,66,54,gold);text('62',33,29,57,47,blue);
  text('山海車站',160,29,167,39,cream);
 });
 tile(shuttlePlate,'#15755a',()=>text('HF-6260',40,12,76,20,'white'));
 // At road distance the seated passengers read as heads, seat backs and
 // patches of daylight. Leave the detailed cabin and clear panes for close-up.
 rect(484,89,260,131,'#101a27');
 tile(backWindow,'#152538',()=>{
  rect(0,0,27,43,'#526477');rect(117,0,27,43,'#526477');
  rect(52,1,40,4,'#a02824');
  for(const x of [7,42,132]){
   disc(x,20,9,x===7?'#b78b4f':'#24212b');
   disc(x,39,14,x===42?'#864c42':'#427683');
  }
  for(const x of [0,32,64,96,128]){
   rect(x,35,27,17,'#1d384e');rect(x,35,27,5,'#6d8c8e');
  }
 });
 tile(sideWindows,'#465e70',()=>{
  for(let i=0;i<7;i++){
   const x=i*35;
   rect(x,0,3,31,'#131c28');rect(x+4,24,31,7,'#244455');
   disc(x+17,22,6,'#292934');rect(x+10,27,14,4,'#799ba2');
  }
 });
 tile(tailStack,'#10141d',()=>{
  for(const [i,col] of ['#d82117','#941309','#ce6912','#736b5e'].entries())rect(2,3+13*i,14,10,col);
 });
 tile(hub,'#181b22',()=>{
  disc(16,16,10,'#a2acb0');disc(16,16,7,'#596372');
 });
 for(let i=0;i<24;i++)tile(plate(i),i<3?'#15755a':'#fffef4',()=>{
  text((i<3?'HF':i<12?'BT':'MU')+'-'+(6231+73*i),40,12,76,20,i<3?'white':'#122238');
 });
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}
