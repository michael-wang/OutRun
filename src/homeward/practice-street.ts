import {type MeshLambertMaterial,type Scene} from 'three';
import {Kit,type Label} from './kit';
import {streetAtlas} from './tiles';
import {model,Surface,type loadWorldData} from './world';
import {block,origin,turnStart} from './town-road';
import {paintStop} from './town-street';
import {corners,drop,dropHalf,dropSpan,dropX,halfRoad,level,parkEnd,plan,practicePoint,seam,streetLanes} from './practice-road';
import {ballpark} from './practice-park';
import {dressBlock,fitBlocks,type Block} from './practice-blocks';
import {courtyard,paddy} from './twin-creeks';

const cream=0xfff2cf,gold=0xffbd36,black=0x283d42,green=0x116762,stone=0xbcb7a8;
const tail=drop+194;

// Replace only this session's overlapping distant block proxies and grid
// slabs. Preserve the original tile offsets and the school and its grounds.
export function clearPractice(data:Awaited<ReturnType<typeof loadWorldData>>){
 const line:{u:number;v:number;w:number;t:number}[]=[];
 for(let t=seam;t<=tail;t+=5)line.push({...plan(t),t,w:t<810?24:t<1920?44:26});
 function reserved(x:number,z:number,r:number){
  const {u,v}=block(x,z);
  if(u+r<146||u-r>611||v+r< -1090||v-r>291)return false;
  if(u+r>212&&u-r<455&&v+r> -920&&v-r< -738)return true;
  return line.some(q=>(u-q.u)**2+(v-q.v)**2<=(q.w+r)**2);
 }
 const avenue=line.filter(({t})=>t>=780&&t<parkEnd+65);
 const {lots,orphan}=fitBlocks(data.far,reserved,(x,z,r)=>{
  const {u,v}=block(x,z);
  return avenue.some(q=>(u-q.u)**2+(v-q.v)**2<=(144+r)**2);
 });
 if(!data.packed)throw Error('請載入回帆線 D12 街區資料');
 for(const parts of data.packed.values()){
  for(let i=0;i<parts.length;i+=12){
   const x=parts[i+2],z=parts[i+4];
   if(x<180||x>940||z< -2250||z> -350)continue;
   if(reserved(x,z,.5*Math.hypot(parts[i+5],parts[i+7]))||orphan(x,z))parts[i+3]=-5-parts[i+6];
  }
 }
 const keep=(a:Label)=>!reserved(a.x,a.z,a.w/2);
 data.atlas.labels=data.atlas.labels.filter(keep);
 if(data.atlas.lettering)data.atlas.lettering=data.atlas.lettering.filter(keep);
 // The local grid is a few centimetres higher than the old cross street
 // at the seam. Lower the bed there, not the visible sidewalks or houses.
 const v=data.raw;
 for(let i=0;i<v.length;){
  const nv=v[i++],ni=v[i++];
  for(let j=0;j<nv;j++,i+=4){
   if(v[i]<255||v[i]>440||v[i+2]< -1800||v[i+2]> -1600)continue;
   const p=block(v[i],v[i+2]);
   if(p.u>115&&p.u<260&&Math.abs(p.v)<38)v[i+1]=Math.min(v[i+1],9.89);
  }
  i+=ni;
 }
 return lots;
}

// Distance from the kerb, shared by the embankment and plant roots.
function bankHeight(t:number,d:number){
 const width=t>807&&t<1780?20:7;
 if(d>=width)return 10.38-.05*(d-width)/(44-width);
 const y=level(t)+.15;
 return y+(10.38-y)*(d-2.4)/(width-2.4);
}
type Shade={t:number;side:number;d:number;radius:number};
// Tint the actual embankment vertices. No flat shadow cards to stick out
// over a crest, no extra textures or shadow passes on the phone.
function bank(slab:Surface,shade:Shade[],a:number,b:number,side:number){
 const offsets=[2.4,3.4,4.9,6,7,8.6,10,12,14,16,18,20,23,26,30,34,38,41,44];
 const base=slab.p.length/3,n=offsets.length,near=shade.filter(s=>s.side===side&&Math.abs(a-s.t)<12);
 for(const t of [a,b]){
  const edge=halfRoad(t);
  for(const d of offsets){
   let light=1;
   for(const s of near){
    const r=((s.t-t)**2+(s.d-d)**2)/(s.radius*s.radius);
    if(r<1)light=Math.min(light,.31+.69*r*(2-r));
   }
   const grain=.94+.085*Math.sin(d*1.6+t*.17)+.06*Math.cos(t*.83+side*d*.64+Math.sin(t*d));
   slab.v(practicePoint(t,side*(edge+d)).setY(bankHeight(t,d)),d<3?0x5b7342:d<20?0x829d50:0x95aa57,light*grain);
  }
 }
 for(let i=base;i<base+n-1;i++)slab.t.push(i,i+1,i+n,i+n,i+1,i+n+1);
}
function paving(scene:Scene,asphalt:MeshLambertMaterial,shade:Shade[]){
 for(let begin=seam;begin<tail;begin+=256){
  const wet=new Surface(),slab=new Surface(),uv:number[]=[];
  const end=Math.min(tail,begin+256);
  const p=(t:number,x:number,lift:number)=>practicePoint(t,x).setY(level(t)+lift);
  for(let a=begin;a<end;a+=2){
   const b=Math.min(a+2,end),from=streetLanes(a),to=streetLanes(b),w=from.edge,z=to.edge;
   const stripe=(x:number,y:number,u:number,v:number,h:number,c:number,road=false)=>{
    (road?wet:slab).strip(p(a,x,h),p(a,y,h),p(b,u,h),p(b,v,h),c);
    if(road)uv.push(turnStart+a,x,turnStart+a,y,turnStart+b,u,turnStart+b,v);
   };
   const lane=from.stripe,next=to.stripe;
   stripe(-w,-lane,-z,-next,.012,0x666868,true);
   stripe(-lane,lane,-next,next,.012,0x535960,true);
   stripe(lane,w,next,z,.012,0x666868,true);
   if(a%12<4){
    for(const i of [-1.5,-.5,.5]){
     if(i===-1.5&&from.passing<.13)continue;
     const x=from.shift+i*from.width,y=to.shift+i*to.width;
     stripe(x-.084,x+.084,y-.084,y+.084,.041,cream);
    }
   }
   for(const side of [-1,1]){
    const x=side*w,y=side*z,edge=side*lane,mark=side*next;
    stripe(edge-.085,edge+.085,mark-.085,mark+.085,.042,side<0?gold:cream);
    const open=a>807&&a<1780;
    const lip=open?0x969a88:stone;
    stripe(x,x+side*2.4,y,y+side*2.4,.15,lip);
    stripe(x,x+side*.22,y,y+side*.22,.17,cream);
    slab.strip(p(a,x,.16),p(a,x,-1),p(b,y,.16),p(b,y,-1),0x888981);
    if(a>766&&(a<1932||side<0))bank(slab,shade,a,b,side);
    else slab.strip(p(a,x+side*2.4,.15),p(a,x+side*7,9.62-level(a)),
                    p(b,y+side*2.4,.15),p(b,y+side*7,9.62-level(b)),0xa4a086);
   }
  }
  scene.add(wet.build(asphalt,uv),slab.build());
 }
}

// The valley's instanced camphor sprays have depth from every angle.
// Rotate the forks as well as the crown so a row has no repeating profile.
function tree(root:Kit,i:number,scale=1){
 const a=root.child(0,0,0,i*2.4),wide=i%3===0;
 const h=(wide?3.15:3.85+.53*Math.sin(i*4))*scale;
 const r=(wide?2.38:1.8+.28*Math.cos(i*9))*scale;
 const bark=0x614630,shade=[0x285845,0x48754f,0x366045,0x46734a][i%4];
 a.pole(bark,0,(h-1.1)/2,0,.43*scale,h+1.1);
 for(let n=0;n<4;n++){
  const angle=n*2.4,reach=r*(.87+.19*Math.sin(5*i+n));
  const x=reach*Math.sin(angle),z=reach*Math.cos(angle),y=h+.62*scale*Math.sin(3*i+5*n);
  a.beam(bark,a.at(0,h*(.43+.095*n),0),a.at(x,y,z),.19*scale);
  a.orb(n===1&&i%2?0x6c953d:shade,x,y+.36*scale,z,1.92*r,scale*(wide?2.67:3.41),1.76*r);
 }
 a.orb(i%3===2?0x7c9937:0x507737,.23*scale,h+1.58*scale,-.34*scale,2.43*r,(wide?2.73:3.44)*scale,2.16*r);
}
// A shop is a place to work. Put the stock behind the pedestrian strip,
// with the counter, striped canvas and projecting blade on the same bay.
function shopfront(a:Kit,i:number,w:number){
 const type=Math.floor(i/5)%5;
 const [title,c]=[['阿春水果',0xc44728],['海味冰菓室',0x137387],['朝日早點',0xd07726],['阿嬤豆花',0x9a3731],['榕樹花坊',0x15715f]][type] as [string,number];
 const light=0xffdd8e;
 a.box(0x18363f,-.79,1.5,.16,5.02,2.7,.18);
 a.box(0x733f2a,-.87,.59,.59,4.89,.93,.98);
 a.box(light,-.87,.941,.593,4.94,.122,1.09);
 for(const x of [-3.22,1.52])a.box(0xb76c42,x,1.86,.51,.16,1.87,.18);
 for(let n=0;n<13;n++){
  const x=(n-6)*(w-.26)/13,b=n%2?cream:c;
  a.box(b,x,2.91,1.02,(w-.26)/13+.004,.111,2.08,0,.193);
  a.box(b,x,2.597,2.017,(w-.26)/13+.004,.27,.104);
 }
 a.box(c,0,3.62,.87,w-.18,1.16,.38);
 a.sign(title,c,0,3.62,1.081,w-.29,1.11);
 const blade=a.child(3.09,4.76,1.69,Math.PI/2);
 blade.box(black,0,0,0,1.06,3.35,.306);
 for(const s of [-1,1])blade.sign(title,c,0,0,s*.162,1.01,3.29,s>0?0:Math.PI);
 for(const x of [-2.9,-1.52,-.14,1.24]){
  a.pole(black,x,2.56,1.24,.047,.61);
  a.orb(type===3?0xfb492b:light,x,2.21,1.24,.333,.439,.333);
 }
 for(let j=0;j<3;j++){
  const x=-2.54+j*1.41;
  a.box(0xdaa063,x,1.09,.787,1.32,.26,.767);
  if(type===0||type===4){
   for(let n=0;n<5;n++)a.orb(type===0?[0xf1a12b,0x94b438,0xda432c][j]:0x4d843f,x-.5+.24*n,1.247,.834,.288,.33,.336);
   if(type===4)for(let n=0;n<4;n++)a.orb(j%2?0xe64851:gold,x-.43+.28*n,1.451,.782,.271,.221,.21);
  }else{
   a.pole(0x93a6a6,x,1.336,.797,.693,.405);
   a.pole(cream,x,1.567,.797,.721,.055);
   a.pole(black,x,1.638,.797,.113,.107);
  }
 }
}
function house(a:Kit,i:number){
 const paint=[0xc7b89d,0xe9cbb3,0xb4c6b8,0xbb7663,0xe9dfcc,0xb8b7aa][i%6];
 const floors=2+i%3,h=floors*3.3,w=8+i%2;
 a.box(paint,0,h/2-1,-3.3,w,h+2,6.6);
 a.box(0x5e6965,-1,1.39,.03,4.42,2.84,.13);
 a.box(0x3b5059,2.42,1.33,.03,1.52,2.7,.14);
 const accent=[0x198075,0x9c4d39,0x357498,0xd68b43][i%4];
 a.box(accent,0,3.2,.66,w,.22,1.46,0,.1);
 for(let f=1;f<floors;f++){
  const y=3.3*f;
  a.box(0x3e5861,0,y+1.66,.04,w-1.2,1.98,.13);
  for(const x of [-1,1])a.box(cream,x*1.25,y+1.65,.14,.115,2.07,.11);
  a.box(paint,0,y+.12,.55,w,.25,1.36);
  a.box(i%2?paint:stone,0,y+.5,1.12,w,.82,.175);
  a.box(black,0,y+1.06,1.12,w,.085,.09);
  if(i%3===1)a.box(cream,2.83,y+2.25,.32,1,.55,.71);
 }
 a.box(cream,0,h,-2.66,w+.37,.37,8.34);
 if(i%2)a.pole(0xa5adab,1.9,h+1.2,-2.6,1.6,2.18);
 if(i%4===2)a.box(accent,-1.24,h+.95,-2.24,w*.54,1.95,4.4);
 a.box(0xbcbab1,0,-.14,.91,w,.58,2.06);
 // Glazed kick tiles, a gated entrance, roll-up shutters, drain pipes,
 // window cages, and the occasional family's drying rack.
 for(const x of [-1,1]){
  a.box(0x637a6b,x*(w*.5-.192),1.41,.132,.288,2.85,.285);
  a.box(0xa4b09e,x*(w*.5-.192),.48,.161,.365,.83,.325);
 }
 a.box(0x829291,w*.5-.16,h*.49,.257,.117,h,.136);
 if(i%5===1)shopfront(a,i,w);
 else{
  for(let j=0;j<7;j++)a.box(0x71827f,-1,.39+j*.331,.106,4.39,.029,.037);
  for(const x of [-.46,0,.46])a.box(0x889b99,2.42+x,1.4,.134,.052,2.482,.079);
  a.box(0xd8a82f,2.04,1.21,.221,.069,.28,.085);
  a.box(0x235853,3.459,1.82,.17,.405,.312,.09);
  if(i%3===0){
   const canopy=a.child(-1,2.94,.56);
   canopy.box(accent,0,0,.46,4.84,.112,1.41,0,.11);
   for(let j=-2;j<=2;j++)canopy.box(cream,.943*j,-.077,1.12,.207,.219,.111);
  }
 }
 for(const x of [-2.42,0,2.42])a.box(black,x,4.16,1.15,.066,.726,.101);
 if(i%4===1){
  a.box(black,0,5.64,1.18,w-.87,.044,.051);
  for(let j=-1;j<3;j++){
   const c=[cream,0x287584,0xe27b46,0x9f4536][j+1],x=j*1.18-.45;
   a.box(c,x,5.19,1.219,.671,.857,.091);
   a.box(c,x,5.42,1.24,1.019,.328,.108);
  }
 }else if(i%3!==0){
  a.box(0x944634,-1.19,4.432,1.139,2.57,.244,.353);
  for(let j=0;j<4;j++)a.orb(j%2?0x678946:0x327356,-2.09+j*.62,4.7,1.18,.804,.633,.454);
 }
 for(let n=0;n<i%4;n++){
  a.pole(0x97543e,-3.44+n*.48,.16,.58,.38,.46);
  a.orb(0x577741,-3.44+n*.48,.61,.58,.64,.83,.66);
 }
}
type Site=(t:number,x:number,y?:number,angle?:number)=>Kit;
function neighborhood(at:Site,begin:number,end:number){
 for(const side of [-1,1]){
  for(let t=begin+6+side*2;t<end;t+=10){
   const i=Math.floor(t/10)+(side>0?6:1),edge=halfRoad(t);
   if(t>=185&&t<=760){
    const walk=at(t,side*(edge+1.34),.15);
    walk.box(0xa39888,0,.004,0,2.14,.01,.058);
    if(i%3===2)walk.box(0x5d6960,-side*.9,.025,0,.204,.013,.766);
   }
   if(i%7===0||i%11===0||t>760||t<185){
    tree(at(t,side*(edge+4.5)),i,1+i%3*.15);
    continue;
   }
   const outer=corners.some(c=>side*c.k<0&&t>c.from-6&&t<c.to+6);
   const yard=outer?4.7:3.6;
   house(at(t,side*(edge+yard),0,side*Math.PI/2),i);
  }
 }
}
// A 60 m plot on each side, from the end of the alley to the park.
// Keep the foot of each bend open to the distant ridge.
const leftBank =['homes','rice','green','rice','yard','green','homes','homes','ripe','rice','green','yard','green','rice','homes','green'];
const rightBank=['green','ripe','homes','yard','rice','homes','green','ripe','homes','yard','homes','rice','green','homes','ripe','green'];

function farmhouse(p:Kit){
 courtyard(p);
 // Along this road the driver can see into the drying yard. Bring the
 // recessed hall and the side windows up to the scale of the nearby homes.
 const timber=0x703823,red=0xcb341c;
 p.box(timber,0,4.41,-1.44,18.8,.28,1.63);
 p.box(0xb34f2b,0,4.66,-1.52,19,.27,2.34,0,.14);
 p.box(0x391f18,0,2.19,-1.885,.07,3.51,.12);
 p.box(0x6e2518,0,4.13,-1.25,2.74,.6,.22);
 for(const s of [-1,1]){
  for(const x of [2.34,8.23]){
   p.pole(timber,s*x,2.36,-.86,.33,4.42);
   p.pole(0xaaa492,s*x,.53,-.86,.54,.66);
  }
  const window=p.child(5.21*s,2.57,-2.03);
  window.box(cream,0,0,0,3.89,2.18,.23);
  window.box(0x26484b,0,0,.14,3.57,1.88,.19);
  for(let j=-2;j<=2;j++)window.box(timber,j*.62,0,.27,.106,2,.1);
  window.box(timber,0,.34,.27,3.62,.12,.11);
  p.pole(timber,2.97*s,4,-.69,.06,.68);
  p.orb(red,2.97*s,3.64,-.69,.78,.89,.78);
  p.pole(gold,2.97*s,3.21,-.69,.35,.15);
  const wing=p.child(12.2*s,0,12.24);
  wing.box(timber,0,3.65,0,4.7,.22,.97,0,.11);
  wing.box(cream,0,1.12,0,4.04,.21,.71);
  wing.box(0x9d522d,0,1.47,.2,3.46,.48,.45);
  for(let j=-2;j<=2;j++)wing.orb(j%2?0x417634:0x7e933f,j*.66,1.83,.23,.84,.58,.63);
 }
}

function homes(a:Kit,i:number){
 const count=i%2?2:3,w=count*9;
 a.box(0xb5a68a,0,-1.48,-.49,w+3,3,12.8);
 for(let j=0;j<count;j++){
  const door=a.child((j-(count-1)/2)*9,.03,-.18+(j%2)*.61);
  const n=i+j+2;
  house(door,n);
  if(j>0&&j<count-1)continue;
  const wall=door.child((j===0?-1:1)*(4+n%2*.5),0,-3.69);
  for(let f=0;f<2+n%3;f++){
   wall.box(cream,0,1.83+f*3.3,0,.21,1.68,3.34);
   wall.box(0x416068,0,1.83+f*3.3,0,.28,1.44,3.1);
   wall.box(0x687b74,0,1.83+f*3.3,0,.36,1.45,.125);
  }
 }
 for(const side of [-1,1]){
  a.box(0x955c46,side*(w*.25+1.6),.52,5,w/2-2.3,1.04,.34);
  a.box(cream,side*(w*.25+1.6),1.08,5,w/2-2.23,.12,.5);
  a.box(0xbb9375,side*2.63,.76,5,.65,1.61,.65);
  a.orb(0x44744a,side*(w/2-.95),1.24,4.44,4.45,2.81,2.84);
 }
}
function avenue(at:Site,begin:number,end:number,shade:Shade[]){
 for(const side of [-1,1]){
  // Follow both the grade and the lane taper. Neighbours must share an
  // endpoint even where the fourth lane is still opening on the climb.
  const railEnd=(t:number)=>practicePoint(t,side*(halfRoad(t)+.62));
  for(let t=begin;t<end;t+=5){
   const x=side*(halfRoad(t)+.62),a=at(t,x);
   a.pole(0x65685e,0,.42,0,.124,1);
   const p=railEnd(t-2.5),q=railEnd(t+2.5),v=q.clone().sub(p);
   const rail=new Kit(a.write,p.lerp(q,.5),Math.atan2(v.x,-v.z));
   rail.box(0xd0d5c6,0,.684,0,.16,.266,v.length()+.02,0,Math.atan2(v.y,Math.hypot(v.x,v.z)));
   if(t%20===0)a.box(0xffbc4b,0,.973,0,.181,.21,.15);
  }
  for(let t=begin+30;t<end;t+=60){
   const j=(t-830)/60,kind=(side<0?leftBank:rightBank)[j],i=j+(side>0?23:0);
   const plot=(u:number,x:number,h:number,heading=0)=>at(u,x*side,h-level(u),heading);
   const front=side*Math.PI/2;
   if(kind==='yard')farmhouse(plot(t,31.5,10.64,front));
   if(kind==='homes')homes(plot(t,34,10.68,front),i);
   if(kind==='rice'||kind==='ripe')paddy(plot(t,35.5,10.39),15.8,41,kind==='ripe'?1:2);
   // Low field boundaries frame openings between the groups of houses.
   for(const d of [-24,24]){
    const row=plot(t+d,37,10.4);
    for(let n=-1;n<2;n++)row.orb(n?0x457444:0x285738,n*3.74,.57,0,5.42,2.16+.62*Math.cos(i+n),4.16);
    shade.push({t:t+d,side,d:37-halfRoad(t+d),radius:8});
    if(d>0)tree(row.child(side*3,0,1),i+17,1.16+.3*Math.sin(i*7));
   }
   if(kind==='green')for(let n=0;n<5;n++){
    const u=t-16+n*8,x=32+Math.sin(n*4)*5;
    tree(plot(u,x,10.34),i+n,1.32+.37*Math.sin(n*9+i));
    shade.push({t:u,side,d:x-halfRoad(u),radius:7.6});
   }
   for(const d of [-17,8,22]){
    const u=t+d+4.1*Math.sin(i*3+d),n=Math.round(u)+(side>0?9:0);
    // Leave clear sight lines to the three route signs.
    if(side>0&&[861,1287,1694].some(s=>u>s-19&&u<s+10))continue;
    const offset=5.47+3.6*(1+Math.sin(n*7));
    const lift=bankHeight(u,offset)-level(u);
    const verge=at(u,side*(halfRoad(u)+offset),lift);
    shade.push({t:u,side,d:offset,radius:d===22?4.5:7.4});
    if(d!==22||n%4===1)tree(verge,n,.9+.24*(1+Math.sin(11*n)));
    if(d===22||i%3)for(let m=-1;m<=1;m++){
     const x=offset+1.4+m*.43,v=u-m*2.3;
     const bush=at(v,side*(halfRoad(v)+x),bankHeight(v,x)-level(v));
     bush.orb(m?0x497a41:0x406839,0,.36,0,3.46,1.8+.51*Math.cos(n+6*m),3.52);
     shade.push({t:v,side,d:x,radius:3.5});
    }
   }
  }
 }
}
function signs(at:Site){
 for(const [t,text] of [[194,'↰ 榕樹巷'],[399,'山腳路 ↱'],[604,'球場 ↱'],[861,'↑ 海風球場'],[1287,'↑ 球場 800m'],[1694,'球場入口 ↱']] as const){
  const a=at(t,halfRoad(t)+1.77,.15);
  a.pole(black,0,2.8,0,.169,5.57);
  a.box(black,0,5.1,0,5.04,1.68,.14);
  a.sign(text,green,0,5.1,.09,5,1.65);
 }
 for(const c of corners){
  const side=-Math.sign(c.k),tight=Math.abs(c.k)>.01;
  for(let t=c.from+4;t<c.to;t+=tight?9:22){
   const a=at(t,side*(halfRoad(t)+.73),.13,side*.18);
   a.pole(black,0,.84,0,.095,1.76);
   a.box(black,0,1.67,0,1.13,1.28,.15);
   for(const dir of [-1,1])a.box(gold,0,1.67+dir*.244,.089,.783,.218,.077,0,0,dir*side*.79);
  }
 }
 paintStop((d,x,h)=>at(drop+d,x,h+.024),dropX,dropHalf,dropSpan);
 for(const t of [222,433,639,817,1966,2080]){
  const n=Math.floor((streetLanes(t).stripe-.3)/.87);
  for(let i=-n;i<=n;i++)at(t,i*.87,.057).box(cream,0,0,0,.43,.013,2.67);
 }
 // Give the passing lane a visible return before the right-hand bend.
 for(const t of [1632,1667,1700]){
  const a=at(t,-5.38,.06),angle=.35;
  a.box(cream,0,0,0,.22,.012,4.6,angle);
  for(const side of [-1,1]){
   const h=angle+side*.58;
   a.box(cream,2.23*Math.sin(angle)-.85*Math.sin(h),0,-2.23*Math.cos(angle)+.85*Math.cos(h),.24,.012,1.7,h);
  }
 }
}
export function installPractice(scene:Scene,asphalt:MeshLambertMaterial,farmModel:typeof model,lots:Block[]){
 const shade:Shade[]=[];
 const labels:Label[]=[];
 const addLabel=(label:Label)=>labels.push(label);
 function lot(draw:(at:Site)=>void){
  scene.add(farmModel(k=>{
   const at:Site=(t,x,y=0,angle=0)=>new Kit(k.write,practicePoint(t,x).setY(level(t)+y),origin.h+plan(t).angle+angle,addLabel);
   draw(at);
  }));
 }
 scene.add(model(k=>{for(const b of lots)dressBlock(k,b);}));
 lot(signs);
 for(const begin of [171,381,591])lot(at=>neighborhood(at,begin,begin+210));
 for(const begin of [800,1040,1280,1520])lot(at=>avenue(at,begin,begin+240,shade));
 lot(at=>{
  for(let t=seam+8;t<2110;t+=36){
   const dir=(t-seam-8)%72?1:-1;
   const a=at(t,dir*(halfRoad(t)+1.72),.15);
   a.pole(0x566b68,0,3.46,0,.143,6.93);
   if(t>175&&t<728){
    const other=at(t+72,dir*(halfRoad(t+72)+1.72),.15);
    for(const j of [0,1]){
     const y=6.18+.34*j;
     const middle=at(t+36,dir*(halfRoad(t+36)+1.72),.15).at(0,y-.79,0);
     a.beam(black,a.at(0,y,0),middle,.033);
     a.beam(black,middle,other.at(0,y,0),.033);
    }
   }
   a.box(0x566b68,-dir*1.06,6.92,0,2.29,.117,.14);
   a.box(cream,-dir*2,6.82,0,.81,.14,.34);
   for(let i=0;i<4;i++)a.pole(i%2?black:gold,0,.155+i*.26,0,.156,.26);
  }
  for(let t=1765;t<tail;t+=12){
   tree(at(t,-halfRoad(t)-4.8,bankHeight(t,4.8)-level(t)),Math.floor(t/12),1.36);
   shade.push({t,side:-1,d:4.8,radius:6.74});
   if(t<1800||t>2144){
    tree(at(t,halfRoad(t)+6,bankHeight(t,6)-level(t)),Math.floor(t/12),1.22);
    shade.push({t,side:1,d:6,radius:6.1});
   }
  }
  ballpark(at(drop,0));
 });
 paving(scene,asphalt,shade);
 scene.add(streetAtlas(labels,matchMedia('(pointer: coarse)').matches)(labels));
}
