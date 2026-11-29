export type RoadsideMaterial='steel'|'concrete';

/** Bounded, aperiodic contact foley. No oscillator or repeating metallic note:
 * crushed bodywork leads into rough surface drag. */
export function renderRoadsideImpact(rate:number,material:RoadsideMaterial,hard:boolean,seed:number){
 const steel=material==='steel';
 const duration=steel?(hard?.39:.31):(hard?.32:.24);
 const samples=new Float32Array(Math.ceil(rate*duration));
 const pole=(hz:number)=>1-Math.exp(-2*Math.PI*hz/rate);
 const a70=pole(70),a235=pole(235),a550=pole(550),a1700=pole(1700),aTop=pole(steel?3950:2980);
 let state=seed>>>0,l70=0,l235=0,l550=0,l1700=0,lTop=0,roughness=0,target=.7,next=0;
 const pulse=(t:number,start:number,decay:number)=>{
  const age=t-start;
  return age<0?0:Math.min(1,age/.0025)*Math.exp(-age/decay);
 };
 for(let i=0;i<samples.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  const n=state/2147483648-1,t=i/rate;
  l70+=(n-l70)*a70;l235+=(n-l235)*a235;l550+=(n-l550)*a550;l1700+=(n-l1700)*a1700;lTop+=(n-lTop)*aTop;
  if(i>=next){target=.32+.80*(state>>>10)/4194303;next=i+Math.round(rate*(.0025+.005*(state&255)/255));}
  roughness+=(target-roughness)*.04;
  const crush=(hard?.84:.29)*pulse(t,0,.026)+(hard?.36:.12)*pulse(t,.015,.016)+(hard?.19:.07)*pulse(t,.031,.013);
  const scrape=(1-Math.exp(-t/.009))*Math.exp(-t/(steel?.145:.10))*roughness*(hard?.59:.87);
  const tail=Math.min(1,(duration-t)/.029);
  const metal=(lTop-l550)*.86+(l1700-l235)*.48;
  const slab=(l1700-l235)*.84+(lTop-l550)*.25;
  samples[i]=Math.tanh((l235-l70)*7.2*crush+(l1700-l235)*3.4*crush+(steel?metal:slab)*2.15*scrape)*tail*.93;
 }
 return samples;
}

/** One reusable bank, at most eight small buffers and two quiet one-shot voices. */
export class RoadsideImpactAudio{
 private buffers=new Map<number,AudioBuffer>();
 private voices=new Map<AudioBufferSourceNode,GainNode>();
 private serial=0;
 constructor(private context:AudioContext,private output:AudioNode){}
 play(force:number,material:RoadsideMaterial){
  if(this.context.state!=='running')return;
  force=Math.max(0,Math.min(1,force));
  const hard=force>=.50,serial=this.serial++,variant=serial%2;
  const key=Number(material==='steel')*4+Number(hard)*2+variant;
  let buffer=this.buffers.get(key);
  if(!buffer){
   const samples=renderRoadsideImpact(this.context.sampleRate,material,hard,195+key*419);
   buffer=this.context.createBuffer(1,samples.length,this.context.sampleRate);
   buffer.getChannelData(0).set(samples);this.buffers.set(key,buffer);
  }
  const at=this.context.currentTime;
  if(this.voices.size>=2)this.stopVoice(this.voices.keys().next().value!);
  const voice=this.context.createBufferSource(),gain=this.context.createGain();
  voice.buffer=buffer;voice.playbackRate.value=.89+.17*force+(serial%4)*.024;
  gain.gain.value=.34+.57*force;voice.connect(gain).connect(this.output);
  this.voices.set(voice,gain);voice.onended=()=>this.release(voice);voice.start(at);
 }
 private release(voice:AudioBufferSourceNode){
  const gain=this.voices.get(voice);if(!gain)return;
  this.voices.delete(voice);voice.disconnect();gain.disconnect();
 }
 private stopVoice(voice:AudioBufferSourceNode){voice.stop();this.release(voice);}
 silence(){for(const voice of this.voices.keys())this.stopVoice(voice);}
}
