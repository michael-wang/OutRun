import {mountTiltGuide} from './tilt-guide';
import type {TiltSteering} from './tilt-steering';

export type TouchPedal = 'gas'|'brake';

export function touchPedalAt(x:number,y:number,box:Pick<DOMRect,'left'|'right'|'top'|'bottom'>,seam:number,previous:TouchPedal|null):TouchPedal|null{
 if(x<box.left-24||x>box.right+24||y<box.top-20||y>box.bottom+20)return null;
 // A few pixels of hysteresis keeps a thumb parked on the seam from flickering.
 if(previous==='gas'&&y<seam+3)return 'gas';
 if(previous==='brake'&&y>seam-3)return 'brake';
 return y<seam?'gas':'brake';
}

export function touchPedalDemand(
 y:number,gas:Pick<DOMRect,'top'|'bottom'>,brake:Pick<DOMRect,'top'|'bottom'>,
):{pedal:TouchPedal|null;strength:number}{
 if(y>=gas.bottom&&y<=brake.top)return {pedal:null,strength:0};
 const pedal=y<gas.bottom?'gas':'brake';
 return {pedal,strength:pedalForce(pedal,y,pedal==='gas'?gas:brake)};
}

function pedalForce(pedal:TouchPedal,y:number,b:Pick<DOMRect,'top'|'bottom'>){
 const depth=(pedal==='gas'?b.bottom-y:y-b.top)/Math.max(1,b.bottom-b.top);
 // Keep gentle and partial control near the coast band, with a wider full-power target.
 return depth>=.40?1:depth>=.18?.68:.35;
}

/** Paint the actual throttle/brake demand. Gamepad values stay continuous. */
export function paintPedalDemand(control:HTMLElement|null|undefined,value:number){
 if(!control||control.dataset.frozen!==undefined)return;
 const level=value<=.025?'0':value<.46?'1':value<.82?'2':'3';
 if(control.dataset.pedalLevel!==level)control.dataset.pedalLevel=level;
}

/** One thumb slides on the rocker. In tilt mode each pedal owns a separate contact. */
export function bindTouchPedals(group:HTMLElement,change:(value:TouchPedal|null,strength:number)=>void,enabled:()=>boolean,signal:AbortSignal|undefined,tilt:TiltSteering,barHeld:()=>boolean){
 const gas=group.querySelector<HTMLElement>('[data-control="gas"]')!;
 const brake=group.querySelector<HTMLElement>('[data-control="brake"]')!;
 const neutral=document.createElement('span');
 neutral.className='touch-pedal-neutral';neutral.setAttribute('aria-hidden','true');
 neutral.textContent='—';gas.after(neutral);
 let id:number|null=null,value:TouchPedal|null=null,strength=0,touch=false;
 let box:DOMRect,gasBox:DOMRect,brakeBox:DOMRect;
 const select=(next:TouchPedal|null,force:number)=>{
  if(next!==value||force!==strength){value=next;strength=force;change(next,force);}
 };
 const contacts=new Map<number,{pedal:TouchPedal;box:DOMRect;strength:number}>();
 function splitMove(event:PointerEvent){
  const finger=contacts.get(event.pointerId);
  if(!finger)return;
  const {box,pedal}=finger,{clientX:x,clientY:y}=event;
  const inside=x>=box.left-12&&x<=box.right+12&&y>=box.top-12&&y<=box.bottom+12;
  finger.strength=!inside?0:event.pointerType==='touch'?pedalForce(pedal,y,box):1;
  resolveSplit();
 }
 function resolveSplit(){
  let throttle=0,stop=0;
  for(const finger of contacts.values()){
   if(finger.pedal==='gas')throttle=finger.strength;
   else stop=finger.strength;
  }
  // Brake wins while held. The throttle finger stays latched independently.
  select(stop?'brake':throttle?'gas':null,stop||throttle);
 }
 const clear=()=>{
  for(const pointer of contacts.keys())if(group.hasPointerCapture(pointer))group.releasePointerCapture(pointer);
  contacts.clear();
  const held=id;id=null;delete group.dataset.coasting;select(null,0);
  if(held!==null&&group.hasPointerCapture(held))group.releasePointerCapture(held);
 };
 const move=(event:PointerEvent)=>{
  const x=event.clientX,y=event.clientY;
  if(x<box.left-24||x>box.right+24||y<box.top-20||y>box.bottom+20){delete group.dataset.coasting;select(null,0);return;}
  if(touch&&brakeBox.top>gasBox.bottom){
   const demand=touchPedalDemand(y,gasBox,brakeBox);
   if(demand.pedal)delete group.dataset.coasting;else group.dataset.coasting='';
   select(demand.pedal,demand.strength);
  }else{
   const pedal=touchPedalAt(x,y,box,gasBox.bottom,value);
   select(pedal,pedal?1:0);
  }
 };
 group.addEventListener('pointerdown',event=>{
  if(!enabled()||id!==null||event.button!==0)return;
  if(tilt.active){
   const button=event.target instanceof Element?event.target.closest('button'):null;
   if(button!==gas&&button!==brake)return;
   const pedal=button===gas?'gas':'brake';
   for(const finger of contacts.values())if(finger.pedal===pedal)return;
   event.preventDefault();
   contacts.set(event.pointerId,{pedal,box:button.getBoundingClientRect(),strength:0});
   group.setPointerCapture(event.pointerId);splitMove(event);return;
  }
  event.preventDefault();id=event.pointerId;touch=event.pointerType==='touch';
  box=group.getBoundingClientRect();gasBox=gas.getBoundingClientRect();brakeBox=brake.getBoundingClientRect();
  group.setPointerCapture(id);move(event);
 },{signal});
 group.addEventListener('pointermove',event=>{
  if(!enabled()){clear();return;}
  if(tilt.active)splitMove(event);
  else if(event.pointerId===id)move(event);
 },{signal});
 for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)
  group.addEventListener(type,event=>{
   if(contacts.delete(event.pointerId))resolveSplit();
   else if(event.pointerId===id)clear();
  },{signal});
 for(const type of ['contextmenu','selectstart','dragstart','touchstart'])
  group.addEventListener(type,event=>event.preventDefault(),{signal,passive:false});
 mountTiltGuide(group,tilt,clear,()=>id!==null||barHeld());
 signal?.addEventListener('abort',clear,{once:true});
 return {clear};
}
