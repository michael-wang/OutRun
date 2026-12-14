import {grades as coastal} from './d12/island.js'
import {Vector3,MathUtils} from 'three';

// Metres in the horizontal plane, clockwise from north. Three.js +X east, -Z north.
export const finish=21600;
export const laneWidth=4,half=3*laneWidth;
export const tower=16746, crossing=16321, under=2538;
export const turns=[
 [600,410,29],[1180,460,-43],[1790,400,26],[2140,220,-12],
 [2960,440,-41],[3470,420,67],[3960,260,-35],[4390,410,72],
 [4990,330,52],[5310,230,-50],[5720,350,59],[6280,374,-70.48322],
 [6820,295,55.78833],[7230,191,-96.07669],[7560,214,119.48189],[7900,188,-81.70775],
 [8450,354,-40.3515],[9020,191,11.34895],[9540,340,133],[10040,270,-36],
 [10410,195,59],[10910,274,104],[11310,238,-60],[11760,300,-10.32335],
 [12210,168,81.20128],[12590,187,-71.32417],[13050,190,16.38758],[13440,221,35.59569],
 [13850,142,-72.97666],[14270,208,48.00836],[14720,200,-51.56867],[15150,330,38],
 [15585,264,43.32038],[15893,208,-19.57901],[16163,230,11.25863],[17500,264,53],
 [17980,300,-32],[18380,186,-48.08118],[18830,163,83.0927],[19350,230,-97.54256],
 [19800,255,-143.61644],[20220,165,75.5263],[20610,157,-66.75885],[20940,200,24.38004],
] as const;
export const profile=[[0,6],[1200,10],[2100,7],[2740,7],[3070,4.1],[3330,4.1],[3790,15],[4550,18],[5700,48],
 [6470,39],[6950,56],[7360,86],[7670,96],[8120,128],[9550,210],[10300,224],[11500,195],[12900,112],[14000,84],
 [14700,95],[15760,42],[16162,52],[17200,52],[17510,40],[18200,22],[19000,37],[20350,12],[21600,16]];
export const sections=[
 [0,'潮汐街口'],[1340,'海風國小'],[1650,'紅橋橋下'],[2880,'白帆漁港'],[4650,'樟樹林蔭道'],[5470,'雙溪橋'],[6550,'梯田三折'],
 [8400,'雲頂水塔'],[11340,'望海茶園'],[12080,'山腰茶寮'],[12800,'杉林明隧道'],[13350,'茶村'],[14500,'山城車站'],
 [15730,'回帆大橋'],[17355,'風口庄'],[18100,'風車嶺'],[18860,'石門灣'],[19370,'浪切彎'],[20250,'飛鳶灘'],[21040,'白燈港'],
] as const;
export const checkpoints=[4650,8400,11600,15730,17355];
// Bearings close the revised hill sections back onto the water-tower view, rail crossing and pylon.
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
// Superelevation in the route frame, right-hand elevation gain per lateral metre.
// Run it out over a full transition before junctions, viaducts and the next change of direction.
export const banks=[
 [4390,.134],[4990,.177],[5310,.15],[6820,.168],
 [7230,.203],[7560,.224],[7900,.19],[8450,.148],[9540,.246],[10910,.221],
 [18380,.162],[18830,.192],[19350,.215],[19800,.236],[20220,.186],[20610,.167],
].map(([s,slope])=>{
 const [,length,degrees]=turns.find(([centre])=>centre===s)!;
 const radius=s===4390?89:Math.max(length/2,s===6820?148:142);
 return {s,radius,slope:coastal.get(s)??-Math.sign(degrees)*slope};
});
const cross=new Float32Array(n);
for(const {s,radius,slope} of banks){
 for(let i=Math.ceil(s-radius);i<s+radius;i++)
  cross[i]=slope*MathUtils.smoothstep(radius-Math.abs(i-s),0,radius*.82);
}
export function crossfall(s:number){
 const i=MathUtils.clamp(Math.floor(s),0,n-2);
 return MathUtils.lerp(cross[i],cross[i+1],MathUtils.clamp(s-i,0,1));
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
 return {x:mix(X),y,z:mix(Z),g,h:mix(H),k:mix(K),bank:crossfall(s)};
}
// Local wheel pitch includes the twist of the banking away from the centreline.
export function roadGrade(s:number,d:number,p=sample(s)){
 return (p.g+.5*d*(crossfall(s+1)-crossfall(s-1)))/(1-p.k*d);
}
export function point(s:number,d=0,up=0,out=new Vector3()){
 const {x,y,z,h,bank}=sample(s);
 return out.set(x+d*cos(h),y+up+MathUtils.clamp(d,-20,20)*bank,z+d*sin(h));
}
export const road=(s:number,d:number,out:Vector3)=>point(s,d,0,out);
export function opening(s:number){
 return (s>=15520&&s<=17485)||(s>=3810&&s<=4300)||(s>=5500&&s<=5940)||(s>=14940&&s<=15280);
}
export const gates=[0,2660,6620,8650,10620,12700,14450,15295,17400,18520,20200];
