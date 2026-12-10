const TAU=2*Math.PI;
export const RIDER_YELL_SECONDS=.29;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

/** Original short "ah!" phoneme: pitched glottal flutter through an open
 * vowel, a little breath at the attack/release. No sample or voice license. */
export function buildRiderYell(sampleRate:number){
 const output=new Float32Array(Math.ceil(sampleRate*RIDER_YELL_SECONDS));
 let phase=0,seed=58491,lastNoise=0,peak=0;
 for(let i=0;i<output.length;i++){
  const t=i/sampleRate,u=t/RIDER_YELL_SECONDS;
  const onset=clamp(t/.014),tail=clamp((RIDER_YELL_SECONDS-t)/.086);
  const shape=onset*tail*Math.exp(-2.1*u)*(1+.13*Math.sin(TAU*21*t));
  const hz=192+126*Math.exp(-((u-.22)**2)/.09)-40*u+7.3*Math.sin(TAU*26*t)+2.5*Math.sin(TAU*61*t);
  phase=(phase+TAU*hz/sampleRate)%TAU;
  const f1=635+198*Math.sin(Math.PI*u)**.72,f2=1170+225*Math.sin(Math.PI*u*.93),f3=2520-100*u;
  let glottal=0;
  for(let h=1;h<=19&&h*hz<sampleRate*.48;h++){
   const f=h*hz,band=(center:number,width:number)=>Math.exp(-(((f-center)/width)**2));
   const response=.085+.86*band(f1,240)+.68*band(f2,342)+.23*band(f3,510);
   glottal+=(response/h**.66)*Math.sin(h*phase+.19*h-.04*h*h);
  }
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1,breath=noise-lastNoise*.66;
  lastNoise=noise;
  const voiced=clamp((t-.004)/.029)*clamp((RIDER_YELL_SECONDS-t-.014)/.062);
  const s=(glottal*voiced+breath*(.27-.16*voiced))*shape;
  output[i]=s;peak=Math.max(peak,Math.abs(s));
 }
 for(let i=0;i<output.length;i++)output[i]*=.82/Math.max(peak,.001);
 return output;
}

export class BicycleImpactVoice{
 private buffer?:AudioBuffer;
 private readonly seen=new Set<number>();
 private readonly active=new Map<AudioBufferSourceNode,{gain:GainNode;pan:StereoPannerNode}>();
 constructor(private readonly context:BaseAudioContext,private readonly bus:AudioNode){}
 warm(){
  if(this.buffer)return;
  const sampleRate=Math.min(24000,this.context.sampleRate);
  const generated=buildRiderYell(sampleRate);
  this.buffer=this.context.createBuffer(1,generated.length,sampleRate);
  this.buffer.getChannelData(0).set(generated);
 }
 play(actor:number,strength:number,side:number){
  if(this.seen.has(actor))return false;
  this.seen.add(actor);
  const ctx=this.context;
  if(ctx.state!=='running'&&ctx.state!=='suspended')return false;
  this.warm();
  const voice=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
  voice.buffer=this.buffer??null;
  voice.playbackRate.value=.9+(((Math.imul(actor+13,95437)>>>9)%11)/54);
  gain.gain.value=.43+.27*clamp(strength);
  pan.pan.value=clamp((side+1)*.5)*1.1-.55;
  voice.connect(gain);gain.connect(pan);pan.connect(this.bus);
  this.active.set(voice,{gain,pan});
  voice.onended=()=>this.release(voice);
  voice.start(ctx.currentTime);
  return true;
 }
 private release(voice:AudioBufferSourceNode){
  const entry=this.active.get(voice);
  if(!entry)return;
  this.active.delete(voice);voice.disconnect();entry.gain.disconnect();entry.pan.disconnect();
 }
 silence(){for(const voice of this.active.keys()){voice.stop();this.release(voice);}}
 reset(){this.silence();this.seen.clear();}
 inspect(){return {played:this.seen.size,active:this.active.size};}
}
