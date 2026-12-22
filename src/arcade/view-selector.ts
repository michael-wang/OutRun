import {connectedPad} from '../gamepad';
import css from './view-selector.css?inline';

const key='outrun.driving-view.v2';
const ids=['chase','high','companion','scenic','seat'];
const seat=ids.indexOf('seat');
export class ViewChoice {
 private overrides=0;
 private preferred:number;
 constructor(saved:string|null){
  this.preferred=Math.max(0,ids.indexOf(saved??''));
 }
 get locked(){return this.overrides>0;}
 get index(){return this.locked?seat:this.preferred;}
 select(i:number){
  if(this.locked)return;
  this.preferred=(i+ids.length)%ids.length;
  return ids[this.preferred];
 }
 // A sequence owns a temporary shot, never the player's saved preference.
 takeDriverSeat(){
  this.overrides++;
  let held=true;
  return ()=>{if(held){held=false;this.overrides--;}};
 }
}
export const isLookKey=(code:string)=>code==='KeyG'||code==='KeyQ'||code==='KeyE';
export const isViewKey=(code:string)=>isLookKey(code)||code==='KeyV'||/^Digit[1-5]$/.test(code);
export function viewSelector(names:readonly string[],active:()=>boolean,reset:()=>void,signal:AbortSignal,scope:Document|ShadowRoot){
 const nav=scope.querySelector<HTMLElement>('.race-hud-actions');
 // Three courses hide pause and fullscreen on the grid. Keep the selector
 // separately mounted so it can stay in place before and after launch.
 const holder=document.createElement('div');
 holder.className='race-hud-actions drive-selector-host';
 const style=document.createElement('style');
 style.textContent=css;(scope instanceof Document?scope.head:scope).append(style);
 const root=document.createElement('div');
 root.className='drive-views';
 root.innerHTML=`<button class="race-hud-action" type="button" aria-label="切換視角" aria-keyshortcuts="V" aria-expanded="false">
 <svg viewBox="0 0 26 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
 <path d="M2 8V4h5m12 0h5v4M2 16v4h5m12 0h5v-4M6 16v-4l2-4h10l2 4v4H6Zm0-4h14m-11 2h1m6 0h1"/></svg><b></b></button>
 <div role="status" data-photo-ignore hidden></div><div role="group" data-photo-ignore aria-label="駕駛視角" hidden></div>`;
 const toggle=root.querySelector('button')!,counter=root.querySelector('b')!;
 const status=root.querySelector<HTMLElement>('[role=status]')!,list=root.querySelector<HTMLElement>('[role=group]')!;
 let fade=0,hold=0,opened=false,previousPad='',down=false;
 let glancing=0,startX=0,pointer=-1,dismiss=0;
 let saved=null;
 try{saved=localStorage.getItem(key);}catch{/* Private browsing. */}
 const choice=new ViewChoice(saved);
 const dial=scope.querySelector('.driver-dial');
 const pedals=scope.querySelector('#touch');
 // A held mouse pedal caches its hit box. Keep both controls in the same
 // place through a cut, including a switch from a keyboard or gamepad.
 dial?.setAttribute('data-view-hud','');
 pedals?.setAttribute('data-view-hud','');
 const ready=()=>!choice.locked&&!!nav&&!nav.inert&&!holder.closest('[hidden],[inert]')&&active()&&!document.hidden;
 const buttons=names.map((name,i)=>{
  const button=document.createElement('button');button.type='button';
  button.innerHTML='<span>0'+(i+1)+'</span>'+name;
  button.addEventListener('click',()=>choose(i),{signal});
  list.append(button);return button;
 });
 function label(){
  const index=choice.index;
  dial?.toggleAttribute('data-mounted-view',index>=2);
  root.dataset.view=String(index+1);
  counter.textContent=(index+1)+'/'+names.length;
  toggle.setAttribute('aria-description',names[index]+'，'+counter.textContent);
  toggle.title=names[index]+'　·　按一下切換，長按選擇　·　V / 1–5 / □';
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
 }
 function close(){
  list.hidden=true;toggle.setAttribute('aria-expanded','false');clearTimeout(hold);clearTimeout(dismiss);
 }
 function choose(i:number){
  if(!ready())return;
  glancing=0;const id=choice.select(i);reset();close();label();
  if(id)try{localStorage.setItem(key,id);}catch{/* Still usable within a race. */}
  status.textContent='0'+(choice.index+1)+'　'+names[choice.index];status.hidden=false;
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
  if(e.pointerId!==pointer||choice.index!==seat||opened||Math.abs(e.clientX-startX)<24)return;
  clearTimeout(hold);opened=true;glancing=e.clientX<startX?1:-1;
 },{signal});
 toggle.addEventListener('lostpointercapture',e=>{
  if(e.pointerId===pointer){clearTimeout(hold);pointer=-1;glancing=0;}
 },{signal});
 toggle.addEventListener('contextmenu',e=>{e.preventDefault();menu();},{signal});
 toggle.addEventListener('click',e=>{
  toggle.blur();if(!opened||e.detail===0)choose(choice.index+(e.shiftKey?-1:1));opened=false;
 },{signal});
 window.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(root))close();},{signal,capture:true});
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||!ready())return;
  if(choice.index===seat&&isLookKey(e.code)){
   e.preventDefault();e.stopImmediatePropagation();glancing=e.code==='KeyQ'?-1:1;return;
  }
  const digit=/^Digit[1-5]$/.test(e.code);
  if(!digit&&e.code!=='KeyV')return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat)choose(digit?Number(e.code.slice(-1))-1:choice.index+(e.shiftKey?-1:1));
 },{capture:true,signal});
 window.addEventListener('keyup',e=>{if(isLookKey(e.code))glancing=0;},{signal});
 function suspend(){
  clearTimeout(hold);glancing=0;previousPad='';pointer=-1;close();status.hidden=true;
 }
 window.addEventListener('blur',suspend,{signal});
 // Frozen races may skip render entirely. Do not carry a held square or
 // an open selector across the pause boundary into the first live frame.
 function syncFreeze(){
  holder.inert=!!nav?.inert;
  if(holder.inert)suspend();
 }
 syncFreeze();
 const freeze=new MutationObserver(syncFreeze);
 if(nav)freeze.observe(nav,{attributes:true,attributeFilter:['inert']});
 function poll(){
  const pad=document.hasFocus()&&!document.hidden?connectedPad():undefined;
  const id=pad?.mapping==='standard'?pad.index+':'+pad.id:'';
  const pressed=!!pad?.buttons[2]?.pressed;
  if(id&&previousPad===id&&!down&&pressed)choose(choice.index+1);
  previousPad=id;down=pressed;
  // A paused stage can stop reporting active. Keep the last visible
  // selector in the frozen HUD, without making it a live menu target.
  const hidden=choice.locked||(nav?.inert?root.hidden:!active());
  if(root.hidden!==hidden)root.hidden=hidden;
  if(hidden||nav?.inert){glancing=0;close();status.hidden=true;}
 }
 function takeDriverSeat(){
  const release=choice.takeDriverSeat();
  suspend();reset();label();root.hidden=true;
  let done=false;
  return ()=>{
   if(done||signal.aborted)return;
   done=true;release();suspend();reset();label();poll();
  };
 }
 label();holder.append(root);nav?.after(holder);
 signal.addEventListener('abort',()=>{
  dial?.removeAttribute('data-mounted-view');dial?.removeAttribute('data-view-hud');pedals?.removeAttribute('data-view-hud');
  freeze.disconnect();clearTimeout(fade);close();holder.remove();style.remove();
 },{once:true});
 return {poll,takeDriverSeat,get locked(){return choice.locked;},get index(){return choice.index;},get glancing(){return glancing;}};
}
