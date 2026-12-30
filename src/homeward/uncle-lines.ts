import {MathUtils} from 'three';
import {shuttle} from '../player-footprint';
import {shout,type UncleChase} from './uncle-chase';

export const replyAt=18.24,beepEnd=20.66,coachAt=beepEnd+2;
type Role='阿北'|'小球員'|'教練';
const captions:[number,number,Role,string][]=[
 [shout,4.86,'阿北','啊你是按怎開車的啦！'],
 [5.08,7.03,'阿北','拎——嗶————咧！'],
 [7.26,8.81,'阿北','你給我下來！'],
 [9,11.13,'阿北','我哩咧——嗶！嗶嗶嗶——！'],
 [11.26,13.51,'阿北','麥走！你給我下來啦！'],
 [13.94,14.91,'小球員','教練……'],
 [15.31,18.12,'小球員','後面怎麼有一個阿伯一直在吹口哨？'],
 [replyAt,beepEnd,'阿北','我哩咧——嗶————！！！'],
 [coachAt,coachAt+2.42,'教練','……大家坐好，看前面。'],
];
export const subtitle=(at:number)=>captions.find(([start,end])=>start<=at&&at<end);

// Start on the game clock, not wall-clock timers. Cut right into each
// held syllable. There is no uncensored recording under the tones.
type Cue=[at:number,kind:'uncle'|'coach'|'tone',offset:number,length:number,level:number];
const score:Cue[]=[
 [shout,'uncle',.195,2.13,1],
 [5.08,'uncle',2.922,1.96,1],
 [5.58,'tone',0,.96,.195],
 [7.26,'uncle',5.41,1.36,1],
 [9,'uncle',7.36,.849,1],
 [9.8,'tone',0,.295,.185],[10.245,'tone',0,.132,.19],
 [10.459,'tone',0,.128,.19],[10.67,'tone',0,.449,.2],
 [11.26,'uncle',9.19,2.27,1],
 [replyAt,'uncle',12.015,1.16,1],
 [19.27,'tone',0,beepEnd-19.27,.20],
 [20.98,'uncle',13.9,1.6,2.25],
 [coachAt-.18,'coach',0,2.48,.95],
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
 // Private local takes stay out of the production manifest. A missing
 // take still leaves the subtitle and the complete censor rhythm.
 for(const name of ['uncle','coach']){
  void fetch('/.local/homeward-uncle/'+name+'.mp3',{signal})
   .then(response=>{if(!response.ok)throw Error();return response.arrayBuffer();})
   .then(data=>ctx.decodeAudioData(data))
   .then(data=>{if(!signal.aborted)buffers.set(name,data);})
   .catch(()=>{if(!signal.aborted)console.warn('少棒接送配音未就緒',name);});
 }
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
 function tick(c:UncleChase){
  if(!c.mirror||ctx.state!=='running'){stop();return;}
  const now=ctx.currentTime,pos=voicePosition(c.gap,c.dx);
  pan.pan.setTargetAtTime(pos.pan,now,.046);range.gain.setTargetAtTime(pos.gain,now,.06);
  filter.frequency.setTargetAtTime(pos.cutoff,now,.047);
  for(const cue of score){
   const [at,kind,offset,duration,volume]=cue,age=c.age-at;
   if(age>=duration){remove(cue);continue;}
   const buffer=buffers.get(kind);
   if(!buffer||age<-.065||active.has(cue))continue;
   const when=now+Math.max(0,-age),remaining=duration-Math.max(0,age);
   if(remaining<.02)continue;
   const source=ctx.createBufferSource(),level=ctx.createGain();
   source.buffer=buffer;
   level.gain.setValueAtTime(0,when);
   level.gain.linearRampToValueAtTime(volume,when+.006);
   level.gain.setValueAtTime(volume,when+remaining-.008);
   level.gain.linearRampToValueAtTime(0,when+remaining);
   source.connect(level).connect(kind==='coach'?output:filter);
   active.set(cue,{source,level});
   source.start(when,offset+Math.max(0,age),remaining);
  }
 }
 signal.addEventListener('abort',()=>{
  stop();buffers.clear();filter.disconnect();pan.disconnect();range.disconnect();
 },{once:true});
 return {tick,stop,reset,inspect:()=>({playing:active.size,loaded:[...buffers.keys()],gain:range.gain.value,pan:pan.pan.value})};
}
