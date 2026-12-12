import {Vector3,MathUtils} from 'three';

// Metres in the horizontal plane, clockwise from north. Three.js +X east, -Z north.
export const finish=21600;
export const half=11.2;
export const tower=16746, crossing=16321, under=2538;
export const turns=[
 [600,410,29],[1180,460,-43],[1790,400,26],[2140,220,-12],
 [2960,440,-41],[3470,420,67],[3960,260,-35],[4390,410,72],
 [4990,330,52],[5310,230,-50],[5720,350,59],[6280,380,-74],
 [6820,320,51],[7230,280,-70],[7690,270,79],[8120,300,-56],
 [8690,330,-78],[9120,200,46],[9540,340,133],[10040,270,-36],
 [10410,195,59],[10910,274,104],[11310,238,-60],[11760,300,-26],
 [12210,218,66],[12590,187,-53],[13050,190,33],[13440,221,46],
 [13850,192,-62],[14270,184,34],[14720,191,-63],[15150,330,38],
 [15600,260,35],[17500,264,53],[17980,300,-32],[18380,186,-48],
 [18830,210,74],[19350,270,-90],[19800,285,-144],[20220,165,69],
 [20610,165,-64],[20940,200,30],
] as const;
export const profile=[[0,6],[1200,10],[2100,7],[2850,7],[3790,15],[4550,18],[5700,48],
 [6470,39],[8120,124],[9550,210],[10300,224],[11500,195],[12900,112],[14000,84],
 [14700,95],[15700,52],[17420,52],[18200,22],[19000,37],[20350,12],[21600,16]];
export const sections=[
 [0,'潮汐街口'],[1650,'紅橋橋下'],[3100,'漁市口'],[4650,'雙溪橋'],[6550,'茶坡'],
 [8400,'水塔彎'],[11340,'望海茶園'],[12080,'杉林明隧道'],[14500,'山城車站'],
 [15730,'回帆大橋'],[17355,'風口庄'],[19215,'浪切彎'],[21040,'白燈港'],
] as const;
export const checkpoints=[4650,8400,11600,15730,17355];
const {cos,sin,PI}=Math;
const n=finish+201;
const X=new Float64Array(n), Z=new Float64Array(n),H=new Float64Array(n),K=new Float64Array(n);
for(const [c,l,d] of turns){
 for(let i=Math.ceil(c-l/2);i<c+l/2;i++)
  K[i]=d*PI/180/(l*.78)*MathUtils.smoothstep(.5-Math.abs(i-c)/l,0,.22);
}
for(let i=1;i<n;i++){
 H[i]=H[i-1]+.5*(K[i-1]+K[i]);
 X[i]=X[i-1]+.5*(sin(H[i-1])+sin(H[i]));
 Z[i]=Z[i-1]-.5*(cos(H[i-1])+cos(H[i]));
}
const grades=profile.slice(1).map(([s,y],i)=>(y-profile[i][1])/(s-profile[i][0]));
export function elevation(s:number){
 let y=6+grades[0]*s,g=grades[0];
 for(let i=1;i<grades.length;i++){
  const t=s-profile[i][0],dg=grades[i]-grades[i-1];
  if(t<=-155)break;
  y+=dg*(t>=155?t:(t+155)**2/620);
  g+=dg*Math.min(1,(t+155)/310);
 }
 return {y,g};
}
export function sample(s:number){
 const i=MathUtils.clamp(Math.floor(s),0,n-2),f=s-i;
 const mix=(a:Float64Array)=>a[i]+(a[i+1]-a[i])*f;
 const {y,g}=elevation(s);
 return {x:mix(X),y,z:mix(Z),g,h:mix(H),k:mix(K)};
}
export function point(s:number,d=0,up=0,out=new Vector3()){
 const {x,y,z,h}=sample(s);
 return out.set(x+d*cos(h),y+up,z+d*sin(h));
}
export const road=(s:number,d:number,out:Vector3)=>point(s,d,0,out);
export function opening(s:number){
 return (s>=15520&&s<=17485)||(s>=3810&&s<=4300)||(s>=5500&&s<=5940)||(s>=14940&&s<=15280);
}
export const gates=[0,3420,6680,8650,10620,12700,14450,15480,17400,18950,20200];
