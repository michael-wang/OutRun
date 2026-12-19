import {GAME_VERSION} from './build-info';
import {raceFrame} from './photo-frame';
import {writePhoto} from './photo-storage';
import './race-photo.css';

type StageCamera={
 stage:string;
 distance:()=>number;
 // Draw the current scene/camera without ticking the simulation or moving
 // the paused camera. No preserveDrawingBuffer cost on ordinary frames.
 render:()=>HTMLCanvasElement;
 signal:AbortSignal;
};
export function mountRacePhoto({stage,distance,render,signal}:StageCamera){
 const shutter=document.createElement('button'),status=document.createElement('div');
 shutter.type='button';shutter.id='race-photo';
 shutter.title='截圖（F8）';shutter.setAttribute('aria-keyshortcuts','F8');shutter.setAttribute('aria-label','擷取遊戲畫面');
 shutter.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 6.5h3L9 4h6l2 2.5h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></svg>';
 status.id='race-photo-result';status.hidden=true;status.setAttribute('role','status');
 shutter.dataset.photoIgnore=status.dataset.photoIgnore='';
 document.body.append(shutter,status);
 let busy=false,timer=0;
 function notify(text:string,retry?:HTMLAnchorElement){
  if(signal.aborted)return;
  clearTimeout(timer);status.textContent=text;
  if(retry)status.append(retry);
  status.hidden=false;
  timer=window.setTimeout(()=>{status.hidden=true;status.replaceChildren();},retry?3300:1700);
 }
 async function capture(){
  if(busy||signal.aborted||document.hidden||document.documentElement.dataset.loading==='true')return;
  busy=true;
  try{
   const stamp=new Date().toISOString().replace(/[:.]/g,'-');
   const name='極速漫遊_'+stage+'_'+(Math.max(0,distance())/1000).toFixed(2)+'km_v'+GAME_VERSION+'_'+stamp+'.png';
   const frame=raceFrame(render());
   shutter.classList.add('taking');
   const png=await frame;
   if(signal.aborted)return;
   let failed=false;
   try{
    const folder=await writePhoto(png,name);
    if(folder){notify('截圖已存入「'+folder+'」');return;}
   }catch{failed=true;}
   const link=document.createElement('a'),url=URL.createObjectURL(png);
   link.href=url;link.download=name;link.textContent='再下載';
   if(signal.aborted){URL.revokeObjectURL(url);return;}
   notify(failed?'資料夾無法寫入，改用下載':'已擷取畫面',link);
   link.click();
   window.setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch(error){
   console.warn('Could not capture the race frame',error);
   notify('截圖失敗，請再試一次');
  }finally{
   busy=false;shutter.classList.remove('taking');
  }
 }
 shutter.addEventListener('click',()=>{shutter.blur();void capture();},{signal});
 window.addEventListener('keydown',event=>{
  if(event.code!=='F8'||event.isComposing||event.ctrlKey||event.altKey||event.metaKey)return;
  event.preventDefault();
  if(!event.repeat)void capture();
 },{signal,capture:true});
 signal.addEventListener('abort',()=>{clearTimeout(timer);shutter.remove();status.remove();},{once:true});
 return capture;
}
