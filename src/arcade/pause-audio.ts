import {resumeStageAudio} from '../stage-audio';

export const musicLab=typeof import.meta.env!=='undefined'&&(import.meta.env.DEV||import.meta.env.VITE_PAUSE_MUSIC_LAB==='1');

// Label, recommended value, minimum, maximum, step, display unit.
export const musicControls={
 volume:['暫停音量',60,0,100,1,'%'],
 cutoff:['低通頻率',900,200,20000,1,'Hz'],
 q:['濾波器 Q',.7,.1,2,.1,''],
 preview:['試聽維持',1.5,.5,5,.1,'秒'],
 enter:['暫停過渡',.35,0,2,.05,'秒'],
 leave:['恢復過渡',.5,0,2,.05,'秒'],
 fadeOut:['音效淡出',.15,0,1,.05,'秒'],
 fadeIn:['音效淡入',.25,0,1,.05,'秒'],
} as const;
export type MusicKey=keyof typeof musicControls;
export const musicKeys=Object.keys(musicControls) as MusicKey[];
type Settings=Record<MusicKey,number>&{lowpass:boolean};
const storageKey='outrun.pauseMusic.v1';

export function musicSettings(saved?:Partial<Settings>|null){
 const values={lowpass:saved?.lowpass!==false} as Settings;
 for(const key of musicKeys){
  const [,initial,min,max]=musicControls[key],n=saved?.[key];
  values[key]=typeof n==='number'&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):initial;
 }
 return values;
}
function read(){
 if(musicLab)try{return musicSettings(JSON.parse(localStorage.getItem(storageKey)??'null'));}catch{}
 return musicSettings();
}

// AudioParam.value is the current intrinsic value, including the running automation.
// Anchor the replacement ramp even on WebKit without cancelAndHoldAtTime.
export function ramp(param:AudioParam,now:number,to:number,duration:number,log=false){
 const current=param.value;
 if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);
 else param.cancelScheduledValues(now);
 param.setValueAtTime(current,now);
 if(!duration)param.setValueAtTime(to,now);
 else if(log&&current>0)param.exponentialRampToValueAtTime(to,now+duration);
 else param.linearRampToValueAtTime(to,now+duration);
}

/** One per race session. The source owns its transport, level, loop and finale.
 * Both routes use the stage context, downstream of the existing player levels. */
export class PauseAudio {
 settings=read();
 private graph?:{ctx:AudioContext;music:GainNode;drive:GainNode;filter?:BiquadFilterNode};
 private paused=false;
 private away=false;
 private audition=false;
 private previewTimer?:number;
 private silenceTimer?:number;
 private stopRoad?:()=>void;
 onInterrupted?:()=>void;
 private interrupted?:()=>void;
 private media?:{pause():void;play():void};
 get inMenu(){return this.paused;}
 get asleep(){return this.away||this.graph?.ctx.state!=='running';}
 get listening(){return this.audition&&!this.asleep;}

 attach(ctx:AudioContext,destination:AudioNode){
  if(this.graph)return this.graph;
  const music=ctx.createGain(),drive=ctx.createGain();
  drive.connect(destination);
  let filter:BiquadFilterNode|undefined;
  try{
   filter=ctx.createBiquadFilter();filter.type='lowpass';
   filter.frequency.value=ctx.sampleRate/2;filter.Q.value=this.settings.q;
   filter.connect(destination);music.connect(filter);
  }catch{
   filter?.disconnect();filter=undefined;music.connect(destination);
  }
  this.graph={ctx,music,drive,filter};
  ctx.addEventListener('statechange',this.stateChanged);
  if(this.paused){drive.gain.value=0;this.apply(0);}
  if(this.away)this.sleep();
  return this.graph;
 }
 private apply(seconds:number){
  if(!this.graph)return;
  const {ctx,music,filter}=this.graph,now=ctx.currentTime,s=this.settings;
  const dim=this.paused&&!this.audition;
  ramp(music.gain,now,dim?s.volume/100:1,seconds);
  // At Nyquist a Web Audio lowpass passes the input unchanged.
  if(filter){
   const top=ctx.sampleRate/2;
   ramp(filter.frequency,now,dim&&s.lowpass?Math.min(top,s.cutoff):top,seconds,true);
   ramp(filter.Q,now,s.q,Math.min(.045,seconds));
  }
 }
 tune(next:Settings){
  this.settings=musicSettings(next);
  if(musicLab)try{localStorage.setItem(storageKey,JSON.stringify(this.settings));}catch{}
  if(this.paused)this.apply(.065);
 }
 private cancelPreview(){
  clearTimeout(this.previewTimer);this.previewTimer=undefined;this.audition=false;
 }
 compare(normal:boolean){
  this.cancelPreview();
  if(!this.paused||this.asleep)return;
  this.audition=normal;
  this.apply(normal?this.settings.leave:this.settings.enter);
 }
 preview(held=false){
  if(!this.paused||this.asleep)return;
  clearTimeout(this.previewTimer);
  if(!this.audition){this.audition=true;this.apply(.085);}
  if(!held)this.previewTimer=window.setTimeout(()=>this.compare(false),this.settings.preview*1000);
 }
 private clearRoad=()=>{
  clearTimeout(this.silenceTimer);this.silenceTimer=undefined;
  this.stopRoad?.();this.stopRoad=undefined;
 };
 menu(silence:()=>void){
  if(this.paused)return;
  this.paused=true;
  this.apply(this.asleep?0:this.settings.enter);
  const seconds=this.asleep?0:this.settings.fadeOut;
  if(this.graph)ramp(this.graph.drive.gain,this.graph.ctx.currentTime,0,seconds);
  this.stopRoad=silence;
  if(seconds)this.silenceTimer=window.setTimeout(this.clearRoad,seconds*1000+16);
  else this.clearRoad();
 }
 resume(){
  if(!this.paused)return;
  this.paused=false;clearTimeout(this.silenceTimer);this.stopRoad=undefined;
  const preview=this.audition;
  this.cancelPreview();
  if(!preview)this.apply(this.settings.leave);
  if(this.graph)ramp(this.graph.drive.gain,this.graph.ctx.currentTime,1,this.settings.fadeIn);
 }
 reset(){
  this.clearRoad();this.cancelPreview();this.paused=false;
  this.apply(0);
  if(this.graph)ramp(this.graph.drive.gain,this.graph.ctx.currentTime,1,0);
 }
 private suspendMenu(){
  this.cancelPreview();
  if(this.paused&&this.graph){
   this.apply(0);ramp(this.graph.drive.gain,this.graph.ctx.currentTime,0,0);
   this.clearRoad();
  }
  this.media?.pause();this.onInterrupted?.();
 }
 private stateChanged=()=>{
  const ctx=this.graph?.ctx;
  if(!ctx||ctx.state==='closed')return;
  if(this.away){if(ctx.state==='running')this.sleep();return;}
  if(ctx.state==='running')this.media?.play();
  else {this.interrupted?.();this.suspendMenu();}
 };
 private sleep=()=>{
  this.away=true;
  this.interrupted?.();
  this.suspendMenu();
  const ctx=this.graph?.ctx;
  // Suspending also freezes the loop cursor of AudioBufferSourceNode tracks.
  if(ctx?.state==='running')void ctx.suspend().then(()=>{
   // A focus event can race the asynchronous suspension.
   if(!this.away&&this.graph?.ctx===ctx)this.wake();
  }).catch(()=>{});
 };
 private wake=(fromInput=false)=>{
  if(document.hidden)return;
  this.away=false;
  const ctx=this.graph?.ctx;
  if(!ctx||ctx.state==='closed')return;
  // The shell focuses the game automatically once loading finishes. Preserve
  // the gesture retry even if the earlier menu tap still counts as active.
  if(ctx.state!=='running')void resumeStageAudio(ctx,fromInput?undefined:false).catch(()=>{});
  else this.media?.play();
 };
 watch(signal:AbortSignal,changingDisplay:()=>boolean,pauseRace:()=>void,media?:{pause():void;play():void}){
  this.interrupted=pauseRace;this.media=media;
  const options={signal};
  window.addEventListener('blur',()=>{if(document.hidden||!changingDisplay())this.sleep();},options);
  window.addEventListener('pagehide',this.sleep,options);
  window.addEventListener('pageshow',()=>this.wake(),options);
  window.addEventListener('focus',()=>this.wake(),options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.sleep();else if(document.hasFocus())this.wake();},options);
  // A controller may start a race before autoplay has been unlocked.
  for(const event of ['pointerdown','pointerup','keydown','touchend'])document.addEventListener(event,e=>this.wake(e.isTrusted),{signal,capture:true,passive:true});
  if(document.hidden)this.sleep();
 }
 inspect(){
  const g=this.graph;
  return {menu:this.paused,away:this.away,preview:this.listening,gain:g?.music.gain.value,
   frequency:g?.filter?.frequency.value,q:g?.filter?.Q.value,drive:g?.drive.gain.value};
 }
 dispose(){
  this.cancelPreview();this.clearRoad();
  const g=this.graph;this.graph=undefined;
  g?.ctx.removeEventListener('statechange',this.stateChanged);
  g?.music.disconnect();g?.filter?.disconnect();g?.drive.disconnect();
  this.media=undefined;this.interrupted=undefined;this.onInterrupted=undefined;
 }
}
