import {PauseAudio,ramp} from '../arcade/pause-audio';
import {readStageMusicLevel,saveStageMusicLevel} from '../stage-music-setting';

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

// Stream the compressed cue through the stage mixer. Decoding a four-minute
// stereo track into an AudioBuffer would retain almost 100 MB for one song.
export function homewardMusic(touring:boolean,signal:AbortSignal,context:()=>AudioContext|undefined){
 const mix=new PauseAudio();
 const name=touring?'mandarin':'swallow';
 const player=new Audio();
 player.preload='auto';player.loop=true;player.hidden=true;
 player.dataset.homewardMusic=name;
 document.body.append(player);
 let gain:GainNode|undefined;
 let source:MediaElementAudioSourceNode|undefined;
 let url:string|undefined;
 let started=false,finishing=false;
 let silentTimer:number|undefined;
 const setting={mix,level:readStageMusicLevel('outrun.homeward.musicLevel',.5),change(level:number){
  setting.level=level;saveStageMusicLevel(level);
  if(!started||finishing)return;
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
  }catch{ /* Keep driving audio even when media routing is unavailable. */ }
 }
 function play(){
  if(!url||!started||finishing||mix.asleep||!gain||!setting.level||signal.aborted||!player.paused)return;
  void player.play().catch(()=>{}); // Retry on the next user gesture.
 }
 async function load(){
  const response=await fetch(import.meta.env.BASE_URL+'runtime/homeward-music/'+name+'.hwm',{signal});
  if(!response.ok||!response.body)throw Error('Missing cue');
  const buffer=await response.arrayBuffer();
  if(signal.aborted)return;
  const data=await new Response(cueStream(buffer)).blob();
  if(signal.aborted)return;
  const text=await data.slice(0,256).text();
  const meta=JSON.parse(text.split('\n')[0]);
  if(meta.id!==(touring?23692:14219))throw Error('Wrong Homeward cue');
  if(signal.aborted)return;
  const bytes=new TextEncoder().encode(text.split('\n')[0]+'\n').length;
  player.title=meta.title+' · '+meta.artist;
  url=URL.createObjectURL(data.slice(bytes,data.size,'audio/mpeg'));
  player.src=url;
  play();
 }
 void load().catch(()=>{if(!signal.aborted)console.warn('回帆線配樂無法載入，繼續使用駕駛音效。');});
 function stop(){
  started=finishing=false;clearTimeout(silentTimer);
  player.pause();
  if(gain)ramp(gain.gain,gain.context.currentTime,0,0);
 }
 function reset(){stop();mix.reset();if(url)player.currentTime=0;}
 signal.addEventListener('abort',()=>{
  stop();source?.disconnect();gain?.disconnect();mix.dispose();
  player.removeAttribute('src');player.load();player.remove();
  if(url)URL.revokeObjectURL(url);
 },{once:true});
 return {setting,play,pause:()=>player.pause(),stop,reset,mix,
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
   if(!gain||!started)return;
   finishing=true;
   ramp(gain.gain,gain.context.currentTime,0,1.4);
   silentTimer=window.setTimeout(stop,1450);
  },
  inspect:()=>({...mix.inspect(),started,finishing,level:gain?.gain.value,time:player.currentTime,playing:!player.paused}),
 };
}
