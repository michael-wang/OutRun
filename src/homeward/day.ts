import {Color,MathUtils,Vector3} from 'three';
import {checkpoints,finish} from './route';

// Use station, never elapsed wall time. A section start and a retry see the same light.
// Each vista has its own light. Move through the intermediate colours under cover,
// hold the colour over a reveal, and keep the sun away from the braking sightline.
// s, solar arc, horizon, zenith, fog, sun tint, skylight, direct, daylight, haze per km
const dawn=[13,0xffb885,0x6894bf,0xffd9bc,0xffc086,1.57,1.87,.91,.248];
const harbour=[66,0xc2ede9,0x2078c6,0xc9ebed,0xfff3ca,1.66,2.3,1,.194];
const forest=[115,0xd6ebcb,0x628fb3,0xc5dcc5,0xffdea2,1.36,2.43,.86,.41];
const highland=[40,0xf8d290,0x5883c7,0xf9dfb5,0xffcd91,1.58,2.37,.95,.243];
const tea=[115,0xc4e2f3,0x347dbe,0xc8e3e9,0xfff9ea,1.75,2,1,.213];
const keys=[
 [0,...dawn],[1370,...dawn],[2840,...harbour],[4010,...harbour],
 [checkpoints[0]+180,...forest],[5330,...forest],
 [6080,83,0xfff5d5,0x369ec8,0xcce7eb,0xfff2ce,1.69,2.1,1,.25],
 [7680,...highland],[checkpoints[1],...highland],
 [9360,57,0xffe1b1,0x216fb5,0xf7d5b6,0xffe1ad,1.69,2.18,1,.23],
 [10180,78,0xffeed3,0x3a86ca,0xe6f2f5,0xfff6da,1.75,2.08,1,.22],
 [11030,...tea],[checkpoints[2],...tea],
 [12830,139,0xc6cfdb,0x6d759e,0xc6d0e2,0xffdebf,1.51,1.45,.88,.415],
 [13250,111,0xcde9ec,0x509abb,0xe1f1e5,0xfff7e6,1.68,2,1,.253],
 [14140,123,0xffe5b6,0x649ec4,0xffebcd,0xfff2cd,1.61,2,1,.214],
 [checkpoints[3],170,0xffb474,0x6086b4,0xffd9ae,0xffd197,1.56,1.98,.94,.225],
 [checkpoints[4],175,0xff965d,0x576fac,0xf5c3a5,0xffb36d,1.49,1.78,.83,.24],
 [18500,164,0xffb78b,0x665994,0xffc3b0,0xffc9a2,1.55,1.58,.84,.30],
 [20200,179,0xef7d71,0x56569d,0xd89ca5,0xffae83,1.4,1.23,.67,.25],
 [finish,187,0xbf7380,0x17265c,0x9b829b,0xffac84,1.16,.62,.33,.23],
];
// A shower crossing the saddle, followed by wet streets on both shores.
// The gallery cuts the rain without cutting the gathering cloud.
export function rainfront(s:number,enabled=true){
 if(!enabled)return {cloud:0,rain:0,wet:0};
 const fade=(a:number,b:number)=>MathUtils.smoothstep(s,a,b);
 const cover=1-fade(12922,12965)+fade(13222,13262);
 const cloud=MathUtils.lerp(fade(11540,13260),fade(11540,12880),fade(12100,12500))*(1-fade(14330,15620));
 const rain=(.41*fade(12100,12820)+.59*fade(13236,13600))*(1-fade(14240,15180))*cover;
 const film=fade(12200,12896)*(1-.84*fade(12928,12977)+.84*fade(13210,13250));
 const wet=film*(1-.47*fade(14840,16090)+.28*fade(17100,17620)-.81*fade(17940,18620)+.55*fade(20600,21360));
 return {cloud,rain,wet};
}
// A section restart restores the same lamps as a continuous journey.
export function streetPower(s:number,showers:boolean){
 return MathUtils.smoothstep(s,showers?13120:15180,showers?14300:16600);
}
export function lighting(){
 const horizon=new Color(),zenith=new Color(),fog=new Color(),tint=new Color(),next=new Color(),sun=new Vector3();
 return {sun,horizon,zenith,fog,tint,at(s:number,showers=false){
  let i=1;
  while(i<keys.length-1&&s>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],t=MathUtils.smoothstep(s,a[0],b[0]);
  const mix=(j:number)=>MathUtils.lerp(a[j],b[j],t);
  const color=(c:Color,j:number)=>c.setHex(a[j]).lerp(next.setHex(b[j]),t);
  color(horizon,2);color(zenith,3);color(fog,4);color(tint,5);
  const angle=mix(1)*Math.PI/180;
  sun.set(Math.cos(angle),Math.sin(angle),.24).normalize();
  const {cloud}=rainfront(s,showers);
  horizon.lerp(next.setHex(0x9db2c4),cloud);
  zenith.lerp(next.setHex(0x465772),cloud);
  fog.lerp(next.setHex(0xa2b6c6),cloud);
  tint.lerp(next.setHex(0xedf4ff),cloud);
  return {hemi:mix(6)*(1-.08*cloud),direct:mix(7)*(1-.81*cloud),day:mix(8)*(1-.32*cloud),haze:(mix(9)+.99*cloud)/1000,cloud};
 }};
}
