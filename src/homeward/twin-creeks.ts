import * as T from 'three';
import {Kit,onRoad,type Label} from './kit';
import {point,sample} from './route';
import {citrusGrove,packingHouse,fruitSigns,mandarinTank} from './orchard';

const cream=0xffefd1,tile=0xbf4428,brick=0x9a5032,iron=0x334852,shade=0x15374a;
const aqua=0x107f82,steel=0xa8bebe,gold=0xffbc26,red=0xf33c16,white=0xfffdf0;
const half=Math.PI/2;

// Heights are in world metres, measured against the original valley survey.
// Keep the flats on either side of the stream and the bridge apron clear.
function terrace(root:Kit,s:number,d:number,y:number,h=0){
 const a=onRoad(root,s,d,0,h);a.p.y=y;return a;
}
function palms(a:Kit,n:number){
 for(let j=0;j<n;j++){
  const h=10.3+Math.sin(j*5+a.p.x)*2.75+j%3,base=a.child(j*3.04,0,Math.sin(j*12)*3,j*.82);
  const head=base.child(Math.sin(j*3)*.82,h,.48);
  base.beam(0xb19c70,base.at(0,-3,0),head.p,.354);
  base.pole(0x7c982e,head.p.x-base.p.x,0,0,.01,.01);
  head.pole(0x7e9a32,0,.04,0,.54,2.27);
  for(let i=0;i<8;i++){
   const leaf=head.child(0,.94,0,i*2.4),rise=i%3*.94-1.15;
   leaf.shape(6,[0x56943e,0x26754d,0x8eae32][i%3],1.62,rise*.59,0,4.41,.52,1.16,0,0,rise*.35);
  }
 }
}
function roof(p:Kit,w:number,d:number,h:number){
 for(const t of [-1,1]){
  p.box(tile,0,h,t*d*.25,w,.36,d*.535,0,t*.294);
  p.box(cream,0,h-d*.073,t*d*.495,w,.25,.16);
  for(const s of [-1,1])p.box(0x793425,t*w*.472,h+.25,s*d*.25,.34,.38,d*.54,0,s*.294);
 }
 p.box(0xff9650,0,h+d*.073+.14,0,w+.28,.37,.45);
}
// A red tile courtyard with two low wings, a drying yard and shaded doors.
export function courtyard(p:Kit){
 p.box(0x827661,0,-8.88,2,34,18,24);
 // Grass slope, rough stone toe, a break for the concrete steps.
 for(const side of [-1,1]){
  p.box(0x758737,side*17.99,-6,2,2.33,12.84,24.21,0,0,side*.23);
  p.box(0x86953d,side*9.36,-6,15.1,15.88,12.52,2.45,0,-.24);
  for(let j=0;j<5;j++)p.orb(j%2?0x447d36:0x619741,side*(2.49+j*3.17),-.59+.4*Math.sin(j),14.58,4,3.25,3.6);
 }
 for(let j=0;j<11;j++)p.box(0x9c9684,0,-1.97-j*.34,14.2+j*.36,3.24,4.2,.47);
 for(const t of [-1,1])p.box(brick,8.48*t,.51,13.63,15.36,.85,.45);
 for(const x of [-8.48,8.48]){
  p.box(cream,x,.97,13.63,15.39,.11,.63);
  for(const s of [-1,1])p.box(tile,x+s*7.47,.87,13.64,.56,1.55,.57);
 }
 p.box(0xd1b084,0,.13,4,27,.2,18);
 for(const wing of [0,-1,1]){
  const a=p.child(wing*12.2,0,wing?5:-5.47,wing*half);
  const w=wing?14:31,h=wing?4.4:5.63;
  a.box(brick,0,h/2,0,w,h,6.64);
  a.box(0xa06043,0,h*.28,0,w+.07,.382,6.76);
  for(const t of [-1,1]){
   a.box(cream,w*.505*t,h*.53,0,.18,2.26,3.71);
   a.box(0x315e60,w*.514*t,h*.53,0,.19,1.92,3.31);
   for(const z of [-.77,0,.77])a.box(cream,w*.52*t,h*.53,z,.15,2.11,.11);
   a.box(0xffba7a,w*.31*t,2.18,-3.335,3.12,2.64,.1);
   a.box(0x325168,w*.31*t,2.18,-3.44,2.83,2.34,.19);
  }
  a.box(0xe2ac76,0,h-.5,0,w+.18,.56,6.89);
  roof(a,w+1.58,9.44,h+.17);
  for(let j=-1;j<=1;j++){
   a.box(cream,j*w*.315,2.18,3.34,3.11,3.89,.19);
   a.box(j?shade:0x7e1f14,j*w*.315,2.12,3.45,2.76,3.59,.18);
   if(!j)for(const t of [-1,1])a.box(red,t*1.49,2.01,3.59,.28,3.47,.13);
  }
 }
 for(const x of [-6,1.4])p.box(0xffc047,x,.28,5.37,6.18,.09,8.62);
 palms(p.child(-15,0,-10),4);
}

export function paddy(k:Kit,w:number,l:number,kind:number){
 const water=kind===0,ripe=kind===1;
 k.box(0x83883a,0,-3.83,0,w,7.63,l);
 for(const t of [-1,1]){
  k.box(0x84953d,t*(w/2+.39),-2.44,0,1.89,5.24,l+.32,0,0,t*.49);
  k.box(0x81903c,0,-2.44,t*(l/2+.39),w+.27,5.24,1.89,0,-t*.29);
 }
 k.box(water?0x79baca:ripe?0xd9a431:0x85a32d,0,.021,0,w-.35,.14,l-.37);
 for(const t of [-1,1]){
  k.box(0x818f30,t*(w-.94)*.5,.21,0,.95,.46,l);
  k.box(0x94ad41,0,.203,t*(l-.94)*.5,w,.44,.95);
 }
 const rows=Math.floor(w/(water?2.1:2.56));
 for(let j=0;j<rows;j++){
  const x=(j+.5)*(w-2)/rows-w/2+1;
  const h=water?.32:ripe?.89:.63;
  k.box(water?0x92bb40:ripe?j%2?0xeabd36:0xf5cd43:j%2?0xa2bf39:0x96b638,x,h*.5,0,water?.43:(w-2)/rows*.96,h+.11*Math.sin(j*45),l-2);
  if(!water&&j%2)k.box(ripe?0xe9b839:0x82b348,x,h+.18,0,(w-2)/rows,.61,l-2.32);
  if(water&&j%2)k.box(0xd1eeea,x-.55,.121,Math.sin(j*4)*l*.24,.21,.05,6+j%6);
 }
}
function bridgeFields(k:Kit){
 // Beyond the guardrails the plots run in strips, following the river bend.
 for(const [s,d,y,w,l,kind] of [
  [5550,38,43.43,31,39,1],[5593,41,42.44,38,41,0],[5634,39,42.26,32,36,1],
  [5550,77,43.19,34,44,1],[5630,72,41.73,29,23,2],
  [5548,111,44.36,40,54,1],[5555,150,44.54,34,45,2],
  [5565,-40,45.6,33,46,1],[5618,-42,45.25,37,52,1],[5674,-41,44.77,37,47,0],
  [5615,-89,45.47,43,46,0],[5691,-97,44.61,37,52,1],
  [5804,42,44.42,32,41,0],[5841,41,45.96,36,31,1],
  [5816,-46,44.98,40,52,1],[5871,-45,45.89,39,40,2],
  [5893,34,45.91,22,29,1],[5962,39,47.39,26,28,1],
  [5906,85,49.69,37,54,0],[5957,89,49.76,39,44,1],
 ]){
  paddy(terrace(k,s,d,y),w,l,kind);
 }
 courtyard(terrace(k,5632,-128,46.41,-.91));
 courtyard(terrace(k,5663,-65,45.68,-.64));
 courtyard(terrace(k,5602,83,43.54,.75));
 courtyard(terrace(k,5928,139,51.65,.8));
 // A cut plot with tied sheaves, behind the first bank of standing grain.
 for(let i=0;i<13;i++){
  const a=terrace(k,5576+Math.floor(i/4)*6.42,-65-(i%4)*5.09,45.18);
  a.cone(0xffbc45,0,1.63,0,3.97,4.31);
  a.pole(0x9a5b2b,0,2.76,0,1.19,.27);
  a.cone(0xf4cb6c,0,3.37,0,1.55,1.47);
 }
 palms(terrace(k,5645,59,42.7),3);
 palms(terrace(k,5832,-30,45.55),3);
 palms(terrace(k,5886,61,48.36),4);
 // A pair of low blue crossing pipes and concrete piers on the downstream bank.
 const a=terrace(k,5741,53,39.8,.09);
 for(const x of [-1.15,1.15]){
  a.box(0x27708a,x,1,0,1.76,1.82,121);
  for(let z=-55;z<=56;z+=11)a.box(steel,x,1,z,1.93,1.92,.36);
 }
 for(let z=-55;z<=55;z+=22){
  a.box(0x978b74,0,-10,z,3.47,20,2.83);
  a.box(steel,0,0,z,6.2,.64,4.09);
 }
}

// Concrete irrigation flume. Match the level changes of the original
// eight duck fields and leave the small farm crossings open.
function channel(k:Kit){
 const ends=[5995,6035,6074,6108,6145,6188,6226,6268,6310,6349];
 for(let i=0;i<ends.length-1;i++){
  const s=ends[i],e=ends[i+1],level=sample((s+e)/2).y+.55;
  for(let j=0;j<5;j++){
   const a=s+(e-s)*j/5,b=a+(e-s)/5;
   for(const [d,w,h,y,c] of [[18.82,.38,1.1,-.25,0x888475],[20.72,.32,1.03,-.23,0xa69874],[19.75,1.59,.22,.12,0x51abb0]]){
    const mid=terrace(k,(a+b)/2,d,level+y);
    mid.box(c,0,0,0,w,h,point(a,d).distanceTo(point(b,d))+.11);
   }
   if(j===1||j===3)terrace(k,(a+b)/2,19.67,level+.25).box(0xc1eee8,0,0,0,1.18,.023,.156);
  }
  if(i===6){
   terrace(k,6247,20,level+.37).box(0xb7a184,0,0,0,4.09,.42,5.43);
  }else if(i%2){
   const gate=terrace(k,s+1.56,19.78,level+.21);
   for(const t of [-1,1])gate.box(steel,t*.97,.81,0,.34,2.48,.72);
   gate.box(aqua,0,.69,0,1.76,1.7,.22);
   gate.box(aqua,0,2.09,0,2.48,.18,.28);
   gate.pole(iron,0,2.18,0,.138,1.24);
   gate.pole(red,0,2.83,0,.971,.11);
  }
 }
 for(let j=0;j<8;j++){
  const a=terrace(k,6008+j*1.48,25+j%3*1.83,sample(6015).y+.58,j*2.42);
  a.shape(6,white,0,.46,0,.48,.58,.99);
  a.beam(white,a.at(0,.45,.31),a.at(0,1.11,.64),.12);
  a.shape(6,white,0,1.14,.68,.24,.24,.38);
  a.box(gold,0,1.13,.93,.08,.066,.28);
 }
}

function driver(p:Kit){
 p.box(aqua,0,.39,0,.62,.84,.52);
 p.orb(0xb97744,0,.971,.074,.48,.51,.53);
 p.cone(0xf5bb52,0,1.28,.08,1.21,.46);
 for(const t of [-1,1])p.beam(aqua,p.at(.32*t,.68,0),p.at(.35*t,.43,.64),.23);
}
function combine(p:Kit){
 for(const t of [-1,1]){
  p.box(0x242a32,t*1.17,.659,0,.78,1.23,4.21);
  p.box(iron,t*1.58,.65,0,.126,.85,3.46);
  for(let i=-2;i<=2;i++)p.shape(1,steel,t*1.66,.58,i*.71,.61,.13,.61,0,0,half);
 }
 p.box(red,0,1.64,0,3.19,.99,4.99);
 p.box(white,-.61,2.79,-.34,2.13,1.97,4.368);
 p.box(red,0,3.01,-1.62,3.34,2.1,1.56);
 for(let i=0;i<4;i++)p.box(iron,-1.71,2.33+i*.26,-.49,.07,.167,2.46);
 p.box(iron,.988,2.31,.21,1.21,.26,1.16);
 driver(p.child(.988,2.41,.21));
 for(const x of [.16,1.68])p.box(iron,x,3.29,-.53,.128,2.23,.13);
 p.box(red,.834,4.43,.49,2.37,.169,2.65,0,.08);
 p.pole(white,-1.27,3.92,-1.725,.446,2.21);
 p.beam(cream,p.at(-1.27,4.98,-1.72),p.at(-6.36,5.96,1.3),.48);
 p.box(red,-6.36,5.611,1.3,.68,.93,.66);
 for(let j=0;j<5;j++){
  const x=j*1.01-2.02;
  p.box(red,x,1.27,2.994,.377,3.1,.35,0,-.52);
  p.shape(6,cream,x,.66,3.984,.564,.58,2.54,0,.03);
 }
 p.box(iron,0,1.57,3.27,4.62,.23,.29);
 p.box(iron,0,.81,3.06,4.31,.57,.92);
 p.box(red,0,1.87,2.56,3.42,.69,.32);
 for(const t of [-1,1]){
  p.box(shade,t*1.24,1.88,2.759,.68,.41,.15);
  p.shape(5,0xffe8a4,t*1.24,1.89,2.852,.51,.24,.06);
 }
 for(let j=0;j<4;j++)p.box(steel,0,1.14+j*.235,3.49-j*.111,4.26,.092,.089);
}

function mill(k:Kit){
 // Reuse the concrete yard and red-tile homes already on the three steps.
 const a=terrace(k,6247,37,sample(6247).y+.55,1.56);
 const bins=a.child(2.33,0,-12.56);
 for(const x of [-4.35,4.35]){
  bins.pole(steel,x,7.77,0,8.43,15.81);
  for(const y of [1.62,4.58,7.81,11.09,14.08])bins.pole(0x66818c,x,y,0,8.526,.16);
  bins.pole(cream,x,11.65,0,8.6,2.91);
  bins.pole(aqua,x,13.81,0,8.61,1.35);
  bins.cone(tile,x,16.85,0,8.98,2.56);
  bins.pole(cream,x,18.1,0,.91,.56);
  bins.beam(steel,bins.at(0,21.31,0),bins.at(x,18.44,0),.29);
 }
 bins.box(aqua,0,10.7,0,1.35,21.41,1.46);
 bins.box(cream,0,21.44,0,2.97,2.52,2.79);
 bins.box(tile,0,22.86,0,3.36,.39,3.26);
 const sign=a.child(6.81,3.67,5.94,-1.12);
 sign.box(aqua,0,4.63,0,10.81,2.72,.31);
 for(const x of [-4,4])sign.box(iron,x,1.79,0,.21,3.28,.23);
 sign.box(iron,0,.32,0,8.39,.21,.24);
 sign.sign('雙溪碾米廠',0x106159,0,4.63,.18,10.72,2.52);
 a.box(aqua,0,4.22,8.97,13.21,1.39,.34);
 a.sign('雙溪米',0x126958,0,4.22,9.16,5.7,1.23);
 for(const x of [-6.21,6.21]){
  for(let j=0;j<4;j++)a.shape(6,j%2?cream:white,x,1+j*.43,7.25,1.54,.693,1.17);
 }
 palms(a.child(-9,0,-7.71),3);
}

function riceValley(k:Kit){
 channel(k);
 mill(k);
 combine(terrace(k,6173,30,sample(6166.5).y+1.25,.04));
 palms(terrace(k,6067,43,46.1),3);
 palms(terrace(k,6204,47,44.89),3);
 courtyard(terrace(k,6377,90,52.63,1.36));
 courtyard(terrace(k,6427,119,65.33,1.56));
 courtyard(terrace(k,6500,135,79.41,1.43));
 courtyard(terrace(k,6615,41,44.52,1.54));
 // Low retaining banks climb to the first village instead of a sheer plinth.
 for(const [s,d,y,w,l,c] of [[6374,58,46.56,17,47,1],[6377,72,49.54,12,47,2],
  [6411,82,54.24,12,22,1],[6419,99,59.45,16,36,2],[6372,39,42.45,17,46,2]]){
  const plot=terrace(k,s,d,y);
  paddy(plot,w,l,c);
  for(let j=0;j<7;j++){
   const pos=(j-3)*l/7;
   plot.orb(j%2?0x235536:0x678342,-w*.5-1.1,-.76,pos,3.8,2.72,5.16);
   if(j%2)plot.orb(0x467242,-w*.5-1.61,-2.23,pos+.61,4.13,3.72,6.6);
  }
 }
 // Narrow paddies inside the fork. The old-street lane passes behind them.
 for(const [s,d,y,w,l,i] of [[6495,25,40.96,11,18,2],[6526,29,41.79,17,27,1],
  [6561,33,42.78,25,32,0],[6587,38,43.82,34,17,1],[6648,38,45.85,36,29,2]]){
  paddy(terrace(k,s,d,y),w,l,i);
 }
}

// Keep the two hills and the river in separate batches. Their sight lines
// overlap near the old village, but the first hill hides the mill on return.
export function twinCreeks(scene:T.Scene,model:(draw:(k:Kit)=>void)=>T.Group,label:(a:Label)=>T.Mesh,compact:boolean){
 const sections=[
  {name:'雙溪 · 橋畔',from:4740,to:6120,draw:bridgeFields},
  {name:'雙溪 · 水田與聚落',from:5180,to:6770,draw:riceValley},
  {name:'雙溪 · 果園集貨場',from:6060,to:7380,draw:packingHouse},
  {name:'雙溪 · 山頂蜜柑',from:5720,to:8380,draw:citrusGrove},
 ].map(({name,from,to,draw})=>{
  let root:T.Group|undefined,owned:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>|undefined;
  return (s:number)=>{
   if(s>from&&s<to){
    if(root)return;
    const faces:Label[]=[],art=fruitSigns();
    root=model(k=>draw(new Kit(k.write,undefined,0,a=>faces.push(a)),art,compact));
    root.name=name;
    for(const a of faces)root.add(label(a));
    if(draw===packingHouse)owned=art.build();
    if(draw===citrusGrove)owned=mandarinTank();
    if(owned)root.add(owned);
    scene.add(root);
   }else if(root){
    root.removeFromParent();
    root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});
    if(owned){
     owned.geometry.dispose();owned.material.map?.dispose();owned.material.dispose();owned=undefined;
    }
    root=undefined;
   }
  };
 });
 return (s:number)=>{for(const update of sections)update(s)};
}
