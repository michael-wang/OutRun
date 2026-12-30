import {type MeshLambertMaterial,type Scene} from 'three';
import {Kit,onRoad,type Label} from './kit';
import {streetAtlas} from './tiles';
import {model,Surface,type loadWorldData} from './world';
import {block,origin,stop,turnStart} from './town-road';
import {corners,drop,dropX,halfRoad,level,plan,practicePoint,seam,streetLanes} from './practice-road';
import {ballpark} from './practice-park';

const cream=0xfff2cf,gold=0xffbd36,black=0x283d42,green=0x116762,stone=0xbcb7a8;
const tail=drop+194;

// Replace only this session's overlapping distant block proxies and grid
// slabs. Preserve the original tile offsets and the school and its grounds.
export function clearPractice(data:Awaited<ReturnType<typeof loadWorldData>>){
 const line:{u:number;v:number;w:number}[]=[];
 for(let t=seam;t<=tail;t+=5)line.push({...plan(t),w:t<810?24:t<1920?44:26});
 function reserved(x:number,z:number,r:number){
  const {u,v}=block(x,z);
  if(u+r<146||u-r>611||v+r< -1090||v-r>291)return false;
  if(u+r>212&&u-r<455&&v+r> -920&&v-r< -738)return true;
  return line.some(q=>(u-q.u)**2+(v-q.v)**2<=(q.w+r)**2);
 }
 function clear(parts:Float32Array){
  for(let i=0;i<parts.length;i+=12){
   const x=parts[i+2],z=parts[i+4];
   if(x<180||x>940||z< -2250||z> -350)continue;
   const w=parts[i+5],d=parts[i+7];
   // district.ts emits a wall, its one/two roof panels, then the
   // optional rooftop room. Use the lot's footprint for the whole set.
   if(parts===data.far&&parts[i]===0&&parts[i+6]>=8&&i+23<parts.length){
    const roof=i+12,twin=parts[roof+1]===0x418286;
    if(Math.abs(parts[roof+6]-(twin?.64:.68))<.001){
     const loft=roof+(twin?24:12);
     const end=parts[loft+1]===0xf0e4c7&&Math.abs(parts[loft+6]-2.1)<.001?loft+12:loft;
     if(reserved(x,z,.5*Math.hypot(w,d)+.4))for(let j=i;j<end;j+=12)parts[j+3]=-5-parts[j+6];
     i=end-12;continue;
    }
   }
   if(reserved(x,z,.5*Math.hypot(w,d)))parts[i+3]=-5-parts[i+6];
  }
 }
 clear(data.far);
 if(!data.packed)throw Error('請載入回帆線 D12 街區資料');
 for(const v of data.packed.values())clear(v);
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
}

function paving(scene:Scene,asphalt:MeshLambertMaterial){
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
    const spread=open?20:7,garden=a>766&&(a<1932||side<0);
    const color=garden?0x78934e:0xa4a086;
    const toe=garden?10.38:9.62;
    slab.strip(p(a,x+side*2.4,.15),p(a,x+side*spread,toe-level(a)),
               p(b,y+side*2.4,.15),p(b,y+side*spread,toe-level(b)),color);
    if(garden){
     slab.strip(p(a,x+side*spread,toe-level(a)),p(a,x+side*44,10.33-level(a)),
                p(b,y+side*spread,toe-level(b)),p(b,y+side*44,10.33-level(b)),0x89a552);
    }
    if(a>=drop-16&&a<drop+16&&a%4===1){
     const line=dropX+side*2.36;
     stripe(line-.108,line+.108,line-.108,line+.108,.057,gold);
    }
   }
  }
  scene.add(wet.build(asphalt,uv),slab.build());
 }
}

function tree(a:Kit,i:number,scale=1){
 const shade=[0x477555,0x698849,0x5a804a,0x345e48][i%4];
 a.pole(0x735940,0,1.85*scale,0,.4,4.8*scale);
 a.orb(shade,0,4.35*scale,0,4.55*scale,4.58*scale,4.34*scale);
 a.orb(0x81994f,1.2,4.7*scale,.54,3.51*scale,2.9*scale,3.4*scale);
 for(const s of [-1,1]){
  a.beam(0x574732,a.at(0,1.38*scale,0),a.at(s*1.14*scale,3.48*scale,s*.6),.214*scale);
  a.orb(s>0?shade:0x497746,-1.08*scale,3.861*scale,.93*s*scale,2.81*scale,3.1*scale,2.989*scale);
 }
 a.orb(0x8caa4d,.15,5.7*scale,-.46,3.68*scale,2.42*scale,3.24*scale);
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
function avenue(at:Site,begin:number,end:number){
 for(const side of [-1,1]){
  for(let t=begin;t<end;t+=5){
   const x=side*(halfRoad(t)+.62),a=at(t,x);
   a.pole(0x65685e,0,.42,0,.124,1);
   a.box(0xd0d5c6,0,.684,0,.16,.266,5.08);
   if(t%20===0)a.box(0xffbc4b,0,.973,0,.181,.21,.15);
  }
  for(let t=begin+7;t<end;t+=24){
   const i=Math.floor(t/24)+(side>0?3:0);
   if(t<1730||side<0){
    tree(at(t,side*(14+i%4),-.98),i,1+i%3*.24);
    if(i%3!==0)tree(at(t+8,side*(21+i%5),9.7-level(t)),i+1,1.5);
    if(i%3===0){
     const plot=at(t,side*35,10.31-level(t));
     plot.box(i%2?0x93a64c:0xb8af53,0,0,0,33,.36,52);
     for(let j=-2;j<=2;j++)plot.box(0x877b41,j*6.4,.209,0,.36,.13,52);
    }
   }
  }
 }
}
function signs(k:Kit,at:Site){
 const stopSign=onRoad(k,stop+17,10.61,.13);
 stopSign.pole(black,0,2.51,0,.13,5.05);
 stopSign.sign('少棒上車',green,0,4.66,.114,3.69,1.36);
 for(const [t,text] of [[194,'↰ 榕樹巷'],[399,'山腳路 ↱'],[604,'球場 ↱'],[861,'↑ 海風球場'],[1287,'↑ 球場 800m'],[1694,'球場入口 ↱'],[2034,'少棒下車 ↱']] as const){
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
 for(const t of [drop-16,drop+16])at(t,dropX,.057).box(gold,0,0,0,4.92,.013,.29);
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
export function installPractice(scene:Scene,asphalt:MeshLambertMaterial){
 paving(scene,asphalt);
 const labels:Label[]=[];
 function lot(draw:(at:Site,root:Kit)=>void){
  scene.add(model(k=>{
   const root=new Kit(k.write,undefined,0,l=>labels.push(l));
   const at:Site=(t,x,y=0,angle=0)=>new Kit(k.write,practicePoint(t,x).setY(level(t)+y),origin.h+plan(t).angle+angle,root.label);
   draw(at,root);
  }));
 }
 lot((at,k)=>signs(k,at));
 for(const begin of [171,381,591])lot(at=>neighborhood(at,begin,begin+210));
 for(const begin of [800,1040,1280,1520])lot(at=>avenue(at,begin,begin+240));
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
   tree(at(t,-halfRoad(t)-4.8,-.18),Math.floor(t/12),1.36);
   if(t<1800||t>2144)tree(at(t,halfRoad(t)+6,-.25),Math.floor(t/12),1.22);
  }
  ballpark(at(drop,0),at);
 });
 scene.add(streetAtlas(labels,matchMedia('(pointer: coarse)').matches)(labels));
}
