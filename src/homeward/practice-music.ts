import {loadMusicCue} from '../arcade/music-cue';
import {PauseAudio,ramp} from '../arcade/pause-audio';
import {readStageMusicLevel,saveStageMusicLevel} from '../stage-music-setting';
import type {practiceTrip} from './practice-trip';

type Trip=ReturnType<typeof practiceTrip>;
const formatRate=32000;
const loopStart=5.75,period=Math.round(182*60/115*formatRate)/formatRate;
const loopEnd=loopStart+period;
const crossfade=1.6;
const speechMix={gain:10**(-12/20),attack:.11,hold:.52,release:.78};
const clamp=(t:number)=>Math.min(1,Math.max(0,t));

// The supplied long take repeats the same groove 182 beats later. Blend the
// two aligned passages after MP3 decoding, so padding never enters the loop.
function closeGroove(buffer:AudioBuffer){
 const rate=buffer.sampleRate,a=Math.round(loopStart*rate),b=Math.round(loopEnd*rate);
 if(b>=buffer.length)throw Error('Incomplete Good Jobs loop');
 const n=Math.round(.125*rate);
 for(let ch=0;ch<buffer.numberOfChannels;ch++){
  const data=buffer.getChannelData(ch);
  for(let i=0;i<n;i++){
   const f=i/(n-1);
   data[b-n+i]+=(data[a-n+i]-data[b-n+i])*(f*f*(3-2*f));
  }
 }
}

type Clip={buffer?:AudioBuffer;request?:AbortController;failed?:boolean};
type Part={source:AudioBufferSourceNode;gain:GainNode;start:number;target:number};
function fade(part:Part,value:number){
 if(value===part.target)return;
 part.target=value;
 ramp(part.gain.gain,part.gain.context.currentTime,value,.032);
}
function close(part?:Part){
 if(!part)return;
 fade(part,0);
 part.source.stop(part.source.context.currentTime+.04);
}

// Only the shuttle uses this transport. The stage still owns the context,
// driving effects, saved volume and pause / background lifecycle.
export function practiceMusic(trip:Trip,signal:AbortSignal,context:()=>AudioContext|undefined){
 const mix=new PauseAudio();
 let drive:Clip={},field:Clip={};
 let road:Part|undefined,park:Part|undefined;
 let master:GainNode|undefined,duck:GainNode|undefined;
 let running=false,quiet=false,until=0,position=0;
 let changeAt:number|undefined;
 const setting={mix,level:readStageMusicLevel('outrun.homeward.musicLevel',.5),change(level:number){
  setting.level=level;saveStageMusicLevel(level);
  if(running&&level&&!master)connect(context());
  if(master)ramp(master.gain,master.context.currentTime,level,.035);
 }};
 function connect(ctx?:AudioContext){
  if(master||!ctx||signal.aborted)return;
  master=ctx.createGain();master.gain.value=setting.level;
  duck=ctx.createGain();
  duck.connect(master).connect(mix.attach(ctx,ctx.destination).music);
 }
 function prepare(cue:Clip){
  if(cue.buffer||cue.request||cue.failed||signal.aborted)return;
  cue.request=new AbortController();
  void decode(cue,cue.request.signal);
 }
 async function decode(cue:Clip,request:AbortSignal){
  const roadSong=cue===drive;
  try{
   const {mp3}=await loadMusicCue('homeward-music/'+(roadSong?'baseball-drive':'baseball-field'),roadSong?19142:19346,request);
   const data=await mp3.arrayBuffer();
   if(request.aborted)return;
   // Decode at the game's asset rate even on a 48/96 kHz output device.
   const decoder=new OfflineAudioContext(2,1,formatRate);
   const buffer=await decoder.decodeAudioData(data);
   if(request.aborted)return;
   if(roadSong)closeGroove(buffer);
   cue.buffer=buffer;
  }catch{
   cue.failed=true;
   if(!request.aborted)console.warn('棒球小巴配樂未就緒',roadSong?'Good Jobs':'Cheerleaders');
  }finally{cue.request=undefined;}
 }
 function begin(buffer:AudioBuffer,offset:number,loop:boolean){
  const ctx=duck!.context,source=ctx.createBufferSource(),gain=ctx.createGain();
  gain.gain.value=0;
  source.buffer=buffer;source.loop=loop;
  if(loop){source.loopStart=loopStart;source.loopEnd=loopEnd;}
  source.connect(gain).connect(duck!);
  source.onended=()=>{source.disconnect();gain.disconnect();};
  const now=ctx.currentTime;
  source.start(now,offset);
  return {source,gain,start:now-offset,target:0};
 }
 function dialogue(on:boolean){
  if(!duck)return;
  const now=duck.context.currentTime;
  if(on)until=now+speechMix.hold;
  const next=now<until;
  if(quiet===next)return;
  quiet=next;
  ramp(duck.gain,now,quiet?speechMix.gain:1,quiet?speechMix.attack:speechMix.release);
 }
 function update(speaking:boolean,street:number){
  if(!running||!duck||mix.asleep)return;
  dialogue(speaking);
  const {phase,seconds:t}=trip.read();
  if(trip.finished)return;
  const arriving=phase==='unloading';
  if(setting.level){
   if(!arriving)prepare(drive);
   if(arriving||street>=1400)prepare(field);
  }
  if(phase==='pickup')return;
  if(!road&&drive.buffer&&(!arriving||position>0)){
   road=begin(drive.buffer,position,true);
  }
  if(!arriving){
   // The first child moves at .25 s. Follow the actual walk and door latch.
   if(road)fade(road,phase==='boarding'?clamp((t-.25)/(trip.cues.board-.43)):1);
   return;
  }
  // Leave the last catches to the street. A long walk can outlast the
  // natural decay of the one-shot, especially at the edge of the bay.
  const end=Math.min((field.buffer?.duration??27.6)-.25,trip.cues.end-.55);
  if(!park&&field.buffer&&t<end){
   changeAt??=t;
   park=begin(field.buffer,t,false);
  }
  const progress=changeAt===undefined?0:clamp((t-changeAt)/crossfade);
  const tail=clamp((end-t)/1.45);
  if(park){
   fade(park,Math.sin(progress*Math.PI/2)*tail);
   if(!tail){close(park);park=undefined;}
  }
  if(road){
   fade(road,Math.cos(progress*Math.PI/2)*tail);
   if(progress===1||!tail){close(road);road=undefined;drive={};position=0;}
  }
 }
 // Let free driving continue under the pause menu. Lock the two scripted
 // scenes to the children, including a pause halfway through a crossfade.
 function pauseScene(){
  until=0;dialogue(false);
  if(!trip.dwelling())return;
  if(road){
   position=road.source.context.currentTime-road.start;
   if(position>=loopEnd)position=loopStart+(position-loopStart)%period;
  }
  close(road);close(park);road=park=undefined;
 }
 function stop(){
  running=false;until=position=0;changeAt=undefined;
  close(road);close(park);road=park=undefined;
  drive.request?.abort();field.request?.abort();
  drive={};field={};quiet=false;
  if(duck)ramp(duck.gain,duck.context.currentTime,1,.035);
 }
 signal.addEventListener('abort',()=>{
  stop();duck?.disconnect();master?.disconnect();mix.dispose();
 },{once:true});
 return {mix,setting,stop,update,pauseScene,
  reset(){stop();mix.reset();},
  start(ctx?:AudioContext){
   if(signal.aborted)return;
   running=true;mix.resume();
   if(!setting.level)return;
   connect(ctx);
  },
  inspect(){
   const factor=(master?.gain.value??0)*(duck?.gain.value??1);
   return {...mix.inspect(),started:running,playing:!!road||!!park,volume:master?.gain.value,
    duck:duck?.gain.value,level:factor*(road?.gain.gain.value??0),fieldLevel:factor*(park?.gain.gain.value??0),
    roadReady:!!drive.buffer,fieldReady:!!field.buffer,roadPlaying:!!road,fieldPlaying:!!park,
    time:road?road.source.context.currentTime-road.start:position,fieldTime:park?park.source.context.currentTime-park.start:0};
  },
 };
}
