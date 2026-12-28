import {BUILD_COMMIT,GAME_VERSION} from './build-info';
import {setRuntimeFps} from './runtime-fps';

/** One foreground clock across all stages, including the Homeward iframe. */
export function mountRuntimeReadout(){
 const fps=document.getElementById('drive-fps');
 const version=document.getElementById('game-version');
 if(!fps||!version)return;
 version.textContent='v'+GAME_VERSION;
 if(BUILD_COMMIT)version.dataset.buildCommit=BUILD_COMMIT;
 let start=performance.now(),frames=0;
 // Discard only the partial window at a phase boundary. Keep long frames
 // (including the first throttle input) in the new window.
 const reset=()=>{
  start=performance.now();frames=0;
  setRuntimeFps(fps,null);
 };
 new MutationObserver(reset).observe(document.documentElement,{attributes:true,attributeFilter:['data-loading']});
 document.addEventListener('visibilitychange',reset);
 const measure=(now:number)=>{
  if(!document.hidden&&now>start){
   frames++;
   if(now-start>=850){
    setRuntimeFps(fps,frames*1000/(now-start));
    frames=0;start=now;
   }
  }
  requestAnimationFrame(measure);
 };
 requestAnimationFrame(measure);
}
