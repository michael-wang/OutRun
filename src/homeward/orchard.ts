import * as T from 'three';
import {Kit,onRoad} from './kit';
import {sample} from './route';
import {printedPanels,type Panel} from './market-signs';

const half=Math.PI/2,navy=0x163948,metal=0x8fa2a3,leaf=0x17754a,teal=0x167665;
const tile=0xbb4724,orange=0xff8611,yellow=0xffbe28,cream=0xfff0c7,white=0xf5fcf3;
const house:Panel=[4,4,1016,228],delivery:Panel=[4,240,502,141],brand:Panel=[518,240,502,141];
const small:Panel=[4,394,287,114],lane:Panel=[305,394,302,114],box:Panel=[626,394,394,114];
function paint(){
 if(typeof document==='undefined')return null;
 const page=document.createElement('canvas');page.width=1024;page.height=512;
 const c=page.getContext('2d')!,rice='#fff5dc',green='#105445',warm='#e95b13';
 function board([x,y,w,h]:Panel,bg:string,s:string,ink:string,size:number,icon=false){
  c.fillStyle=bg;c.fillRect(x-2,y-2,w+4,h+4);
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(x+8,y+8,w-16,h-16);
  if(icon){
   c.save();c.translate(x+h*.54,y+h*.52);c.scale(h/200,h/200);
   c.fillStyle='#ff9015';c.beginPath();c.ellipse(0,9,72,63,0,0,Math.PI*2);c.fill();
   c.fillStyle='#94ce54';c.beginPath();c.ellipse(26,-61,40,14,-.34,0,Math.PI*2);c.fill();
   c.fillStyle=rice;c.fill(new Path2D('M-51 22 Q-29 8 -7 -35 L-6 22 Z M4 22 L4 -8 L34 22 Z M-56 29 L52 29 L29 43 L-37 43Z'));
   c.restore();
  }
  const gap=icon?h:0;
  c.font='900 '+size+'px "Microsoft JhengHei","Noto Sans TC",sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;c.fillText(s,x+(w+gap)*.5,y+h*.54,w-gap-46);
 }
 board(house,green,'雙 溪 果 園',rice,171,true);
 board(delivery,warm,'蜜 柑 集 貨 場',rice,83);
 board(brand,'#124e95','雙溪果園',rice,83,true);
 board(small,rice,'當季蜜柑','#be4217',60);
 board(lane,green,'雙溪果園',rice,60,true);
 board(box,rice,'雙溪  ・  蜜柑',green,62);
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function fruitSigns(){return {...printedPanels(paint,'雙溪 · 蜜柑字牌'),house,delivery,brand,small,lane,box}}
type Marks=ReturnType<typeof fruitSigns>;

// Trees follow the centre of each cultivated bench in scripts/homeward/hills.ts.
// The rise is measured from the road centre, independent of the crossfall.
function orchard(k:Kit,start:number,compact:boolean){
 const high=start===7710;
 for(let row=0;row<6;row++){
  for(let j=0,s=start+8+row*7;j<30&&s<(high?7790:7054)-row*5;j++,s+=8.6){
   const d=23+row*8+2.6*Math.sin((s-start)*.033+.13*row);
   const a=onRoad(k,s,d),r=Math.sin(s*18.1);
   a.p.y=sample(s).y+(high?[.58,3.55,6.51,9.45,12.1,14.73]:[.12,2.49,5.31,8.47,11.32,13.61])[row];
   a.box(0x714226,0,1.57,0,.69,4.84,.66,0,r*.089);
   const h=3.94+r*.46;
   a.orb(0x264c3b,.43,h-.47,0,6.39,5.75,7.61);
   for(const t of [-1,1]){
    a.beam(0x603d25,a.at(0,1.31,0),a.at(-1.36,3.47,t*2.38),.236);
    a.orb((j+row)%2?0x367837:0x42832b,-1.24,h+.17*t,t*1.66,4.89,4.93,4.88);
    a.orb(t<0?0x6ca532:0x91b634,-.21,h+1.31,t*1.17,4.4,3.36,5.26);
   }
   const count=row>2?4:compact?6:9;
   for(let f=0;f<count;f++){
    const angle=(f*2.4+j*1.81)*.71;
    const x=-.61-2.53*Math.abs(Math.cos(angle)),z=3.03*Math.sin(angle);
    const y=h-.32+1.19*Math.sin(j*8.74+f*42);
    a.shape(6,f%3?0xff9216:yellow,x,y,z,.686,.642,.686);
    if(row<2&&!compact)a.shape(6,0xffc942,x-.092,y+.159,z+.08,.517,.305,.53);
   }
  }
 }
}

// Gravity-fed irrigation tank on the second ridge. It is the same structure
// across the valley on the first climb and on the outside of the last left.
function towerBase(k:Kit){
 const a=onRoad(k,7810,52,0,.44);a.p.y=119.1;return a;
}
function tank(k:Kit){
 const a=towerBase(k);
 a.pole(0xa99979,0,-4.68,0,22,9.52);
 for(let j=0;j<8;j++){
  const b=a.child(0,0,0,j*Math.PI/4);
  b.box(0xebe1bd,6.4,7.16,0,1.42,14.32,1.59);
  b.beam(teal,b.at(6.4,4,0),b.at(4.52,11.6,4.52),.51);
  b.box(navy,8.69,14.72,0,.13,1.32,.13);
  b.beam(navy,b.at(8.69,15.37,0),b.at(6.145,15.37,6.145),.175);
 }
 for(const y of [3.74,12.15])a.pole(teal,0,y,0,15.96,.73);
 a.pole(cream,0,13.55,0,18.75,1.62);
 a.pole(tile,0,15.54,0,12.9,3.18);
 a.pole(0x6b451f,0,31,0,1.28,4.93);
 const stem=a.child(0,32.48,0,1.94-a.h);
 for(const t of [-1,1]){
  stem.shape(6,t<0?0x18733d:0x69b530,5.05*t,.7*t,0,12.56,3.39,5.53,0,0,t*.38);
 }
 a.pole(teal,0,7,0,1.09,14.01);
 a.box(teal,0,.74,7.8,1.09,1.16,16.51);
 // A wide tiled apron, with a supply pipe descending towards the terraces.
 const p=a.at(0,.74,15.94);
 const q=onRoad(k,7808,28).p;q.y=108.89;
 a.beam(teal,p,q,.96);a.beam(teal,q,q.clone().add(new T.Vector3(0,-3,0)),.96);
}
// Paint the white sail and bands on the tank itself. The meridian faces
// halfway between the two approaches so neither one sees the texture seam.
export function mandarinTank(){
 let map:T.CanvasTexture|null=null;
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d')!,sky=c.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#ffe67b');sky.addColorStop(.36,'#ffa10e');sky.addColorStop(.58,'#f67207');sky.addColorStop(1,'#b23808');
  c.fillStyle=sky;c.fillRect(0,0,512,256);
  c.fillStyle='#fff4cf';
  const sail=new Path2D('M212 144Q237 128 251 85 L252 144Z M260 109L287 144H260Z M208 150H300L281 162H227Z');
  for(const x of [-65,65]){
   c.save();c.translate(x+256,17);c.scale(.84,.9);c.translate(-256,0);
   c.fill(sail);c.restore();
  }
  c.fillRect(0,177,512,4);c.fillRect(0,184,512,9);
  map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 }
 const g=new T.SphereGeometry(11.16,32,22,-half);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({map,color:map?0xffffff:orange}));
 m.position.copy(towerBase(new Kit(()=>{})).at(0,22.66,0));m.scale.y=.789;m.rotation.y=-1.94;
 m.name='雙溪 · 蜜柑蓄水塔';return m;
}

export function citrusGrove(k:Kit,_art:Marks,compact:boolean){
 tank(k);
 orchard(k,7710,compact);
 roadside(k);
}

export function packingHouse(k:Kit,art:Marks,compact:boolean){
 orchard(k,6910,compact);
 const a=onRoad(k,7099,38.2,0,1.15);a.p.y=68.12;
 a.box(0x857a6a,0,-3.87,0,40,7.76,28);
 for(let j=0;j<21;j++)a.box(j%2?0xaaa697:0xbab6a7,j*1.88-18.79,-1.76,14.014,1.82,3.48,.078);
 for(const t of [-1,1])a.box(0x677343,t*20.76,-2.01,0,2.12,4.51,28,0,0,t*.44);
 a.box(0xc7b590,0,.07,0,40,.21,28);
 a.box(cream,0,4.57,-5,37,9.15,16.23);
 for(const t of [-1,1]){
  a.box(leaf,0,10.1,-4.18+5.29*t,39.16,.52,11.11,0,.26*t);
  a.box(white,0,9.93,-4.18+5.29*t,39.32,.38,11.3,0,.26*t);
 }
 for(const x of [-12,0,12]){
  a.box(navy,x,3.56,3.14,10.97,6.83,.35);
  for(let j=0;j<(x===0?10:4);j++)a.box(metal,x,6.84-j*.29,3.41,10.92,.266,.16);
 }
 a.box(teal,0,6.82,6.8,38.75,.41,7.88,0,.128);
 for(const x of [-18,-6,6,18]){
  a.box(cream,x,3.19,10.06,.54,6.36,.54);
  for(let j=0;j<3;j++)a.box(j%2?navy:yellow,x,.48+j*.43,10.06,.59,.396,.59);
 }
 const wall=a.child(18.65,0,-4.72,-half);
 wall.box(teal,0,5.86,0,15.8,3.96,.22);
 art.put(wall,house,0,5.86,.134,15.62,3.8);
 for(const x of [-10,14])a.box(metal,x,7.1,8.06,.19,1.86,.18);
 a.box(teal,1.86,10.28,8.03,26,6.08,.45);
 art.put(a,house,1.86,10.28,8.29,25.8,5.87);
 a.box(tile,0,6.21,10.69,38.1,1.43,.19);
 art.put(a,delivery,-.76,6.21,10.803,10.26,1.37);
 loading(a,art);
}

function basket(p:Kit,x:number,y:number,z:number,fruit:boolean){
 p.box(0xc54a08,x,y+.35,z,1.49,.69,1.05);
 p.box(orange,x,y+.646,z,1.58,.14,1.11);
 for(let j=0;j<4;j++)p.box(yellow,x-.61+j*.41,y+.31,z+.54,.079,.57,.041);
 if(fruit)for(let j=0;j<7;j++){
  p.shape(6,j%2?orange:yellow,x-.49+j%3*.49,y+(j===6?1.013:.786),z+(j<3?.213:-.213),.529,.435,.51);
 }
}

// The tracked farm transporter is short enough to turn between two rows.
// Galvanised rails keep the returnable fruit baskets on the bed.
function crawler(p:Kit,art:Marks){
 for(const t of [-1,1]){
  p.box(navy,t*.923,.46,0,.511,.83,3.14);
  for(let j=-2;j<=2;j++)p.shape(1,metal,t*1.19,.426,j*.598,.531,.12,.53,0,0,half);
  p.box(teal,t*.99,1.32,-.65,.12,.11,2.6);
  for(const z of [-1.87,-.71,.61])p.box(teal,t*.99,1.27,z,.105,.65,.11);
 }
 p.box(teal,0,.92,-.63,2.31,.29,2.73);
 basket(p,0,1.1,-1.28,false);basket(p,0,1.8,-1.28,true);basket(p,0,1.1,-.163,true);
 p.box(tile,0,.99,1.26,1.74,1.03,.83);
 p.box(cream,0,1.58,1.31,1.88,.28,.94);
 p.box(navy,0,1.6,1.56,.98,.72,.61);
 p.box(0x2e5fa3,0,2.08,1.32,.73,.91,.59);
 p.orb(0xc98453,0,2.764,1.37,.537,.585,.51);
 p.cone(0xffce68,0,3.14,1.37,1.29,.51);
 for(const t of [-1,1]){
  p.beam(0x2e5fa3,p.at(t*.31,2.42,1.46),p.at(t*.49,2.02,1.91),.18);
  p.beam(navy,p.at(t*.49,1.12,1.76),p.at(t*.49,2.08,1.93),.105);
 }
 art.put(p,small,0,1.019,1.698,1.59,.67);
}
function loading(p:Kit,art:Marks){
 for(const x of [-12,0,12]){
  p.shape(5,0xffffce,x,5.47,8.31,6.61,.149,.437);
  p.box(0x9aa5a2,x,4.32,3.48,11,.15,.11);
 }
 // Open bay, sorting conveyor and the orange crates of HCF-6972.
 const table=p.child(-.3,0,9.52);
 for(const x of [-4,4])table.box(metal,x,.97,0,.31,1.76,1.49);
 table.box(leaf,0,1.73,0,9.63,.48,1.59);
 for(let j=-7;j<=7;j++){
  table.shape(1,metal,.63*j,1.98,0,.43,1.43,.43,0,half);
  table.shape(6,j%3?orange:yellow,.63*j,2.38,Math.cos(j*17)*.4,.58,.54,.553);
 }
 for(const t of [-1,1]){
  const a=table.child(t*2.61,.13,-1.38,.21*t);
  a.box(navy,0,.841,0,.61,1.66,.56);
  a.box(t<0?0xe84c19:leaf,0,1.71,0,.782,1.1,.658);
  a.orb(0xc57742,0,2.53,.07,.632,.639,.68);
  a.cone(yellow,0,2.966,0,1.37,.54);
  a.beam(cream,a.at(-.31,2.14,0),a.at(-.41,2.36,1.08),.211);
 }
 for(const [x,z,n] of [[-16,11,3],[-14,11,2],[-12,11,2],[5,12,3],[7,12,4],[9,12,2],[11,12,2],[14,10,3]]){
  for(let j=0;j<n;j++)basket(p,x,.19+j*.728,z,j===n-1);
 }
 crawler(p.child(-8,.19,11.38,-.42),art);
 // Blue delivery bay, sorted cartons and striped canvas sales counter.
 const stand=p.child(14.23,.18,9.13);
 for(let j=0;j<9;j++)stand.box(j%2?cream:orange,j*.756-3,4.27,2.43,.762,.19,4.98,0,.257);
 for(const t of [-1,1])stand.box(teal,t*3.05,1.83,4.61,.134,3.72,.135);
 stand.box(0x154986,0,1.19,4.08,6.73,2.25,1.16);
 art.put(stand,brand,0,1.28,4.68,6.53,1.916);
 for(let j=-1;j<=1;j++)basket(stand,j*1.83,2.35,4.08,true);
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){
  p.box(0xd8a36c,-16.41+i*1.82,.64+j*.94,6.51,1.78,.93,1.32);
  art.put(p,box,-16.41+i*1.82,.726+j*.94,7.191,1.58,.55);
 }
 // Continue the same packing line colour on the concrete retaining lip.
 for(const x of [1,14]){
  p.box(leaf,x,-.722,14.08,5.65,1.78,.186);
  art.put(p,lane,x,-.62,14.191,5.47,1.48);
 }
}

// Last stall before the cableway. Tubs of fruit below a folding canvas roof.
function roadside(k:Kit){
 const p=onRoad(k,8028,26,-.74,1.08);
 p.box(0x887e67,0,-2.74,0,21.31,5.6,11.47);
 p.box(leaf,0,2.09,-2.79,14.3,4.01,2.73);
 for(let j=-8;j<=8;j++)p.box(j%2?orange:cream,j*.94,4.42,0,.95,.185,9.24,0,.158);
 for(const x of [-7.41,0,7.41])p.box(navy,x,1.88,4.19,.172,3.74,.18);
 p.box(cream,0,5,-.35,13.1,2.96,.38);
 p.sign('雙溪鮮榨蜜柑',0xb63815,0,5.2,-.12,12.94,2.49);
 p.box(teal,0,.87,3.11,14.56,1.49,1.86);
 p.box(cream,0,1.64,3.12,14.72,.13,2.01);
 for(let i=-3;i<=3;i++)basket(p,i*1.86,1.71,3.37,true);
 for(const x of [-8.91,8.91]){
  p.pole(metal,x,3.01,1,.107,6.04);
  p.box(tile,x+.23,4.64,1,1.23,3.19,.14);
  p.sign('現榨',0xcd3d16,x+.23,4.64,1.08,1.21,3.18);
 }
}
