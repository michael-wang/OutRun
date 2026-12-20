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
export function homewardMusic(touring:boolean,signal:AbortSignal){
 const name=touring?'mandarin':'swallow';
 const player=new Audio();
 player.preload='auto';player.loop=true;player.hidden=true;
 player.dataset.homewardMusic=name;
 document.body.append(player);
 let gain:GainNode|undefined;
 let source:MediaElementAudioSourceNode|undefined;
 let url:string|undefined;
 let driving=false,starting=false;
 let silentTimer:number|undefined;
 const setting={level:readStageMusicLevel('outrun.homeward.musicLevel',.5),change(level:number){
  setting.level=level;saveStageMusicLevel(level);
  if(!level)pause();
 }};
 function play(){
  if(!url||!driving||!gain||!setting.level||signal.aborted||!player.paused||starting)return;
  starting=true;
  void player.play().catch(()=>{}).finally(()=>{starting=false;});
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
 function pause(){
  driving=false;clearTimeout(silentTimer);
  player.pause();
  if(gain){gain.gain.cancelScheduledValues(gain.context.currentTime);gain.gain.value=0;}
 }
 function reset(){pause();if(url)player.currentTime=0;}
 signal.addEventListener('abort',()=>{
  pause();source?.disconnect();gain?.disconnect();
  player.removeAttribute('src');player.load();player.remove();
  if(url)URL.revokeObjectURL(url);
 },{once:true});
 return {setting,play,pause,reset,
  start(ctx:AudioContext|undefined){
   if(!ctx||!setting.level||signal.aborted)return;
   clearTimeout(silentTimer);
   if(!gain){
    try{
     source=ctx.createMediaElementSource(player);
     gain=ctx.createGain();source.connect(gain).connect(ctx.destination);
    }catch{return;}
   }
   const now=ctx.currentTime;
   gain.gain.cancelScheduledValues(now);
   gain.gain.setValueAtTime(0,now);
   gain.gain.linearRampToValueAtTime(setting.level,now+(player.currentTime>.1?.12:.42));
   driving=true;play();
  },
  finish(){
   if(!gain||!driving)return;
   driving=false;
   const now=gain.context.currentTime;
   gain.gain.cancelScheduledValues(now);
   gain.gain.setValueAtTime(gain.gain.value,now);
   gain.gain.linearRampToValueAtTime(0,now+1.4);
   silentTimer=window.setTimeout(pause,1450);
  },
 };
}
