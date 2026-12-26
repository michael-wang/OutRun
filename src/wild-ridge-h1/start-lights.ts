import type {EngineSound} from '../sound';
import {IDLE_RPM} from '../powertrain';

const beat=140,limit=1100;

// A resumed clock can still be filling the output buffer. Wait until a
// short stretch of the engine has reached the browser's output position.
function engineAtOutput(ctx:AudioContext,revAt:number){
 if(ctx.state!=='running')return false;
 const out=ctx.getOutputTimestamp?.().contextTime;
 if(out!==undefined)return out>=revAt+.09;
 const latency=(ctx.baseLatency||0)+(ctx.outputLatency||0);
 return ctx.currentTime>=revAt+Math.max(.18,latency+.09);
}

export function mountStartLights(root:HTMLElement,sound:EngineSound){
 const label=root.querySelector('b')!;
 let start=0,lamp=1,litAt=0,revAt:number|undefined,clearAt=0;
 function clear(){
  clearAt=0;root.hidden=true;delete root.dataset.step;
 }
 function begin(now:number){
  start=litAt=now;lamp=1;revAt=undefined;clearAt=0;
  label.textContent='READY';root.dataset.step='1';root.hidden=false;
 }
 function step(now:number,dt:number,gas:number,muted:boolean){
  const age=now-start,ctx=sound.cueContext;
  // Rev the existing engine in neutral. The gearbox, tyres, clock and
  // position are untouched and the live pedal still owns the first tick.
  if(ctx&&!muted){
   revAt??=ctx.currentTime;
   const rpm=IDLE_RPM+gas*(600+1900*Math.min(1,age/(beat*3)));
   sound.update(0,0,gas,dt,{rpm,gear:1,shiftRemaining:0});
  }else revAt=undefined;
  // Even if the first scenery frame stalls, show each amber in order.
  // Shorten the following beats to catch up without flashing them all at once.
  if(age<limit){
   if(age<beat*lamp||now-litAt<90)return false;
   if(lamp<3){
    root.dataset.step=String(++lamp);litAt=now;
    return false;
   }
  }
  // Autoplay can stay suspended indefinitely. Leave the existing in-race
  // audio prompt usable and never queue a GO cue for a later gesture.
  if(!muted&&ctx){
   if(revAt!==undefined&&engineAtOutput(ctx,revAt))sound.raceStartCue('GO','soft');
   else if(age<limit)return false;
  }
  label.textContent='GO!';root.dataset.step='go';clearAt=now+410;
  return true;
 }
 function fade(now:number){if(clearAt&&now>=clearAt)clear();}
 return {begin,step,fade,clear};
}
