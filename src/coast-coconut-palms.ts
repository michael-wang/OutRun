import {Color,BufferGeometry,Float32BufferAttribute} from 'three';
import type {NaturePart} from './tree-models';

type Point=[number,number,number];
/** A single vertex-coloured instancing template, no alpha cards, textures,
 * animation, or new material slots. Windswept tapered stem and feathered leaves. */
function coconutPart():NaturePart{
 const position:number[]=[],color:number[]=[],uv:number[]=[];
 const inks=[0x8d7159,0xb09b7d,0x6a533f,0x659653,0x80a967,0x547b52,0x9faf5e].map(rgb=>new Color(rgb));
 const tri=(a:Point,b:Point,c:Point,i:number)=>{
  position.push(...a,...b,...c);
  for(let j=0;j<3;j++){const ink=inks[i];color.push(ink.r,ink.g,ink.b);uv.push(0,0);}
 };
 const lean=(t:number)=>.14*t*t+.025*t;
 const stem=(i:number,j:number):Point=>{
  const t=i/12,a=j*Math.PI/4,r=.033-.014*t+(i%3===0?.0027:0);
  return [lean(t)+r*Math.cos(a),.865*t,-.045*t*t+r*Math.sin(a)];
 };
 for(let i=0;i<12;i++)for(let j=0;j<8;j++){
  const a=stem(i,j),b=stem(i+1,j),c=stem(i+1,j+1),d=stem(i,j+1),shade=i%3===1?1:0;
  tri(a,b,c,(j+i)%5===0?2:shade);tri(a,c,d,shade);
 }
 for(let j=0;j<9;j++){
  const a=j*2.39996,dx=Math.cos(a),dz=Math.sin(a);
  const up=(j%3)*.07,reach=.44+.075*Math.sin(j*2.71)+.024*(j%3);
  const point=(t:number,side=0,y=0):Point=>[
   lean(1)+dx*reach*t-dz*side,.868+(.155+up)*Math.sin(Math.PI*.88*t)-(.210-up)*t*t+y,-.045+dz*reach*t+dx*side,
  ];
  for(let row=0;row<7;row++){
   const t0=row/7,t1=(row+1)/7,w0=.043*Math.sin(Math.PI*t0*.91),w1=.043*Math.sin(Math.PI*t1*.91);
   tri(point(t0,-w0),point(t0,w0),point(t1,w1),4);
   tri(point(t0,-w0),point(t1,w1),point(t1,-w1),3);
   tri(point(t0,w0,-.007),point(t0,-w0,-.007),point(t1,0,-.007),5);
  }
  for(let k=0;k<7;k++){
   const t=.155+k*.113,w=(.046+.057*Math.sin(Math.PI*t))*(1-.40*t);
   for(const side of [-1,1]){
    const start=point(t,0),tip=point(Math.min(1.10,t+.20),side*w,-.042-.022*t);
    const wing=point(t+.157,side*w*.52,-.010),ridge=point(t+.063,side*w*.64,.010);
    const lo=point(t+.142,side*w*.40,-.027);
    if(side>0){tri(start,wing,ridge,4+(k+j)%3);tri(ridge,wing,tip,3+(k+j)%2);tri(start,tip,lo,5);tri(start,lo,ridge,3);}
    else{tri(start,ridge,wing,4+(k+j)%3);tri(ridge,tip,wing,3+(k+j)%2);tri(start,lo,tip,5);tri(start,ridge,lo,3);}
   }
  }
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(position,3));g.computeVertexNormals();
 const normal=Array.from(g.getAttribute('normal').array);g.dispose();
 return {position,color,normal,uv};
}
export const coconutPalm={parts:[coconutPart()]};
export const COCONUT_DRAW_DISTANCE=475;

// Finite shoreline groups, deliberately spaced to retain long views of the
// water. Counts apply before dry-land/structure clearance.
export const COAST_COCONUT_GROUPS=[
 [758,6],[1165,5],[1790,3],[2494,6],[3650,5],[4350,6],
 [4780,7],[5380,5],[5740,6],[7100,6],[7480,5],[8870,5],[9600,7],
] as const;
