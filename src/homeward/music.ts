import {PauseAudio,ramp} from '../arcade/pause-audio';
import {readStageMusicLevel,saveStageMusicLevel} from '../stage-music-setting';
import rockUrl from '../assets/music/kibun-issin-1.mp3?url';

// HWM1 stores the gzip cue in four byte lanes, with a little-endian length.
// Reuse the packed byte array as a view and release both buffers after load.
function cueStream(buffer:ArrayBuffer){
 const header=new DataView(buffer,0,8);
 const size=header.getUint32(4,true);
 if(header.getUint32(0)!==0x48574d31||size!==buffer.byteLength-8)throw Error('Invalid Homeward cue');
 const packed=new Uint8Array(buffer,8),cue=new Uint8Array(size);
 let offset=0;
 for(let lane=0;lane<4;lane++){
  for(let i=lane;i<size;i+=4)cue[i]=packed[offset++];
 }
 return new Blob([cue]).stream().pipeThrough(new DecompressionStream('gzip'));
}

async function loadCue(name:string,id:number,signal:AbortSignal){
 const response=await fetch(import.meta.env.BASE_URL+'runtime/homeward-music/'+name+'.hwm',{signal});
 if(!response.ok)throw Error('Missing Homeward cue');
 const buffer=await response.arrayBuffer();
 signal.throwIfAborted();
 const data=await new Response(cueStream(buffer)).blob();
 const line=(await data.slice(0,256).text()).split('\n')[0];
 const meta=JSON.parse(line);
 if(meta.id!==id)throw Error('Wrong Homeward cue');
 signal.throwIfAborted();
 const bytes=new TextEncoder().encode(line+'\n').length;
 return {title:meta.title+' · '+meta.artist,mp3:data.slice(bytes,data.size,'audio/mpeg')};
}

async function finishTrack(touring:boolean,signal:AbortSignal){
 if(touring)return (await loadCue('mandarin-finish',22159,signal)).mp3.arrayBuffer();
 const response=await fetch(rockUrl,{signal});
 if(!response.ok)throw Error('Missing Swallow finish music');
 return response.arrayBuffer();
}

// Stream the compressed cue through the stage mixer. Decoding a four-minute
// stereo track into an AudioBuffer would retain almost 100 MB for one song.
export function homewardMusic(touring:boolean,signal:AbortSignal,context:()=>AudioContext|undefined){
 const mix=new PauseAudio();
 const name=touring?'mandarin':'swallow';
 // Match the selected A mix (-7.3 dB at 50%). Noru is balanced when packed.
 const finishLevel=touring?1:10**(-7.3/20)/.5;
 const player=new Audio();
 player.preload='auto';player.loop=true;player.hidden=true;
 player.dataset.homewardMusic=name;
 document.body.append(player);
 let gain:GainNode|undefined;
 let harborGain:GainNode|undefined;
 let harbor:AudioBufferSourceNode|undefined;
 let arrival:{buffer?:AudioBuffer}|undefined;
 let source:MediaElementAudioSourceNode|undefined;
 let url:string|undefined;
 let started=false,finishing=false;
 let silentTimer:number|undefined;
 const setting={mix,level:readStageMusicLevel('outrun.homeward.musicLevel',.5),change(level:number){
  setting.level=level;saveStageMusicLevel(level);
  if(finishing){
   if(harborGain)ramp(harborGain.gain,harborGain.context.currentTime,level*finishLevel,.035);
   return;
  }
  if(!started)return;
  if(!gain&&level)connect(context());
  if(gain)ramp(gain.gain,gain.context.currentTime,level,.035);
  play();
 }};
 function connect(ctx?:AudioContext){
  if(!ctx||gain||signal.aborted)return;
  try{
   const output=mix.attach(ctx,ctx.destination).music;
   source??=ctx.createMediaElementSource(player);
   const node=ctx.createGain();node.gain.value=0;
   source.connect(node);node.connect(output);gain=node;
   harborGain=ctx.createGain();harborGain.connect(output);
  }catch{ /* Keep driving audio even when media routing is unavailable. */ }
 }
 function play(){
  if(!url||!started||finishing||mix.asleep||!gain||!setting.level||signal.aborted||!player.paused)return;
  void player.play().catch(()=>{}); // Retry on the next user gesture.
 }
 async function load(){
  const {title,mp3}=await loadCue(name,touring?23692:14219,signal);
  if(signal.aborted)return;
  player.title=title;
  url=URL.createObjectURL(mp3);
  player.src=url;
  play();
 }
 void load().catch(()=>{if(!signal.aborted)console.warn('回帆線配樂無法載入，繼續使用駕駛音效。');});
 // Only decode the short ending on the approach. A late load can never
 // start playback on its own, including after a retry or a timeout.
 function prepareFinish(){
  if(arrival||!harborGain||!setting.level||signal.aborted)return;
  const cue:{buffer?:AudioBuffer}={};
  arrival=cue;
  const ctx=harborGain.context;
  void finishTrack(touring,signal).then(async bytes=>{
   if(arrival===cue&&!signal.aborted)cue.buffer=await ctx.decodeAudioData(bytes);
  }).catch(()=>{if(!signal.aborted)console.warn('白燈港配樂未就緒，改以行車配樂收尾。');});
 }
 function stop(){
  started=finishing=false;clearTimeout(silentTimer);
  arrival=undefined;
  if(harbor&&harborGain){
   const now=harbor.context.currentTime;
   ramp(harborGain.gain,now,0,.045);
   harbor.stop(now+.045);harbor=undefined;
  }
  player.pause();
  if(gain)ramp(gain.gain,gain.context.currentTime,0,0);
 }
 function reset(){stop();mix.reset();if(url)player.currentTime=0;}
 signal.addEventListener('abort',()=>{
  stop();source?.disconnect();gain?.disconnect();harborGain?.disconnect();mix.dispose();
  player.removeAttribute('src');player.load();player.remove();
  if(url)URL.revokeObjectURL(url);
 },{once:true});
 return {setting,play,pause:()=>player.pause(),stop,reset,mix,prepareFinish,
  start(ctx:AudioContext|undefined){
   if(signal.aborted||finishing)return;
   const fresh=!started;
   started=true;
   mix.resume();
   if(!setting.level)return;
   const needsLevel=fresh||!gain;
   connect(ctx);
   if(gain&&needsLevel)ramp(gain.gain,gain.context.currentTime,setting.level,fresh?.42:.035);
   play();
  },
  finish(){
   if(!gain||!started||finishing)return;
   finishing=true;
   const now=gain.context.currentTime;
   if(arrival?.buffer&&harborGain&&setting.level&&!mix.asleep){
    const theme=gain.context.createBufferSource();
    theme.buffer=arrival.buffer;
    theme.connect(harborGain);
    theme.onended=()=>{theme.disconnect();if(harbor===theme)harbor=undefined;};
    ramp(harborGain.gain,now,setting.level*finishLevel,0);
    theme.start(now+(touring?.35:.055));harbor=theme;
   }
   arrival=undefined;
   // Let the opening overlap the road track. If the cue isn't ready, carry
   // the road track through the fireworks instead of leaving a silent gap.
   const fade=harbor?1.3:5.8;
   ramp(gain.gain,now,0,fade);
   silentTimer=window.setTimeout(()=>player.pause(),fade*1000+50);
  },
  inspect:()=>({...mix.inspect(),started,finishing,level:gain?.gain.value,time:player.currentTime,playing:!player.paused,
   harborReady:!!arrival?.buffer,harborPlaying:!!harbor,harborLevel:harborGain?.gain.value}),
 };
}
