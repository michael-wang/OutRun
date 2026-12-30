import {MathUtils} from 'three';
import {shuttle} from '../player-footprint';
import {shout,type UncleChase} from './uncle-chase';
import {chaseLines,teamLines,type TeamLine} from './team-cheers';
import {loadTeam} from './team-takes';

type Caption=[number,number,string,string];
function teamCaption(key:TeamLine):Caption{
 const {at,span,who,words}=teamLines[key];
 return [at,at+span,who,words];
}
const captions:Caption[]=[
 [shout,4.86,'阿北','啊你是按怎開車的啦！'],
 [5.08,7.03,'阿北','拎——嗶————咧！'],
 [7.26,8.81,'阿北','你給我下來！'],
 [9,11.13,'阿北','我哩咧——嗶！嗶嗶嗶——！'],
 [11.26,13.51,'阿北','麥走！你給我下來啦！'],
 ...chaseLines.map(teamCaption),
];
const gate=[teamCaption('salute')];
export const subtitle=(at:number,park=false)=>(park?gate:captions).find(([start,end])=>start<=at&&at<end);

// Start on the game clock, not wall-clock timers. Cut right into each
// held syllable. There is no uncensored recording under the tones.
type Cue=[at:number,kind:'uncle'|'tone'|TeamLine,offset:number,length:number,level:number];
function teamCue(key:TeamLine):Cue{
 const {at,span}=teamLines[key];
 return [at,key,0,span,1];
}
const atGate=[teamCue('salute')];
const score:Cue[]=[
 [shout,'uncle',.195,2.13,1],
 [5.08,'uncle',2.922,1.96,1],
 [5.58,'tone',0,.96,.195],
 [7.26,'uncle',5.41,1.36,1],
 [9,'uncle',7.36,.849,1],
 [9.8,'tone',0,.295,.185],[10.245,'tone',0,.132,.19],
 [10.459,'tone',0,.128,.19],[10.67,'tone',0,.449,.2],
 [11.26,'uncle',9.19,2.27,1],
 ...chaseLines.map(teamCue),
 // His last protest gives way to a breathless cough as the van answers.
 [20.98,'uncle',13.9,1.6,1.34],
];

export function voicePosition(gap:number,dx:number){
 const distance=Math.hypot(gap+shuttle.driverZ,dx+shuttle.driverX);
 return {pan:MathUtils.clamp((dx+shuttle.driverX)/Math.max(2.2,distance*.3),-.8,.8),
  gain:.97/Math.sqrt(1+(distance/32)**1.55),
  cutoff:1800+13600/(1+distance/19)};
}

export function streetVoices(ctx:AudioContext,output:AudioNode,signal:AbortSignal){
 const buffers=new Map<string,AudioBuffer>();
 const active=new Map<Cue,{source:AudioBufferSourceNode;level:GainNode}>();
 const pan=ctx.createStereoPanner(),filter=ctx.createBiquadFilter(),range=ctx.createGain();
 filter.type='lowpass';filter.Q.value=-3;
 filter.connect(pan).connect(range).connect(output);
 const tone=ctx.createBuffer(1,Math.ceil(1.55*ctx.sampleRate),ctx.sampleRate);
 const samples=tone.getChannelData(0);
 for(let i=0;i<samples.length;i++)samples[i]=Math.sin(2*Math.PI*998*i/ctx.sampleRate);
 buffers.set('tone',tone);
 // A missing clip still leaves the subtitle and the complete censor rhythm.
 void fetch(new URL('../assets/baseball/uncle.mp3',import.meta.url),{signal})
   .then(response=>{if(!response.ok)throw Error();return response.arrayBuffer();})
   .then(data=>ctx.decodeAudioData(data))
   .then(data=>{if(!signal.aborted)buffers.set('uncle',data);})
   .catch(()=>{if(!signal.aborted)console.warn('少棒接送配音未就緒','阿北');});
 let mixes:TeamLine[]=[];
 void loadTeam(ctx,signal).then(({clips,edited})=>{
  if(signal.aborted)return;
  mixes=[...edited];
  for(const [key,data] of clips)buffers.set(key,data);
 }).catch(()=>console.warn('無法讀取少棒配音'));
 function remove(cue:Cue){
  const node=active.get(cue);if(!node)return;
  node.source.onended=null;node.source.stop();node.source.disconnect();node.level.disconnect();active.delete(cue);
 }
 function stop(){for(const key of active.keys())remove(key);}
 function reset(){
  stop();
  for(const p of [pan.pan,range.gain,filter.frequency])p.cancelScheduledValues(ctx.currentTime);
  pan.pan.value=0;range.gain.value=1;filter.frequency.value=15400;
 }
 function tick(c:UncleChase,atPark?:number){
  if(ctx.state!=='running'){stop();return false;}
  let speaking=false;
  const now=ctx.currentTime;
  if(atPark===undefined){
   const pos=voicePosition(c.gap,c.dx);
   pan.pan.setTargetAtTime(pos.pan,now,.046);range.gain.setTargetAtTime(pos.gain,now,.06);
   filter.frequency.setTargetAtTime(pos.cutoff,now,.047);
  }
  for(const cue of atPark===undefined?score:atGate){
   const [at,kind,offset,duration,volume]=cue,age=(atPark??c.age)-at;
   if(age>=duration){remove(cue);continue;}
   const buffer=buffers.get(kind);
   if(!buffer)continue;
   // Let one duck envelope lead all loaded dialogue and censor tones.
   if(age>=-.135)speaking=true;
   if(age<-.065||active.has(cue))continue;
   const when=now+Math.max(0,-age),remaining=duration-Math.max(0,age);
   if(remaining<.02)continue;
   const source=ctx.createBufferSource(),level=ctx.createGain();
   source.buffer=buffer;
   level.gain.setValueAtTime(0,when);
   level.gain.linearRampToValueAtTime(volume,when+.006);
   level.gain.setValueAtTime(volume,when+remaining-.008);
   level.gain.linearRampToValueAtTime(0,when+remaining);
   source.connect(level).connect(kind==='uncle'||kind==='tone'?filter:output);
   active.set(cue,{source,level});
   source.start(when,offset+Math.max(0,age),remaining);
  }
  return speaking;
 }
 signal.addEventListener('abort',()=>{
  stop();buffers.clear();filter.disconnect();pan.disconnect();range.disconnect();
 },{once:true});
 return {tick,stop,reset,
  inspect:()=>({playing:active.size,loaded:[...buffers.keys()],mixes,gain:range.gain.value,pan:pan.pan.value})};
}
