import type {PauseAudio} from '../arcade/pause-audio';
import {shoulderPanel} from './shoulder-panel';
import {shoulderLab} from './shoulder-settings';
import {requestLeave,trial} from './boot';
import {pedalIcon,steeringFace} from '../driving-control-faces';
import {raceHudFullscreenIcon,raceHudPauseIcon} from '../arcade/race-hud-actions';
import type {PadAction} from '../gamepad';
import {freezeControls} from '../arcade/race-phase';
import {TripPauseDock,type DrivingDevice} from '../trip-pause-dock';
import type {TiltSteering} from '../tilt-steering';
import {readSwapped,saveSwapped} from '../input';
import './pause-menu.css';
import {readStageSfxLevel,saveStageSfxLevel} from '../stage-sfx-setting';

export function mountPauseMenu(pick:HTMLSelectElement,resume:()=>void,restart:()=>void,retryAt:(s:number)=>void,checkpoint:()=>number|null,tilt:TiltSteering,station:()=>number,music?:{mix:PauseAudio;level:number;change(value:number):void}){
 const el=(id:string)=>document.getElementById(id)!;
 const retry=el('retry');
 const swap=el('swap') as HTMLInputElement;
 const touch=el('touch'),bar=el('steering-strip');
 bar.innerHTML=steeringFace+'<i class="steer-cursor"></i>';
 touch.querySelectorAll('button').forEach(button=>{button.innerHTML=pedalIcon;});
 touch.classList.toggle('swapped',swap.checked=readSwapped());
 swap.onchange=()=>{saveSwapped(swap.checked);touch.classList.toggle('swapped',swap.checked);};
 el('pause').innerHTML=raceHudPauseIcon;
 el('home-full').innerHTML=raceHudFullscreenIcon;
 const fallback=matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
 let device:DrivingDevice=fallback;
 let volume=readStageSfxLevel();
 const dock=new TripPauseDock(document.body,{
  tilt,
  practice:trial?undefined:{route:'homeward',current:()=>Number(pick.value),jump:at=>{
   pick.value=String(at);restart();
  }},
  resume,restart,exitToMenu:requestLeave,swap,input:()=>device,music,
  sfx:{level:volume,change:value=>{volume=value;saveStageSfxLevel(value);}},
  trial:{holdReset:false,retry,checkpoint:()=>checkpoint()!==null,
   restartLabel:()=>'本次進度將會清除，從「'+(pick.selectedOptions[0]?.text.trim()??'潮汐街口')+'」重新出發。',
   retryFromCheckpoint:()=>{const s=checkpoint();if(s!==null)retryAt(s);}},
 });
 const lab=shoulderLab?shoulderPanel(pick,restart,resume,station):undefined;
 function use(next:DrivingDevice){
  device=next;document.documentElement.dataset.inputMode=device;dock.setInput(device);
 }
 use(device);
 window.addEventListener('keydown',e=>{if(!e.isComposing)use('keyboard');},{capture:true});
 window.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')use('touch');},{capture:true});
 function show(paused:boolean){
  lab?.hide();dock.collapse();
  dock.update(paused,false);
  freezeControls(touch,paused);
  touch.inert=paused;
  el('home-full').parentElement!.inert=paused;
  if(paused)dock.focusResume();
 }
 function handle(action:PadAction){
  if(lab?.modal(action))return;
  if(action==='back'){if(!dock.back())resume();return;}
  if(action==='camera-next'){dock.requestRestart();return;}
  if(action==='camera-prev'){resume();return;}
  if(action==='up'||action==='down'){dock.move(action==='up'?-1:1);return;}
  const current=dock.focusable().find(item=>item===document.activeElement);
  if((action==='left'||action==='right')&&current instanceof HTMLInputElement&&current.type==='range'){
   if(action==='left')current.stepDown();else current.stepUp();
   current.dispatchEvent(new Event('input'));return;
  }
  if((action==='left'||action==='right')&&current===pick){
   pick.selectedIndex=Math.min(pick.length-1,Math.max(0,pick.selectedIndex+(action==='right'?1:-1)));
   pick.dispatchEvent(new Event('change'));
  }else if(action==='left'||action==='right')dock.move(action==='left'?-1:1);
  else if(action==='confirm'){
   if(current===pick)dock.move(1);
   else current?.click();
  }
 }
 return {show,handle,lab,volume:()=>volume,restart:()=>dock.requestRestart(),pad:()=>use('gamepad'),disconnect:()=>{if(device==='gamepad')use(fallback);}};
}
