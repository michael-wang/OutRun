import {mountTiltGuide} from './tilt-guide';
import type {TiltSteering} from './tilt-steering';

export type TouchPedal = 'gas'|'brake';

export function touchPedalAt(
 x:number,y:number,box:Pick<DOMRect,'left'|'right'|'top'|'bottom'>,
 gasBottom:number,previous:TouchPedal|null,brakeTop=gasBottom,
):TouchPedal|null{
 if(x<box.left-24||x>box.right+24||y<box.top-20||y>box.bottom+20)return null;
 if(brakeTop>gasBottom)return y<gasBottom?'gas':y>=brakeTop?'brake':null;
 // Without a coast band, keep a thumb parked on the seam from flickering.
 if(previous==='gas'&&y<gasBottom+3)return 'gas';
 if(previous==='brake'&&y>gasBottom-3)return 'brake';
 return y<gasBottom?'gas':'brake';
}

/** Paint the actual throttle/brake demand. Gamepad values stay continuous. */
export function paintPedalDemand(control:HTMLElement|null|undefined,value:number){
 if(!control||control.dataset.frozen!==undefined)return;
 const level=value<=.025?'0':value<.46?'1':value<.82?'2':'3';
 if(control.dataset.pedalLevel!==level)control.dataset.pedalLevel=level;
}

/** One thumb slides on the rocker. In tilt mode each pedal owns a separate contact. */
export function bindTouchPedals(group:HTMLElement,change:(value:TouchPedal|null)=>void,enabled:()=>boolean,signal:AbortSignal|undefined,tilt:TiltSteering,barHeld:()=>boolean){
 const gas=group.querySelector<HTMLElement>('[data-control="gas"]')!;
 const brake=group.querySelector<HTMLElement>('[data-control="brake"]')!;
 const neutral=document.createElement('span');
 neutral.className='touch-pedal-neutral';neutral.setAttribute('aria-hidden','true');
 neutral.textContent='—';gas.after(neutral);
 let id:number|null=null,value:TouchPedal|null=null;
 let box:DOMRect,gasBottom:number,brakeTop:number;
 const select=(next:TouchPedal|null)=>{
  if(next!==value){value=next;change(next);}
 };
 const contacts=new Map<number,{pedal:TouchPedal;box:DOMRect;inside:boolean}>();
 function splitMove(event:PointerEvent){
  const finger=contacts.get(event.pointerId);
  if(!finger)return;
  const {box}=finger,{clientX:x,clientY:y}=event;
  finger.inside=x>=box.left-12&&x<=box.right+12&&y>=box.top-12&&y<=box.bottom+12;
  resolveSplit();
 }
 function resolveSplit(){
  // Brake wins while held. The throttle finger stays latched independently.
  let next:TouchPedal|null=null;
  for(const finger of contacts.values()){
   if(!finger.inside)continue;
   next=finger.pedal;
   if(next==='brake')break;
  }
  select(next);
 }
 const clear=()=>{
  for(const pointer of contacts.keys())if(group.hasPointerCapture(pointer))group.releasePointerCapture(pointer);
  contacts.clear();
  const held=id;id=null;delete group.dataset.coasting;select(null);
  if(held!==null&&group.hasPointerCapture(held))group.releasePointerCapture(held);
 };
 const move=(event:PointerEvent)=>{
  const {clientX:x,clientY:y}=event;
  const pedal=touchPedalAt(x,y,box,gasBottom,value,brakeTop);
  group.toggleAttribute('data-coasting',y>=gasBottom&&y<brakeTop&&x>=box.left&&x<=box.right);
  select(pedal);
 };
 group.addEventListener('pointerdown',event=>{
  if(!enabled()||id!==null||event.button!==0)return;
  if(tilt.active){
   const button=event.target instanceof Element?event.target.closest('button'):null;
   if(button!==gas&&button!==brake)return;
   const pedal=button===gas?'gas':'brake';
   for(const finger of contacts.values())if(finger.pedal===pedal)return;
   event.preventDefault();
   contacts.set(event.pointerId,{pedal,box:button.getBoundingClientRect(),inside:false});
   group.setPointerCapture(event.pointerId);splitMove(event);return;
  }
  event.preventDefault();id=event.pointerId;
  box=group.getBoundingClientRect();gasBottom=gas.getBoundingClientRect().bottom;
  brakeTop=event.pointerType==='touch'?brake.getBoundingClientRect().top:gasBottom;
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
