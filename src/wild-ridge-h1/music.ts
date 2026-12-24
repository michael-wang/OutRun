import {loadMusicCue} from '../arcade/music-cue';
import {ramp,type PauseAudio} from '../arcade/pause-audio';

// The default 50% now matches the former 100% through the same 0.35 master.
const ridgeMusicGain=1.6;

/** Stream the current car's cue through the existing music bus. A decoded
 * stereo buffer for the whole Mandarin drive would retain over 100 MB. */
export function ridgeMusic(touring:boolean,signal:AbortSignal){
 const car=touring?'mandarin':'swallow',id=touring?'18834+22035':'23191';
 const player=new Audio();
 player.preload='auto';player.hidden=true;player.loop=true;
 player.dataset.ridgeMusic=car;
 let play=()=>{};
 function attach(ctx:AudioContext,bus:GainNode,initial:number,mix:PauseAudio){
  let source:MediaElementAudioSourceNode;
  try{source=ctx.createMediaElementSource(player);}catch{return;}
  const gain=ctx.createGain();
  gain.gain.value=0;
  source.connect(gain).connect(bus);
  document.body.append(player);
  let active=false,level=initial,url:string|undefined,pending:Promise<void>|undefined;
  let stopTimer:number|undefined;
  play=()=>{
   if(!active||!url||!level||mix.asleep||signal.aborted||!player.paused)return;
   void player.play().catch(()=>{}); // PauseAudio retries on a trusted gesture.
  };
  function preload(){
   if(!level||url||signal.aborted)return;
   return pending??=loadMusicCue('wild-ridge-music/'+car,id,signal).then(cue=>{
    if(signal.aborted)return;
    player.title=cue.title;url=URL.createObjectURL(cue.mp3);player.src=url;
    play();
   }).catch(()=>{
    if(!signal.aborted)console.warn('野脊線配樂未就緒，保留行車音效。');
   }).finally(()=>{pending=undefined;});
  }
  function reset(){
   clearTimeout(stopTimer);active=false;
   ramp(gain.gain,ctx.currentTime,0,0);
   player.pause();if(url)player.currentTime=0;
  }
  function resume(){
   if(!active)ramp(gain.gain,ctx.currentTime,level*ridgeMusicGain,.35);
   active=true;void preload();play();
  }
  function dispose(){
   reset();source.disconnect();gain.disconnect();
   player.removeAttribute('src');player.load();player.remove();
   if(url)URL.revokeObjectURL(url);
   url=undefined;
  }
  return {preload,reset,resume,dispose,
   start(){reset();resume();},
   // Only a result ends the transport. The pause dock keeps playing through
   // its low-pass filter. Switching tabs freezes the actual media cursor.
   pause(){
    if(!active||player.paused){reset();return;}
    active=false;
    ramp(gain.gain,ctx.currentTime,0,1.5);
    stopTimer=window.setTimeout(reset,1550);
   },
   setLevel(value:number){
    level=value;
    if(!active)return;
    ramp(gain.gain,ctx.currentTime,level*ridgeMusicGain,.035);
    void preload();play();
   },
   scene(){/* These performances follow their own timing. */},
   state:()=>({active,musicLoaded:!!url,musicPlaying:!player.paused,level,offset:player.currentTime}),
  };
 }
 return {attach,play:()=>play(),pause:()=>player.pause()};
}
