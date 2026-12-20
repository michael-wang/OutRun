import {type Vector3} from 'three';
import {canopy,lanes,rim} from './network';
import {point} from './route';
import {stripAt} from './shoulder-zones';

type Batch={p:number[];t:number[];v(p:Vector3,c:number,m?:number):void};
// Edge, base, highlight, open soil, tuft and seed. Shared edge vertices
// use the same road coordinates and colours on both sides of a 4 m seam.
const paint={
 soil:[0x97714e,0xbb9060,0xd4af79,0xa3764e,0x896643,0xedd099],
 grass:[0x9b9654,0x769340,0x9cab48,0xbb9b5d,0x546d31,0xc3c859],
 hay:[0xae8948,0xba9a50,0xd8b86c,0xad834b,0x8a873f,0xe4c578],
 gravel:[0x84786a,0x918b81,0xada89e,0x9e805e,0x635e56,0xddd0b6],
 mud:[0x615447,0x755842,0x99816b,0x604935,0x4f4036,0xb0a598],
 sand:[0xc2a276,0xe2c38e,0xf3d8a6,0xcfa573,0xaa8250,0xffedc8],
 leaf:[0x74572f,0xa7873c,0xe5bc5c,0x675129,0x8d6326,0xd5a452]
};
export function dressGround(batch:Batch,s:number,side:number,leaves=false){
 const type=leaves?'leaf':stripAt(s+2,side)?.kind??'soil',colors=paint[type];
 const grass=type==='grass'||type==='hay';
 let seed=(s+37*side)*78277;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 if(!leaves){
  const n=9;
  for(const u of [s,s+4]){
   const edge=lanes(u).edge,w=rim(u,side)-edge;
   for(let j=0;j<=n;j++){
    const i=batch.p.length/3;
    const tone=Math.sin(u*.13+j*2.4)+Math.sin(u*.43+j*.75);
    const f=j===0||j===n?j/n:(j+.21*tone)/n;
    const band=j===0?0:j===n||tone<-1.46?3:tone>.55?2:1;
    batch.v(point(u,side*(edge+w*f)),colors[band],.97+.045*tone);
    if(u!==s&&j)batch.t.push(i-n-2,i-n-1,i-1,i-1,i-n-1,i);
   }
  }
 }
 // Scatter into the existing road batch. A sparse fringe crosses the asphalt
 // seam. Coloured slivers sit close to the ground even at the narrow ends.
 const count=leaves?16:grass?29:type==='gravel'?24:9;
 for(let j=0;j<count;j++){
  const u=s+4*rnd(),edge=lanes(u).edge,w=rim(u,side)-edge;
  if(leaves?rnd()>canopy(u):w<.25)continue;
  const d=side*(edge+(leaves?-1.8*rnd()**2:(w-.1)*rnd()-.06));
  const blade=grass&&Math.abs(d)>edge+.06;
  const len=blade?.014+.026*rnd():.03+.095*rnd(),rise=blade?.05+rnd()*.14:.033;
  const tint=colors[rnd()<.55?4:5],i=batch.p.length/3;
  batch.v(point(u-len,d-len*.56,.019),tint,.78);
  batch.v(point(u,d+len*.68,.021),tint);
  batch.v(point(u+len,d-len*.4,rise),tint,1.17);
  batch.t.push(i,i+1,i+2);
  if(blade){
   for(const wind of [-1,1]){
    const index=batch.p.length/3;
    batch.v(point(u-len,d,.02),colors[4]);
    batch.v(point(u,d+wind*.044,.02),tint);
    batch.v(point(u+.07*rnd(),d+wind*(.05+.06*rnd()),rise*(.52+.5*rnd())),colors[5]);
    batch.t.push(index,index+1,index+2);
   }
  }
 }
}
