import {TRAFFIC_TYPES} from './traffic';
const clamp=(n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
/** Calibrate passing sound against *relative* road speed, not absolute player speed.
 * Loud crossings should remain an accent under the continuously audible engine. */
export const PASS_AUDIO={minRelativeSpeed:12,fullRelativeSpeed:115,peakCap:.34,totalVoiceCap:.36,heavyMultiplier:1.17} as const;
export function passGainFromRelativeSpeed(relativeSpeed:number,type:number,rival=false){
 const min=rival?6:PASS_AUDIO.minRelativeSpeed;
 const speed=clamp((Math.abs(relativeSpeed)-min)/(PASS_AUDIO.fullRelativeSpeed-min));
 const heavy=rival ? .92 : type===1?PASS_AUDIO.heavyMultiplier:type===2?1.11:type===3?1.07:1;
 return Math.min(PASS_AUDIO.peakCap,(.09+.22*speed**1.3)*heavy);
}
export type PassId=number|string;
export interface PassVoice {id:PassId;type:number;pan:number;gain:number;cutoff:number;rate:number;rival?:boolean}
export interface PassActor {id:PassId;type:number;distance:number;lateral:number;visible:boolean;rival?:boolean;width?:number}
interface Pass {id:PassId;type:number;rival?:boolean;direction:number;side:number;started:number;lead:number;trail:number;peak:number}
/** Audio presentation only. Measured relative travel includes the game's arcade pace. */
export class PassBy {
 readonly voices:(PassVoice|undefined)[]=[undefined,undefined];
 private active:(Pass|undefined)[]=[undefined,undefined];private previous=new Map<PassId,number>();private played=new Set<PassId>();
 private time?:number;private nextStart=0;private blockedUntil=0;starts=0;crossings=0;private crossed=new Set<PassId>();
 reset(){this.suspend();this.played.clear();this.crossed.clear();this.starts=this.crossings=this.nextStart=this.blockedUntil=0;}
 suspend(){this.active.fill(undefined);this.voices.fill(undefined);this.previous.clear();this.time=undefined;}
 update(time:number,distance:number,lateral:number,extent:number,actors:readonly PassActor[],collisionId?:PassId){
  if(this.time!==undefined&&time<this.time)this.reset();const dt=this.time===undefined?0:time-this.time;this.time=time;
  if(collisionId!==undefined){this.played.add(collisionId);this.blockedUntil=time+.8;this.active.fill(undefined);this.voices.fill(undefined);}
  const ids=new Set(actors.map(a=>a.id));for(const id of this.previous.keys())if(!ids.has(id))this.previous.delete(id);for(const id of this.played)if(!ids.has(id)){this.played.delete(id);this.crossed.delete(id);}
  let candidate:{actor:PassActor;rate:number;z:number;side:number}|undefined;
  for(const a of actors){
   const z=a.distance-distance,old=this.previous.get(a.id),rate=old!==undefined&&dt>0?(z-old)/dt:0,side=a.lateral-lateral;
   this.previous.set(a.id,z);const width=a.width??(a.rival?2.25:TRAFFIC_TYPES[a.type]?.width??1.8);
   const safe=a.visible&&Math.abs(side)>extent+width/2+.25&&Math.abs(side)<8;
   const slot=this.active.findIndex(p=>p?.id===a.id),speed=Math.abs(rate);
   if(slot>=0){
    const p=this.active[slot]!,phase=z*p.direction;
    if(!safe||time-p.started>1.4||phase < -p.trail||phase>p.lead*1.3||(!this.crossed.has(a.id)&&rate*p.direction>=0)) {this.active[slot]=undefined;this.voices[slot]=undefined;continue;}
    if(phase<=0&&!this.crossed.has(a.id)){this.crossed.add(a.id);this.crossings++;}
    const near=clamp(1-Math.abs(phase)/(phase>=0?p.lead:p.trail)),front=clamp(.5+phase/(p.lead+p.trail)),heavy=p.type!==0&&!p.rival;
    this.voices[slot]={id:a.id,type:a.type,rival:p.rival,pan:Math.sign(side)*(.70+.27*near),gain:p.peak*near*near,cutoff:heavy?700+front*2700:1300+front*(p.rival?6800:5200),rate:.72+.55*front};
   }else if(safe&&!this.played.has(a.id)&&speed>=(a.rival?6:PASS_AUDIO.minRelativeSpeed)&&z*rate<0&&Math.abs(z)<=Math.min(24,Math.max(3,speed*(.28-.1*clamp(speed/85))))){
    if(time<this.blockedUntil){this.played.add(a.id);continue;}
    if(!candidate||Math.abs(z)<Math.abs(candidate.z))candidate={actor:a,rate,z,side};
   }
  }
  for(let i=0;i<2;i++)if(this.active[i]&&!ids.has(this.active[i]!.id)){this.active[i]=undefined;this.voices[i]=undefined;}
  if(candidate&&time>=this.nextStart){const slot=this.active.findIndex(p=>!p);this.played.add(candidate.actor.id);if(slot>=0){
   const speed=Math.abs(candidate.rate),strength=clamp(speed/85),type=candidate.actor.type;
   this.active[slot]={id:candidate.actor.id,type,direction:-Math.sign(candidate.rate),side:Math.sign(candidate.side),started:time,lead:Math.min(24,Math.max(3,speed*(.28-.1*strength))),trail:Math.min(28,Math.max(4,speed*(.35-.1*strength))),peak:passGainFromRelativeSpeed(speed,type,candidate.actor.rival),rival:candidate.actor.rival};
   this.starts++;this.nextStart=time+.30;
  }}
  return this.voices;
 }
 inspect(){return {starts:this.starts,crossings:this.crossings,active:this.voices.filter(Boolean).map(v=>({...v!})),tracked:this.previous.size,consumed:this.played.size};}
}

/** Equal two-voice stereo noise and relative-speed mix for every stage. */
export class PassByMixer {
 private readonly slots:{source:AudioBufferSourceNode;high:BiquadFilterNode;low:BiquadFilterNode;gain:GainNode;pan:StereoPannerNode}[]=[];
 constructor(private readonly c:AudioContext,bus:AudioNode,noise:AudioBuffer){
  for(let i=0;i<2;i++){
   const source=c.createBufferSource(),high=c.createBiquadFilter(),low=c.createBiquadFilter(),gain=c.createGain(),pan=c.createStereoPanner();
   source.buffer=noise;source.loop=true;high.type='highpass';high.frequency.value=220;low.type='lowpass';low.frequency.value=3200;gain.gain.value=0;
   source.connect(high).connect(low).connect(gain).connect(pan).connect(bus);source.start(0,i*.37);
   this.slots.push({source,high,low,gain,pan});
  }
 }
 render(voices:readonly (PassVoice|undefined)[]){
  const sum=voices.reduce((n,v)=>n+(v?.gain??0),0);
  const mix=Math.min(1,PASS_AUDIO.totalVoiceCap/Math.max(.0001,sum)),now=this.c.currentTime;
  this.slots.forEach((node,i)=>{
   const v=voices[i];
   node.gain.gain.setTargetAtTime(v?Math.min(PASS_AUDIO.peakCap,v.gain*mix):0,now,v&&v.gain>0?.018:.025);
   if(v){node.pan.pan.setTargetAtTime(v.pan,now,.02);node.high.frequency.setTargetAtTime(v.type===0?220:75,now,.03);node.low.frequency.setTargetAtTime(v.cutoff,now,.02);node.source.playbackRate.setTargetAtTime(v.rate,now,.02);}
  });
 }
 silence(){const now=this.c.currentTime;for(const {gain} of this.slots){gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.015);}}
 dispose(){for(const {source,high,low,gain,pan} of this.slots){source.stop();source.disconnect();high.disconnect();low.disconnect();gain.disconnect();pan.disconnect();}}
}
