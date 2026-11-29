export type TouchPedal = 'gas'|'brake';

export function touchPedalAt(x:number,y:number,box:Pick<DOMRect,'left'|'right'|'top'|'bottom'>,seam:number,previous:TouchPedal|null):TouchPedal|null{
 if(x<box.left-24||x>box.right+24||y<box.top-20||y>box.bottom+20)return null;
 // A few pixels of hysteresis keeps a thumb parked on the seam from flickering.
 if(previous==='gas'&&y<seam+3)return 'gas';
 if(previous==='brake'&&y>seam-3)return 'brake';
 return y<seam?'gas':'brake';
}

/** One thumb owns the joined rocker; a slide switches the same input source. */
export function bindTouchPedals(group:HTMLElement,change:(value:TouchPedal|null)=>void,enabled:()=>boolean,signal?:AbortSignal){
 const gas=group.querySelector<HTMLElement>('[data-control="gas"]')!;
 let id:number|null=null,value:TouchPedal|null=null;
 let box:DOMRect,seam=0;
 const select=(next:TouchPedal|null)=>{if(next!==value){value=next;change(next);}};
 const clear=()=>{
  const held=id;id=null;select(null);
  if(held!==null&&group.hasPointerCapture(held))group.releasePointerCapture(held);
 };
 group.addEventListener('pointerdown',event=>{
  if(!enabled()||id!==null||event.button!==0)return;
  event.preventDefault();id=event.pointerId;box=group.getBoundingClientRect();seam=gas.getBoundingClientRect().bottom;
  group.setPointerCapture(id);select(touchPedalAt(event.clientX,event.clientY,box,seam,null));
 },{signal});
 group.addEventListener('pointermove',event=>{
  if(event.pointerId!==id)return;
  if(!enabled()){clear();return;}
  select(touchPedalAt(event.clientX,event.clientY,box,seam,value));
 },{signal});
 for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)
  group.addEventListener(type,event=>{if(event.pointerId===id)clear();},{signal});
 for(const type of ['contextmenu','selectstart','dragstart','touchstart'])
  group.addEventListener(type,event=>event.preventDefault(),{signal,passive:false});
 signal?.addEventListener('abort',clear,{once:true});
 return {clear};
}
