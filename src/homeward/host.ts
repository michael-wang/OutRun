import {isLookKey,isViewKey} from '../arcade/view-selector';
import {touring} from '../touring';
import {playStats} from '../play-stats';
import {immersive} from '../immersive';
import {loadingStarted,loadingStep,loadingFailed,loadingFinished} from '../loading';

// Only the same-origin preview can see the capabilities on its own frameElement.
// Keep the fullscreen owner, orientation lock, history and loading UI in the shell.
export interface HomewardHost {
 stats:typeof playStats;
 touring:boolean;
 station?:number;
 display:typeof immersive;
 progress:(value:number,title:string)=>Promise<void>;
 ready:()=>Promise<void>;
 fail:(error:unknown)=>void;
 leave:()=>void;
 back?:()=>void;
 displayChanged?:()=>void;
}
export type HomewardFrame=HTMLIFrameElement & {homewardHost?:HomewardHost};

export async function enterHomeward(onExit:()=>void,station?:number){
 const frame:HomewardFrame=document.createElement('iframe');
 frame.id='homeward-stage';
 frame.title='回帆線';
 frame.src=import.meta.env.BASE_URL+'src/homeward/';
 frame.inert=true;
 const events=new AbortController();
 // Keyboard focus can remain in the shell after a menu or gamepad launch.
 window.addEventListener('keydown',event=>{
  const view=import.meta.env.MODE==='drive-views'&&isViewKey(event.code);
  if((event.code!=='F8'&&!view)||event.repeat||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||frame.inert)return;
  event.preventDefault();
  frame.contentWindow?.dispatchEvent(new KeyboardEvent('keydown',{code:event.code,shiftKey:event.shiftKey}));
 },{signal:events.signal});
 if(import.meta.env.MODE==='drive-views')window.addEventListener('keyup',event=>{
  if(isLookKey(event.code))frame.contentWindow?.dispatchEvent(new KeyboardEvent('keyup',{code:event.code}));
 },{signal:events.signal});
 const retry=document.getElementById('stage-retry')!;
 let started=false;
 let failed=false;
 function dispose(){
  events.abort();
  immersive.changed=()=>{};
  retry.onclick=null;
  frame.remove();
 }
 const host:HomewardHost={
  stats:playStats,
  touring,station,display:immersive,
  async progress(value,title){
   started=true;
   if(!events.signal.aborted&&!failed)await loadingStep(value,title,'');
  },
  ready:()=>new Promise<void>(resolve=>{
   if(events.signal.aborted||failed){resolve();return;}
   loadingFinished(()=>{
    frame.inert=false;
    frame.contentWindow?.focus();
    resolve();
   });
  }),
  fail(error){
   if(events.signal.aborted||failed)return;
   failed=true;
   console.error('Homeward startup failed',error);
   loadingFailed('回帆線載入失敗，請檢查連線後重試。');
  },
  leave(){dispose();onExit();},
 };
 frame.homewardHost=host;
 frame.addEventListener('load',()=>{
  if(!started)host.fail(new Error('Homeward entry unavailable'));
 },{signal:events.signal});
 immersive.changed=()=>host.displayChanged?.();
 window.addEventListener('outrun:back-attempt',()=>host.back?.(),{signal:events.signal});
 retry.onclick=()=>{
  dispose();
  loadingStarted('正在重新載入回帆線','');
  void enterHomeward(onExit,station);
 };
 document.body.append(frame);
}
