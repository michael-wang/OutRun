import {tireStoneSample} from './tire-stone-audio';

export const MATERIALS=['asphalt','concrete','stone','joint'] as const;
type Material=(typeof MATERIALS)[number];
export type TireSamples=Record<Material,Float32Array>;
// A single handoff per stage. A later car or a different sample rate cannot
// consume the previous context's samples.
const prepared=new WeakMap<BaseAudioContext,TireSamples>();
export function supplyTireSamples(context:BaseAudioContext,samples:TireSamples){
 prepared.set(context,samples);
}

const clamp=(v:number)=>Math.min(1,Math.max(0,v));
export function tireRollMix(speed:number,contact:number,gravel:number,concrete:number,joint:number){
 const strength=clamp(contact)*Math.pow(clamp((speed-1.5)/64),.62);
 const stone=clamp(gravel),slab=Math.min(1-stone,clamp(concrete));
 return {
  asphalt:strength*(1-stone-slab)*.245,
  concrete:strength*slab*.282,
  stone:strength*stone*1.21,
  joint:strength*slab*clamp(joint)*.18,
 };
}

/** Fixed RMS per texture allocates a bounded share of the Riviera cockpit bus. */
export function tireRollSample(material:Material,rate:number){
 const out=material==='stone'?tireStoneSample(rate):new Float32Array(Math.round(rate*2.4));
 const n=out.length,duration=n/rate;
 let seed=material==='asphalt'?5741:3619,slow=0,fast=0,body=0;
 const alpha=(hz:number)=>1-Math.exp(-2*Math.PI*hz/rate);
 const slowStep=alpha(material==='joint'?85:112),fastStep=alpha(material==='concrete'?860:material==='joint'?280:490),bodyStep=alpha(220);
 // Run a warm-in pass, then keep the loop join crossfaded.
 if(material!=='stone')for(let i=-1024;i<n;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const random=seed/2147483648-1;
  slow+=(random-slow)*slowStep;fast+=(random-fast)*fastStep;body+=(random-body)*bodyStep;
  if(i<0)continue;
  const t=i/rate,rough=1+.12*Math.sin(t*2*Math.PI*5/duration)+.07*Math.cos(t*2*Math.PI*13/duration);
  out[i]=material==='joint'?(fast-slow):((fast-slow)*.8+body*.37)*rough;
 }
 const fade=Math.round(rate*.007);
 for(let i=0;i<fade;i++){
  const p=i/fade;
  out[i]*=(.5-.5*Math.cos(Math.PI*p));out[n-1-i]*=(.5-.5*Math.cos(Math.PI*p));
 }
 let energy=0;for(const v of out)energy+=v*v;
 const scale=(material==='joint'?.105:.19)/Math.sqrt(Math.max(1e-10,energy/n));
 for(let i=0;i<n;i++)out[i]*=scale;
 return out;
}

export function tireRollVoice(context:BaseAudioContext,destination:AudioNode){
 const samples=prepared.get(context);
 prepared.delete(context);
 const sources=MATERIALS.map(material=>{
  const data=samples?.[material]??tireRollSample(material,context.sampleRate);
  const buffer=context.createBuffer(1,data.length,context.sampleRate);
  buffer.getChannelData(0).set(data);
  const source=context.createBufferSource(),volume=context.createGain();
  source.buffer=buffer;source.loop=true;volume.gain.value=0;
  source.connect(volume);volume.connect(destination);source.start();
  return {material,source,volume};
 });
 let targets=tireRollMix(0,0,0,0,0);
 return {
  update(speed:number,contact:number,gravel=0,concrete=0,joint=0){
   targets=tireRollMix(speed,contact,gravel,concrete,joint);
   const t=context.currentTime,pace=.73+.37*clamp(speed/75);
   for(const {material,source,volume} of sources){
    volume.gain.setTargetAtTime(targets[material],t,material==='joint'?.013:material==='stone'?.030:.052);
    if(targets[material]>.0001)source.playbackRate.setTargetAtTime(pace,t,.09);
   }
  },
  silence(){
   targets=tireRollMix(0,0,0,0,0);
   for(const {volume} of sources)volume.gain.setTargetAtTime(0,context.currentTime,.025);
  },
  state:()=>({...targets}),
  dispose(){for(const {source,volume} of sources){source.stop();source.disconnect();volume.disconnect();}}
 };
}
