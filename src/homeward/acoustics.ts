import {MathUtils} from 'three';
import {rainfront} from './day';
import {flights} from './flocks';
import {lanes,dirt} from './network';
import {shoulder} from './d12/island.js';

const {smoothstep,clamp}=MathUtils;
export function surroundings(s:number,time:number,speed:number,showers:boolean){
 const {rain,wet}=rainfront(s,showers);
 const rise=(a:number,b:number)=>smoothstep(s,a,b);
 const harbour=1-rise(3570,4440),bridge=rise(15280,15790)-rise(17200,17650);
 const coast=rise(18260,18800),bay=rise(20850,21200);
 const pace=smoothstep(speed,0,78),swell=(time:number)=>.5+.32*Math.sin(1.26*time)+.18*Math.cos(1.83*time);
 const sea=(harbour+.43*bridge+coast)*(1-.36*pace);
 return {
  surf:sea*(.48+.52*swell(time)),foam:sea*(.18+.82*swell(time-.58)**2),
  seaPan:-.5*harbour-.32*bridge+coast*(-.5+rise(19100,19740)-.35*bay),
  gallery:rise(12922,12965)-rise(13222,13262),rain,spray:wet*pace,
 };
}

// Use the actual wheel footprints from the chase view, including the island taper.
export function wheelMix(s:number,contacts:readonly {x:number}[]){
 const edge=lanes(s).edge,inner=edge-shoulder(s);
 let strip=0,stones=0,pan=0;
 for(const {x} of contacts){
  const side=Math.sign(x),reach=Math.abs(x);
  const gravel=dirt(s,side)>0?smoothstep(reach,edge-.08,edge+.14):0;
  const paved=smoothstep(reach,inner-.09,inner+.14)*(1-gravel);
  strip+=paved;stones+=gravel;pan+=side*paved;
 }
 return {strip:Math.min(1,strip/2),stones:Math.min(1,stones/2),pan:clamp(pan*.32,-.78,.78)};
}

export function nearbyFlight(s:number){
 // Match the renderer's first visible flock when two visibility windows overlap.
 const flock=flights.find(([at])=>s>=at-365&&s<at+94);
 if(!flock)return;
 const [at,,,direction,kind]=flock;
 if(kind==='egret'||s<at-128||s>at-12)return;
 return {at,kind,direction};
}

export function randomSource(seed:number){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
const tau=2*Math.PI;
export const sampleRate=24000;
export function noiseSample(){
 const random=randomSource(516),data=new Float32Array(sampleRate*3);
 for(let i=0;i<data.length;i++)data[i]=2*random()-1;
 return data;
}

// Close dry flicks followed by a wider, softer wash of leaves.
export function rustleSample(variant:number){
 const random=randomSource(117+variant*829),data=new Float32Array(sampleRate*.36);
 for(let j=0;j<68;j++){
  const start=Math.floor(sampleRate*(.008+.25*random()**1.52));
  const level=(.08+.57*random()**2)*(1-start/data.length);
  let mid=0,high=0;
  for(let k=0;k<1360;k++){
   const n=random()*2-1;
   mid+=.34*(n-mid);high+=.89*(n-high);
   data[start+k]+=(high-mid)*level*Math.min(1,k/39)*Math.exp(-k/275);
  }
 }
 for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i]*2.1);
 return data;
}

// Small, breathy phrases. Each note has its own pitch contour and attack.
export function birdSample(kind:NonNullable<ReturnType<typeof nearbyFlight>>['kind']){
 const random=randomSource(725),out=new Float32Array(sampleRate*2);
 const note=(start:number,length:number,base:number,rise:number,fall:number,weight:number,rasp:number)=>{
  let phase=0,jitter=0;
  const offset=Math.round(start*sampleRate);
  for(let i=0;i<length*sampleRate;i++){
   const t=i/sampleRate,u=t/length;
   jitter=.89*jitter+.11*(random()*2-1);
   const hz=base+rise*(1-Math.exp(-u*12))-fall*u**1.6+base*(rasp*jitter+.014*Math.sin(tau*12*t));
   phase+=tau*hz/sampleRate;
   const env=Math.sin(Math.PI*u)**.68*(.85+.15*Math.cos(41*t));
   const tone=Math.sin(phase)+.33*Math.sin(2*phase)+rasp*(Math.sin(3*phase)+jitter);
   out[offset+i]+=weight*env*tone;
  }
 };
 if(kind==='gull'){
  note(0,.46,740,535,480,.70,.21);note(.55,.26,860,490,565,.52,.24);
  note(.88,.22,815,460,550,.36,.26);
 }else if(kind==='tern'||kind==='swift'){
  const pitch=kind==='tern'?1540:2840;
  note(0,.19,pitch,640,840,.52,.13);note(.24,.14,pitch+120,550,700,.4,.10);
  if(kind==='swift')note(.46,.21,pitch+60,415,775,.39,.09);
 }else{
  const pitch=kind==='kite'?1650:2060;
  note(0,.54,pitch,420,790,.53,.055);note(.59,.18,pitch-150,260,440,.35,.07);
 }
 return out;
}

// Dry initial crack, dropping pressure wave, harbour reflections and scattered sparks.
export function fireworkSample(variant:number){
 const random=randomSource(799+variant*357),out=new Float32Array(sampleRate);
 let low=0,mid=0,air=0;
 for(let i=0;i<out.length;i++){
  const t=i/sampleRate,n=random()*2-1;
  low+=.034*(n-low);mid+=.16*(n-mid);air+=.64*(n-air);
  const crack=(air-mid)*1.8*Math.exp(-t*63);
  const body=(low*4+(mid-low)*.95+.31*Math.sin(tau*(53*t-10*t*t)))*Math.exp(-t*6.7);
  const echo=(mid+.7*low)*(Math.exp(-Math.abs(t-.105)*27)+.5*Math.exp(-Math.abs(t-.241)*20)
   +.25*Math.exp(-Math.abs(t-.37-.037*variant)*10));
  out[i]=(crack+body+echo)*Math.min(1,t*1200);
 }
 for(let j=0;j<52+variant*39;j++){
  const start=Math.floor((.09+.76*random()**1.7)*sampleRate),size=random()**2*.29;
  for(let k=0;k<600;k++)out[start+k]+=(random()*2-1)*size*Math.exp(-k/100);
 }
 for(let i=0;i<out.length;i++)out[i]=Math.tanh(out[i]*1.42)*Math.min(1,(out.length-i)/1300);
 return out;
}
