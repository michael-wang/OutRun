import {CylinderGeometry,Vector3,type Material,type Scene} from 'three';
import type {Grove} from './ravine-grove';
import {bridgePoint,type Land} from './land';
import {Faces,Props,stone} from './mesh';
import {point,sample} from './route';

const {sin,cos,min,max,hypot}=Math;
type Frame=(x:number,y:number,z:number)=>Vector3;
// Local right, height and depth into the forest. Nothing moves with the eye.
function bench(along:number,across:number,lift:number,bend:number):Frame{
 const unit=1/hypot(1,bend);
 return (x,y,z)=>bridgePoint(along+(z+bend*x)*unit,across+(x-bend*z)*unit,y+lift);
}
export const gate=bench(226,-181,-28,.57);
// Lift the H3 lintel into the gap between the deck and the suspension
// cable, turning the two openings towards the middle of the crossing.
const shelf=bench(248,-136,-11,.41);
export const highGate:Frame=(x,y,z)=>shelf(x*1.96,y*1.92,z*1.52);
// Broaden the central ledge but keep the spur's flanks clear of the next bend.
const highSpur:Frame=(x,y,z)=>{
 const extra=min(Math.abs(x),22*max(0,114-Math.abs(x))/92);
 return shelf(x+.96*Math.sign(x)*extra,y+max(-16,min(9,y*.92)),z+.52*min(0,z));
};
function bank(landing:Vector3,heading:number):Frame{
 return (x,y,z)=>new Vector3(landing.x+x*cos(heading)+z*sin(heading),
  landing.y+y,landing.z+x*sin(heading)-z*cos(heading));
}
// The upstream reach now meets the ford at grade. Keep the first tread
// just under that surface, with the broken lintel above it.
export const creek=bank(point(4446,30.8),sample(4446).h+.56);
export function colonnade(land:Land){
 const v=point(10983,45.5);
 v.y=land.at(v.x,v.z)+1.72;
 return bank(v,sample(10983).h+.55);
}

// A split tread, three short steps and a landing recur along the path.
function masonry(f:Faces,at:Frame){
 function slab(x:number,y:number,z:number,w:number,h:number,d:number,tone:number,light=1){
  const a=at(x,y,z),b=at(x+w,y,z),c=at(x,y,z+d),e=at(x+w,y,z+d);
  const chip=min(h*.19,w*.035),v=at(x,y-h,z),u=at(x+w,y-h,z);
  const i=at(x,y-chip,z),j=at(x+w,y-chip,z);
  f.quad(a,b,c,e,tone,light*1.22);
  f.quad(a,b,i,j,tone,light*1.35,light*1.16);
  f.quad(i,j,v,u,tone,light*.65,light*.31);
  f.quad(a,c,v,at(x,y-h,z+d),tone,light*.32);
  f.quad(b,e,u,at(x+w,y-h,z+d),tone,light*.72);
  f.quad(v,u,at(x,y-h,z+d),at(x+w,y-h,z+d),0x202928);
 }
 return slab;
}
function stairs(f:Faces,p:Props,at:Frame,size:number,base:number,front:number){
 const slab=masonry(f,at);
 for(let i=0;i<12;i++){
  const top=base+.36*size*i,edge=front+size*(.64*i+.55*Math.floor(i/4));
  const w=size*(4.8-.075*i+.21*sin(7*i));
  const joint=size*(.27+.6*sin(i*2)),long=i%4===3;
  const shade=(i<3?.56:i===6||i===7?.69:1)*(.89+.15*sin(7.5*i));
  const depth=size*(long?1.39:.87);
  const chip=i===4||i===9?.89*size:0;
  slab(-w+chip,top,edge,w+joint-chip,.7*size,depth,long?0xe1bd83:0x948f74,shade);
  slab(joint+size*.09,top+.034*size,edge+.16*size*cos(i*2),w-joint-(i===2?1.52*size:0),.79*size,depth,long?0xe1bd83:0x968f7a,shade*.89);
  slab(-w,top-.42*size,edge+.15*size,2*w,4*size,depth,0x364039);
  // Leave the middle exposed. Rubble and damp moss eat into both edges.
  for(const side of [-1,1]){
   const x=side*(w-.42*size),v=at(x,top-.13*size,edge+.21*size);
   const r=(1.12+.43*cos(i*1.43+side))*size;
   p.put(v,2.1*r,r*.83,1.32*r,i%3?0x474e3c:0x5f624d,i,stone,side*.33);
   p.put(at(x*.86,top+.18*size,edge+.42*size),r*1.58,.41*r,r,0x59652c,i*.4,stone);
   if(i%3===1)ferns(f,at(x,top+.1*size,edge),.92*r);
  }
 }
}

// Clusters and roots are silhouettes at driving distance.
const figRoot=new CylinderGeometry(.44,.63,1.15,8);
function grove(p:Props,at:Frame,garden?:Grove,scale=1){
 const taper=garden?figRoot:undefined;
 function crown(x:number,y:number,z:number,r:number,k:number){
  if(garden)return garden.crown(at(x,y,z),r*scale,k);
  p.put(at(x,y,z),r*1.83,r*1.48,r*1.61,0x143935,k,stone,.3*sin(k));
  for(let j=0;j<6;j++){
   const a=j*2.39+k,h=.23+.31*sin(a*3),l=.85+.21*cos(a*7);
   const color=h<.19?0x204b40:sin(a*4)>.4?0x658038:0x3b663c;
   p.put(at(x+.62*r*sin(a),y+h*r,z+r*.52*cos(a)),r*l*1.3,r*l,r*l,color,a,stone,.29*cos(a));
  }
 }
 function root(bends:number[][],thickness:number,tone:number){
  let last:Vector3|undefined;
  bends.forEach(([x,y,z],i)=>{
   const v=at(x,y,z);
   if(last)p.beam(last,v,scale*thickness*(1-.74*i/bends.length),tone,taper);
   last=v;
  });
 }
 return {crown,root};
}

function ferns(f:Faces,v:Vector3,r:number){
 for(let i=0;i<11;i++){
  const a=i*2.4+v.x,reach=r*(.76+.25*sin(a*5)),h=r*(.48+.22*cos(a*3));
  const leaf=(l:number,y:number,w:number)=>new Vector3(v.x+l*reach*cos(a)-w*r*sin(a),v.y+y*h,v.z+l*reach*sin(a)+w*r*cos(a));
  const tone=i%2?0x7d9d41:0x456e38;
  const tip=leaf(1,.52,0),rib=leaf(.54,1,0);
  for(const side of [-1,1])f.quad(v,leaf(.54,.87,.099*side),rib,tip,tone,.54,side>0?1.12:.85);
 }
}

// A shaded pocket on the right bank of the first crossing. The toe of the
// stair passes through the existing side channel, outside both gravel lines.
function fordBank(scene:Scene,land:Land,garden?:Grove,finish?:Material){
 const f=new Faces(),p=new Props(),at=creek,{crown,root}=grove(p,at,garden);
 stairs(f,p,at,1,-.24,0);
 // Rejoin the far gravel bank, below the step edges at the front.
 for(let i=-8;i<14;i++){
  const x=i*2.3,front=9.7+sin(i*1.6)+max(0,-x-3)*2.26,h=3.8+.8*cos(i);
  const a=at(x,h,front),b=at(x+2.6,h,front);
  const depth=at(x,0,front+13);
  depth.y=land.at(depth.x,depth.z)-1;
  const next=at(x+2.6,0,front+13);next.y=land.at(next.x,next.z)-1;
  f.quad(a,b,at(x,-3,front),at(x+2.6,-3,front),0x36413a);
  f.quad(a,b,depth,next,0x3c593a);
  const size=5.6+2*cos(i*2);
  p.put(at(x,h-3,front+6),10,9,13,0x354b3a,i,stone);
  if(x>5||x< -7){
   p.put(at(x,.22,front-1),6+sin(i*3),7+cos(i*3),8,i%2?0x585f55:0x536356,i,stone,.33*sin(i));
   crown(x,h,front-1,2.7+.64*sin(i),i+8);
   if(x>5){
    p.put(at(x,-.64,front-5),7,4+cos(i),7,0x576160,i,stone);
    if(i%3!==1)ferns(f,at(x,.34,front-4),1.9+.85*cos(i));
   }
  }
  crown(x,h+1,front+6,size,i);
  if(x>6){
   const b=at(x,-1,front-7+2*sin(2*i));
   b.y=land.at(b.x,b.z)+.38;
   p.put(b,6.3,4.7+1.8*sin(i),6.5,0x626f64,i*.41,stone,.36*sin(i*3));
  }
  if(i%3===0){
   const head=at(x,h+8,front+8);
   p.beam(at(x-1,-3,front+9),head,.87,0x453e30);crown(x,h+9,front+8,6.6,i+2);
  }
 }
 for(const side of [-1,1])for(let i=0;i<10;i++){
  const x=side*(6.5+.46*sin(i)),z=i*1.6-.8,y=i*.54;
  const r=4.4+.64*cos(i*1.5);
  p.put(at(x,y-1.68,z),r,5.2,r*1.2,i%2?0x465052:0x5d685b,i,stone,.33*sin(i));
  if(i%2===1)ferns(f,at(x*.79,y-.11,z),1.92);
  if(i>2)crown(x+side*.86,y+1.1,z,2.21+sin(i),i);
 }
 root([[-5.5,12,9],[-4,7,8],[-4.4,4,7],[-4,2.9,5],[-5,1.5,2],[-4,-.6,-1]],1.21,0x887659);
 root([[-4.6,6,8],[-3.5,3.8,7.8],[-2.2,3.42,7],[-1.5,2.9,6],[-1.8,2,5]],.55,0xa59067);
 root([[-4.3,6.2,8],[-6.2,4.3,8],[-6.1,2.4,5],[-8.7,1.6,3]],.79,0x675a41);
 crown(-5,12.5,9,6,1);crown(4,10.3,11,4.4,2);
 crown(4.9,6,8.5,2.32,2);crown(2.1,7,9.5,1.67,3);
 for(let i=0;i<13;i++){
  // Recess the overhanging crowns behind the broken pier on approach.
  const offset=48+7*cos(i*.54);
  const v=point(4398+i*6,garden?max(offset,49):offset);
  v.y=land.at(v.x,v.z);
  const r=5.1+2.2*cos(i*2.6);
  p.put(v,1.6*r,1.54*r,2.1*r,0x405046,i,stone,.24*sin(i));
  v.y+=r*1.18;
  if(garden)garden.crown(v,r,i*.69);
  else p.put(v,2*r,1.7*r,1.8*r,0x255340,i*.69,stone);
 }
 for(let i=0;i<9;i++)ferns(f,at(2.5+.42*i,3.27+.19*sin(i),8.5+.4*cos(i)),1.4+i*.14);
 if(garden){
  // Keep one broken end of the beam exposed above the water.
  crown(6.7,7.1,5.2,1.84,12);
  crown(6.1,4.3,4,1.22,13);
  crown(5.9,10.1,5.6,1.13,11);
  root([[6.8,8,6],[6,7,5],[5.6,6.4,4.9],[5.8,3.6,4.4],[5,2,4],[5.2,.5,2]],.41,0x6c5d39);
  root([[-4.2,3.6,6],[-3.5,2,4.4],[-2.8,1.7,3.7],[-2.4,.8,2.3],[-1.7,-.5,1.4]],.42,0x857053);
  root([[-4.9,1.6,2.2],[-3.9,.87,1.4],[-3.45,.35,.8],[-2.1,-.9,-1.9]],.27,0x726049);
  for(const side of [-1,1])for(let i=0;i<14;i++){
   const z=i*.7;
   garden.fern(at(side*(4.1+.7*sin(i)),z*.42-.15,z),.91+.32*cos(i*2),i+side);
   garden.scrub(at(side*5.6,z*.46-.46,z),1.64+.8*cos(i*1.37),i);
  }
  garden.flush();
 }
 f.flush(scene,finish);p.flush(scene);
}

// An eroded spur projects from the tea-field side. Its front drops through
// the fog to solid ground. Leave a level bench for the footpath, with an
// irregular break through the tree line above the lintel.
function spur(f:Faces,p:Props,land:Land,gate:Frame,garden?:Grove){
 const {crown}=grove(p,gate,garden,1.24);
 let prev:Vector3[]=[];
 for(let i=-30;i<=30;i++){
  const x=i*3.8,t=Math.abs(x),q=t/114;
  const fold=sin(i*.51)+.4*cos(i*1.41)+.34*sin(i*2.84);
  const z=112*q*q+min(1,t/25)*9*fold;
  const fall=106*q*q*q;
  const y=13+6*fold+min(t*.23,10)+4*sin(i*.3);
  const back=gate(x,-48,226);
  const toe=gate(x,-324,z-53);
  toe.y=min(toe.y,land.at(toe.x,toe.z)-6);
  const col=[toe,gate(x,-134,z-40),gate(x,-85+fold*5,z-24),gate(x,-58,z-25+4*fold),
   gate(x,-38+3*fold,z-16),gate(x,-19,z-19),gate(x,-8.5+min(4,t*.19)*fold,z-17),
   gate(x,-8.1+min(6,t*.15)*fold,z+4),gate(x,-1,z+6),gate(x,-.8,z+29),
   gate(x,y,z+32),gate(x,y+4*fold,106+z*.31),back];
  for(let j=1;j<col.length;j++)col[j].y-=fall*min(1,j/4);
  if(garden){
   // The return of the ridge faces the exit bend. Fold the long rear
   // facets below the road and follow the new slope with the canopy.
   // Keep the front ledge and the silhouette around the gate intact.
   col[11].y-=31+min(21,max(0,x*.52));
   for(let j=1;j<=5;j++){
    const k=i*2.45+j*6.71;
    const v=col[10].clone().lerp(col[11],.15*j+.04*cos(k));
    if(v.y<sample(9450).y-85||!land.clear(v,12))continue;
    const r=7.3+2.55*cos(k*2.71);
    v.y+=.25*r;
    garden.crown(v,r,k);
   }
  }
  if(prev.length){
   const shades=[0xb5d5d9,0xabcbd3,0x85abbc,0x608296,0x354d55,0x263c43,0x596145,0x283b36,0x24342e,0x233c35,0x325038,0x36493b];
   for(let j=0;j<col.length-1;j++){
    const light=.83+.24*sin(i*1.6+j*.26)+.14*sin(i*.49);
    const lit=1+(light-1)*min(1,j*.37);
    f.quad(prev[j],prev[j+1],col[j],col[j+1],shades[j],lit,lit*.92);
   }
  }
  if(t>13){
   p.put(gate(x,-1-fall,z+5),21,20+8*sin(i),23,0x33413e,i,stone,.31*cos(i));
   crown(x,6+4*fold-fall,z+3,8+3*cos(i),i);
   if(i%2===0)crown(x,3+3*fold-fall,z-8,6.3+cos(i),i*4);
   if(i%3===0)p.put(gate(x,-32-fall,z-12),18,59+9*fold,22,0x364745,i,stone,.1*sin(i));
   if(sin(i*2)>.32)crown(x,-11+6*fold-fall,z-16,6.1+2.4*sin(i),i*3);
  }
  crown(x,y+3-fall,z+34,10+3*sin(i),i+4);
  if(i%2===0)crown(x,y+5-fall,z+52,11+5*cos(i*.67),i+2);
  prev=col;
 }
}

// Two physical apertures. The sunlit stone and leaves behind the second
// frame appear by parallax; no billboard, marker or timed light.
function passage(scene:Scene,land:Land,gate:Frame,garden?:Grove,finish?:Material){
 const k=garden?1.8:1;
 const f=new Faces(),p=new Props(),slab=masonry(f,gate),{root,crown}=grove(p,gate,garden,k);
 spur(f,p,land,garden?highSpur:gate,garden);
 if(garden)f.flush(scene);
 stairs(f,p,gate,1.93,-7.62,-17.8);
 // Fractured layers beneath the surviving stair, narrowing into the mist.
 for(let i=0;i<5;i++){
  const a=gate(-14-i*1.3,-10-i*4.3,-18-i);
  p.put(a,(27-i*1.7)*k,8*k,17*k,0x455453,.14*i,stone,-.12);
  p.put(gate(3,-14-i*6,-17),(24-i)*k,12*k,14*k,0x3c4a51,i*.62,stone,-.19);
  if(i%2===0)crown(-10-i*2,-9-i*4.2,-23,3.5,i);
 }
 for(const side of [-1,1]){
  const x=side<0?-6.4:3.5;
  for(let i=0;i<5;i++){
   slab(x,i*1.8+1.74,.14*cos(i*3),2.9,1.81,4.1,side<0?0xad936a:0x596258);
   const left=side<0?-23:6.4;
   for(let j=0;j<3;j++)slab(left+j*5.54,i*2.1+.9,.72+.24*sin(j+i),5.53,2.12,8.1,0x6d7060,.96+.32*cos(i+j));
  }
  slab(side<0?-7:3.5,8.9,3.8,3.5,10.2,18,0x182623);
  slab(side<0?-5:1.92,6.4,15,3.08,8,3,0x151f1c);
 }
 slab(-3.56,0,0,7.12,2,20,0x262a22);
 slab(-5,8.95,15,10,2.56,3,0x17201d);
 slab(-10,11.36,-.72,20,2.42,7,0xe1bc7d);
 slab(-12.7,12.28,-.15,26,1.04,8,0x908461);
 slab(-11,13,6,22,4.16,16,0x23302b);
 slab(-3.8,6,21,7.6,6.1,1.5,0xffd77a,1.48);
 crown(-2.5,1.5,20,2.2,1);
 crown(3.35,4,20,2.12,3);
 for(let i=-4;i<=4;i++){
  if(garden&&Math.abs(i)<2)continue;
  crown(i*4,15.8+sin(i*3),5.6+2.3*cos(i),4.2+1.5*cos(i),i);
 }
 root([[-14,24,4],[-12,13,-1],[-10,9,-3],[-11,3,-3],[-9,-2,-5],[-13,-7,-9]],3.9,0x756747);
 root([[-11,15,1],[-8,12,-1],[-6.2,11,-1],[-7,6,-2],[-5,2,-2],[-6,-2,-7],[-11,-5,-13]],1.86,0xaa945f);
 root([[-11,10,-3],[-14,7,-3],[-16,2,-5],[-15,-3,-11],[-17,-8,-14]],1.77,0x736944);
 crown(-14,24,7,10,1);crown(13,12,4,7,2);
 if(garden){
  // A fig straddling the fractured left wing, with a fork above the lintel.
  root([[-13,18,1],[-10,20,1],[-8,22,2],[-5,23,2]],2.2,0x605638);
  root([[-13,19,2],[-16,17,1],[-18,17,-2],[-20,18,-3]],2,0x675e40);
  root([[-12,12,-2],[-13,9,-2],[-12,5,-4],[-13,2,-4],[-10,-4,-11]],1.4,0x625638);
  root([[-10,10,-2],[-8,9,-2],[-7.6,5,-3],[-6,2,-3],[-8,-4,-9]],.88,0x988055);
  crown(-7.5,23,2,5.8,21);crown(-18,18,-1,6.3,22);
  for(const side of [-1,1])for(let i=0;i<12;i++){
   const x=side*(9+i*1.1),z=-2+2*cos(i*2);
   crown(x,10+sin(i),z,1.96+sin(i*3.6),i+side);
   garden.scrub(gate(x,7.9,z),3.5+cos(i),i+3);
   garden.scrub(gate(side*(8.9+cos(i)),.41-i*.74,-i*1.61),3+.7*sin(i),i);
  }
 }
 for(let i=0;i<6;i++){
  crown(11+i*2,1+2*cos(i),-3-i,4.5+sin(i),i);
  ferns(f,gate(-8-i*1.6,-2,-7-i),3.1+i*.72);
 }
 garden?.flush();
 f.flush(scene,finish);p.flush(scene);
}
// Successive courses project out over the gap. Leave daylight under the corbels.
function pier(f:Faces,at:Frame,center:number,z:number,base:number,size:number,shade=1){
 const slab=masonry(f,at);
 for(let j=0;j<4;j++){
  const w=(j===0?3.2:j===3?2.6:2.25)*size;
  const x=center-w/2+.19*size*sin(j*4);
  slab(x,base+(1.8*j+1.76)*size,z,w,1.83*size,2.65*size,j%2?0x98805c:0xb6a077,1.26*shade);
 }
 for(let j=0;j<3;j++){
  const w=(3.12+j*.59)*size;
  slab(center-w/2,base+(7.71+j*.58)*size,z-(.23+j*.24)*size,w,.63*size,3.42*size,
   j===1?0x5f6646:0xebcd91,1.43*shade);
 }
}

// Three narrow recesses between four blocks, below a projecting cap.
function frieze(f:Faces,at:Frame,x:number,y:number,z:number,k:number){
 const block=masonry(f,at);
 block(x-4*k,y+1.58*k,z+.4*k,8*k,1.6*k,3.52*k,0x332e20);
 for(let i=0;i<4;i++)block(x+(2.2*i-4)*k,y+1.58*k,z,1.4*k,1.61*k,.54*k,0xdab577);
 block(x-4.7*k,y+2.16*k,z-.35*k,9.4*k,.62*k,4.6*k,0xedcb91);
}
function remnants(scene:Scene,gate:Frame,finish?:Material){
 const f=new Faces();
 const k=finish ? .98 : .74;
 pier(f,creek,4.37,5.26,1.12,k);
 masonry(f,creek)(4.37-3.98*k,1.12+10.04*k,5.26-.66*k,5.41*k,1.24*k,2.94*k,0xc9b180,1.28);
 if(finish){
  frieze(f,creek,3.48,10.92,4.82,.51);
  f.flush(scene,finish);
 }
 pier(f,gate,-5.61,-1.84,-.29,1.06);
 pier(f,gate,5.61,-1.84,-.29,1.06);
 const lintel=masonry(f,gate);
 lintel(-8.7,11.47,-1.92,17.4,2.23,1.6,0xe3c18e,1.6);
 lintel(-10.3,12.37,-2.28,20.6,.97,2.6,0xf2d099,1.43);
 if(finish){
  lintel(-6.4,13.52,-1.82,12.8,1.23,3.7,0x796345);
  frieze(f,gate,0,13.52,-1.96,1);
 }
 f.flush(scene,finish);
}
// An old colonnade crosses the gap between two strips of tea. Its far
// end is lost in the bank. The steps only lead up to the first two bays.
function hillside(scene:Scene,land:Land,garden:Grove,finish:Material){
 const at=colonnade(land),f=new Faces(),p=new Props(),slab=masonry(f,at);
 const {root,crown}=grove(p,at,garden);
 stairs(f,p,at,1.14,-4.53,-10.43);
 for(let i=-3;i<3;i++){
  const x=i*4.12;
  slab(x,0,.16*sin(i),4.15,9,9,0x545444);
  slab(x-.12,.26,-.46,4.37,.61,6,0xb09b6a);
  for(let j=0;j<3;j++)slab(x,2.2*j+2.44,6.1+.18*cos(i),4.1,2.25,4,0x3c493e);
  crown(x,6.8+.65*sin(i),8.4,3.66+.9*cos(i),i);
 }
 for(const x of [-9.9,-3.3,3.3])pier(f,at,x,0,.23,1.18,x===-3.3 ? .56 : .37);
 slab(-12.1,11.96,-.9,8.6,1.31,5.5,0x94845e);
 slab(-3.5,11.86,-.86,9.37,1.26,4.9,0x756c4e);
 slab(-11,12.47,-1.21,16.12,.63,5.21,0xb69f74);
 frieze(f,at,-6.4,12.44,-1,.82);
 // A smaller fragment has fallen into the roots at the uphill end.
 slab(7.9,3.93,0,3.93,4,3.1,0x655d49);
 const fallen:Frame=(x,y,z)=>at(4.7+.92*x+.39*y,6.42-.39*x+.92*y,z);
 masonry(f,fallen)(0,0,-.3,8.3,1.71,4.6,0x938461);
 root([[6,19,4],[7,15,2],[6,11,0],[5,9,-1],[6,6,-1],[6,2,-2],[5,-3,-6]],3.05,0x665837);
 root([[6,16,2],[4,14,1],[3,13,-1],[2,10,-1],[3,5,-1],[2,2,-1],[3,0,-2]],1.02,0x9a8053);
 root([[6,11,0],[7,8,-1],[9,6,-1],[10,1,-3]],1.32,0x756142);
 root([[7,16,3],[4,17,1],[2,18,0],[-2,18,1]],1.62,0x67583f);
 crown(6.3,19,3,7.2,8);crown(.3,18,.7,5.2,3);crown(10,13.1,1,5.6,9);
 // Let the planted windbreak reclaim the outer bays and the broken cornice.
 root([[-14,11,-1],[-12,9,-2],[-13,4,-3],[-12,-2,-3],[-14,-9,-4]],1.13,0x564932);
 crown(-14,10,-1,3.51,17);crown(-13,4,-2,3.39,21);crown(-9,1,-2,2.54,23);
 crown(4,13,-.72,3.04,2);crown(5.5,7,-1,2.48,5);crown(4,2,-2,2.04,3);
 for(let i=0;i<10;i++){
  const x=-.38+.47*i,y=12.37+.3*sin(i*1.38);
  crown(x,y,-1.1,.91+.34*sin(i*2.1),i);
  root([[x,y,-1.36],[x+.12,11,-1.42],[x-.1,9.9+1.07*cos(i),-1.28]],.15,0x394329);
  if(i%2)crown(x,10.74+cos(i),-1.35,.68,i);
 }
 const base=at(0,0,0).y;
 for(let i=0;i<18;i++){
  const side=i%2?1:-1,x=side*(5.3+.37*i),z=-9+.6*i;
  const v=at(x,0,z);
  v.y=land.at(v.x,v.z);
  garden.ledge(v,2.7+cos(i),2.24+sin(i),2.65,i,.25*sin(i));
  garden.scrub(v,1.96+.71*cos(i*2),i);garden.fern(v,1.78+.6*sin(i),i);
  if(i%3===0)crown(x,v.y-base+2,z,2.71+sin(i),i);
  garden.scrub(at(-11+i*.92,12.23,.8+.5*cos(i)),.96+.65*sin(i),i+1);
 }
 garden.flush();f.flush(scene,finish);p.flush(scene);
}
export function ancientTrail(scene:Scene,land:Land,compose=false,garden?:Grove,finish?:Material){
 fordBank(scene,land,garden,finish);
 const portal=garden?highGate:gate;
 passage(scene,land,portal,garden,finish);
 if(compose)remnants(scene,portal,finish);
 if(garden&&finish)hillside(scene,land,garden,finish);
}
