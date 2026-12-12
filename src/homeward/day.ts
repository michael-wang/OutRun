import {Color,MathUtils,Vector3} from 'three';
import {checkpoints,finish} from './route';

// Use station, never elapsed wall time. A section start and a retry see the same light.
// s, solar arc (degrees), horizon, zenith, fog, sun tint, skylight, direct, daylight
const keys=[
 [0,12,0xffc395,0x698fbe,0xffdfc3,0xffd19b,1.58,1.81,.94],
 [checkpoints[0],60,0xdbf0fa,0x428acd,0xd6ebf4,0xfff6dd,1.65,2.04,1],
 [checkpoints[1],103,0xd7f1fe,0x3985d2,0xd8eefa,0xfff3dc,1.62,2.12,1],
 [checkpoints[2],139,0xffdeb9,0x518ec4,0xffe6ce,0xffe3bb,1.62,2.1,1],
 [checkpoints[3],170,0xffb474,0x6086b4,0xffd9ae,0xffd197,1.56,1.98,.94],
 [checkpoints[4],175,0xff965d,0x576fac,0xf5c3a5,0xffb36d,1.49,1.78,.83],
 [20380,181,0xf2846d,0x424482,0xca98a0,0xffa373,1.32,1.07,.6],
 [finish,187,0xbf7380,0x17265c,0x9b829b,0xffac84,1.16,.62,.33],
];
export function lighting(){
 const horizon=new Color(),zenith=new Color(),fog=new Color(),tint=new Color(),next=new Color(),sun=new Vector3();
 return {sun,horizon,zenith,fog,tint,at(s:number){
  let i=1;
  while(i<keys.length-1&&s>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],t=MathUtils.smoothstep(s,a[0],b[0]);
  const mix=(j:number)=>MathUtils.lerp(a[j],b[j],t);
  const color=(c:Color,j:number)=>c.setHex(a[j]).lerp(next.setHex(b[j]),t);
  color(horizon,2);color(zenith,3);color(fog,4);color(tint,5);
  const angle=mix(1)*Math.PI/180;
  sun.set(Math.cos(angle),Math.sin(angle),.24).normalize();
  return {hemi:mix(6),direct:mix(7),day:mix(8)};
 }};
}
