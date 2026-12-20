import {sampleRate} from './acoustics';
import {setup,type SoundKey} from './shoulder-settings';
import type {Contact} from './shoulder';

// Seeded tread noise with material-specific attacks and resonances.
// A small mono loop per surface, routed through the existing stage SFX bus.
const profiles:Record<SoundKey,number[]>={
 // bed, impulses/sec, decay, resonance, pitch fall, gain
 soil:[.33,93,.012,515,.18,.22],gravel:[.17,126,.008,1540,.13,.26],
 grass:[.28,38,.052,680,.1,.16],hay:[.24,88,.015,2650,.05,.18],
 mud:[.18,28,.041,370,.62,.26],sand:[.43,149,.006,980,.23,.13],
 leaf:[.19,52,.029,1940,.19,.19]
};
export function rollingSample(key:SoundKey){
 const [bed,density,decay,hz,drop]=profiles[key];
 const out=new Float32Array(sampleRate*2);
 let seed=density;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 let low=0;
 for(let i=0;i<out.length;i++){
  low+=((random()*2-1)-low)*(key==='soil'?.065:key==='grass'?.15:.38);
  out[i]=low*bed;
 }
 for(let j=0;j<density*2;j++){
  const at=Math.floor(random()*out.length),duration=decay*(.5+random()),freq=hz*(.64+random());
  const volume=.11+random()*.26;
  for(let k=0;k<duration*sampleRate;k++){
   const t=k/sampleRate,u=t/duration;
   const tone=Math.sin(6.283*freq*t*(1-drop*u*.5));
   const noise=random()*2-1;
   out[(at+k)%out.length]+=volume*(1-u)**2*Math.min(1,u*20)*
    (key==='grass'||key==='leaf'?noise*(.5+.4*tone):tone*.7+noise*.55);
  }
 }
 return out;
}
export function level(key:SoundKey){
 return setup.mute.includes(key)?0:setup.master*setup[`${key}Vol`]*.0001;
}
export function mixRoad(key:SoundKey,speed:number,contacts:readonly Contact[]){
 let sum=0,pan=0;
 for(const c of contacts)if(c.kind===key){
  sum+=c.weight;pan-=c.side*c.weight;
 }
 return {volume:sum*.25*Math.min(1,speed/6)*(.22+.78*Math.min(1,speed/65))*profiles[key][5]*level(key),
  pan:sum?.71*pan/sum:0};
}
