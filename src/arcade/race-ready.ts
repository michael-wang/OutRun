import {exitPending} from './exit-confirm';
import {readStageSfxLevel} from '../stage-sfx-setting';
import {connectedPad} from '../gamepad';
import type {TiltSteering} from '../tilt-steering';
import {raceKeyControl} from '../input';

// Use the same unlocked context as the race. Never queue a delayed cue
// if autoplay is blocked when the visual hint appears.
function playPrompt(ctx:AudioContext|undefined,level:number){
 if(!level||ctx?.state!=='running')return;
 const tone=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime;
 tone.frequency.setValueAtTime(660,at);
 tone.frequency.exponentialRampToValueAtTime(880,at+.055);
 gain.gain.setValueAtTime(0,at);
 gain.gain.linearRampToValueAtTime(.095*level,at+.012);
 gain.gain.exponentialRampToValueAtTime(.0001,at+.27);
 tone.connect(gain).connect(ctx.destination);
 tone.onended=()=>{tone.disconnect();gain.disconnect();};
 tone.start(at);tone.stop(at+.28);
 return ()=>{gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,.008);};
}

interface GridOptions{
 tilt:TiltSteering;
 launch():void;
 audio():AudioContext|undefined;
 enabled?():boolean;
 muted?():boolean;
 volume?():number;
 signal?:AbortSignal;
}

/** Capture the first accelerator event before the normal driving listeners.
 * Starting is synchronous so the original press reaches the normal input latch. */
export function mountThrottleStart(gas:HTMLElement,{tilt,launch,audio,enabled,muted,volume=readStageSfxLevel,signal}:GridOptions){
 const strip=gas.closest('#touch')?.querySelector<HTMLElement>('#steering-strip')??null;
 let ready=false,prompted=false,frame=0,since:number|undefined,stopSound:(()=>void)|undefined;
 const allowed=()=>!exitPending()&&!document.hidden&&document.hasFocus()&&
  !document.documentElement.dataset.loading&&document.getElementById('game-loading')?.hidden!==false&&
  (enabled?.()??true);
 function reset(){
  since=undefined;stopSound?.();stopSound=undefined;
  gas.removeAttribute('data-gas-hint');
 }
 function onFrame(now:number){
  if(!ready)return;
  frame=requestAnimationFrame(onFrame);
  if(!allowed()){if(since!==undefined)reset();return;}
  tilt.drive(strip,false);
  const pad=connectedPad(),trigger=pad?.buttons[7];
  if(pad?.mapping==='standard'&&trigger&&(trigger.pressed||trigger.value>.12)){
   launch();return;
  }
  since??=now;
  if(now-since>=2000&&!gas.hasAttribute('data-gas-hint')){
   gas.setAttribute('data-gas-hint','');
   const level=muted?.()?0:volume();
   if(!prompted&&level)stopSound=playPrompt(audio(),level);
   prompted=true;
  }
 }
 function setReady(value:boolean){
  if(ready===value)return;
  ready=value;prompted=false;gas.toggleAttribute('data-gas-ready',ready);
  cancelAnimationFrame(frame);reset();
  tilt.guide?.grid(ready);
  if(ready)frame=requestAnimationFrame(onFrame);
 }
 const press=()=>{if(ready&&allowed())launch();};
 gas.addEventListener('pointerdown',event=>{if(event.button===0)press();},{signal,capture:true});
 gas.addEventListener('click',event=>{if(event.detail===0)press();},{signal});
 window.addEventListener('keydown',event=>{
  if(!ready||event.repeat||event.isComposing||event.ctrlKey||event.altKey||event.metaKey)return;
  if(raceKeyControl(event.code)!=='gas')return;
  const target=event.composedPath()[0];
  if(target instanceof Element&&target.closest('select,input,textarea,[contenteditable]'))return;
  if(target instanceof Element&&target!==gas&&target.closest('button,a')&&event.code==='Space')return;
  press();
 },{signal,capture:true});
 signal?.addEventListener('abort',()=>setReady(false),{once:true});
 return setReady;
}
