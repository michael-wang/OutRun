import {connectedPad} from '../gamepad';
import css from './view-selector.css?inline';

const key='outrun.drive-views.1';
export function viewSelector(names:readonly string[],active:()=>boolean,reset:()=>void,signal:AbortSignal,scope:Document|ShadowRoot){
 const nav=scope.querySelector<HTMLElement>('.race-hud-actions');
 // Three courses hide pause and fullscreen on the grid. Keep the selector
 // in a separate row so framing can be chosen before pressing the throttle.
 const holder=document.createElement('div');
 holder.className='race-hud-actions drive-selector-host';
 const style=document.createElement('style');
 style.textContent=css;(scope instanceof Document?scope.head:scope).append(style);
 const root=document.createElement('div');
 root.className='drive-views';
 root.dataset.photoIgnore='';
 root.innerHTML=`<button class="race-hud-action" type="button" aria-label="切換視角" aria-keyshortcuts="V" aria-expanded="false">
 <svg viewBox="0 0 26 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
 <path d="M2 8V4h5m12 0h5v4M2 16v4h5m12 0h5v-4M6 16v-4l2-4h10l2 4v4H6Zm0-4h14m-11 2h1m6 0h1"/></svg><b></b></button>
 <div role="status" hidden></div><div role="group" aria-label="駕駛視角" hidden></div>`;
 const toggle=root.querySelector('button')!,badge=root.querySelector('b')!;
 const status=root.querySelector<HTMLElement>('[role=status]')!,list=root.querySelector<HTMLElement>('[role=group]')!;
 let index=0,fade=0,hold=0,opened=false,previousPad='',down=false;
 let glancing=false,startX=0,pointer=-1,dismiss=0;
 try{const saved=Number(sessionStorage.getItem(key));if(names[saved])index=saved;}catch{/* Private browsing. */}
 const ready=()=>!!nav&&!nav.inert&&!holder.closest('[hidden],[inert]')&&active()&&!document.hidden;
 const buttons=names.map((name,i)=>{
  const button=document.createElement('button');button.type='button';
  button.innerHTML='<span>0'+(i+1)+'</span>'+name;
  button.addEventListener('click',()=>choose(i),{signal});
  list.append(button);return button;
 });
 function label(){
  root.dataset.view=String(index+1);
  badge.textContent=String(index+1);
  toggle.title=names[index]+'　·　按一下切換，長按選擇　·　V / 1–6 / □';
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
 }
 function close(){
  list.hidden=true;toggle.setAttribute('aria-expanded','false');clearTimeout(hold);clearTimeout(dismiss);
 }
 function choose(i:number){
  if(!ready())return;
  glancing=false;index=(i+names.length)%names.length;reset();close();label();
  try{sessionStorage.setItem(key,String(index));}catch{/* Still usable within a race. */}
  status.textContent='0'+(index+1)+'　'+names[index];status.hidden=false;
  clearTimeout(fade);fade=window.setTimeout(()=>status.hidden=true,1100);
 }
 function menu(){
  if(!ready()||glancing)return;
  opened=true;status.hidden=true;list.hidden=false;toggle.setAttribute('aria-expanded','true');
  clearTimeout(dismiss);dismiss=window.setTimeout(close,4600);
 }
 toggle.addEventListener('pointerdown',e=>{
  if(pointer!==-1||e.button!==0)return;
  pointer=e.pointerId;startX=e.clientX;
  toggle.setPointerCapture(e.pointerId);
  opened=!list.hidden;clearTimeout(hold);
  if(opened){close();return;}
  hold=window.setTimeout(menu,390);
 },{signal});
 toggle.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer||index!==5||opened||e.clientX>startX-24)return;
  clearTimeout(hold);opened=true;glancing=true;
 },{signal});
 toggle.addEventListener('lostpointercapture',e=>{
  if(e.pointerId===pointer){clearTimeout(hold);pointer=-1;glancing=false;}
 },{signal});
 toggle.addEventListener('contextmenu',e=>{e.preventDefault();menu();},{signal});
 toggle.addEventListener('click',e=>{
  toggle.blur();if(!opened||e.detail===0)choose(index+(e.shiftKey?-1:1));opened=false;
 },{signal});
 window.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(root))close();},{signal,capture:true});
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||!ready())return;
  if(index===5&&e.code==='KeyG'){glancing=true;return;}
  const digit=/^Digit[1-6]$/.test(e.code);
  if(!digit&&e.code!=='KeyV')return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat)choose(digit?Number(e.code.slice(-1))-1:index+(e.shiftKey?-1:1));
 },{capture:true,signal});
 window.addEventListener('keyup',e=>{if(e.code==='KeyG')glancing=false;},{signal});
 function suspend(){
  glancing=false;previousPad='';pointer=-1;close();status.hidden=true;
 }
 window.addEventListener('blur',suspend,{signal});
 // Frozen races may skip render entirely. Do not carry a held square or
 // an open selector across the pause boundary into the first live frame.
 const freeze=new MutationObserver(()=>{if(nav?.inert)suspend();});
 if(nav)freeze.observe(nav,{attributes:true,attributeFilter:['inert']});
 function poll(){
  const pad=document.hasFocus()&&!document.hidden?connectedPad():undefined;
  const id=pad?.mapping==='standard'?pad.index+':'+pad.id:'';
  const pressed=!!pad?.buttons[2]?.pressed;
  if(id&&previousPad===id&&!down&&pressed)choose(index+1);
  previousPad=id;down=pressed;
  const hidden=!active();
  if(root.hidden!==hidden)root.hidden=hidden;
  if(hidden||nav?.inert){glancing=false;close();status.hidden=true;}
 }
 label();holder.append(root);nav?.after(holder);
 signal.addEventListener('abort',()=>{freeze.disconnect();clearTimeout(fade);close();holder.remove();style.remove();},{once:true});
 return {poll,get index(){return index;},get glancing(){return glancing;}};
}
