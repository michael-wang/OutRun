import {steeringTrial} from './arcade/heading-assist';
import {mountTrialReadout} from './arcade/steering-trial';
import {GAME_VERSION} from './build-info';
import {setRuntimeFps} from './runtime-fps';

/** Persistent, inexpensive app readout: boot → stage select → loading → race.
 * Once the driving loop exists, its existing FPS counter owns the value. */
export function mountRuntimeReadout(){
 const fps=document.getElementById('drive-fps');
 const version=document.getElementById('game-version');
 if(!fps||!version)return;
 if(steeringTrial)mountTrialReadout(version);
 version.textContent='v'+GAME_VERSION;
 const commit=import.meta.env.VITE_BUILD_SHA;
 if(commit)version.dataset.buildCommit=commit;
 let start=0,frames=0;
 const measure=(now:number)=>{
  if(!document.hidden){
   if(!start)start=now;
   frames++;
   if(now-start>=850){
    const gameplayActive=!!document.getElementById('view')&&document.documentElement.dataset.loading!=='true';
    if(!gameplayActive)setRuntimeFps(fps,frames*1000/(now-start));
    frames=0;start=now;
   }
  }else{frames=0;start=now;}
  requestAnimationFrame(measure);
 };
 requestAnimationFrame(measure);
}
