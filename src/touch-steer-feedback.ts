/** Direct mobile presses use the visible bar as the reference. Mouse
 * drags retain their original grab point and steering still uses the same curve. */
export function steeringPressOrigin(pointerType:string,x:number,box:Pick<DOMRect,'left'|'width'>){
 return pointerType==='touch'?box.left+box.width/2:x;
}
const paintedSteering=new WeakMap<HTMLElement,number>();
/** Opaque feedback shows steering input, not the car's steering animation. */
export function paintTouchSteer(strip:HTMLElement|undefined|null,value:number){
 if(!strip||strip.dataset.frozen!==undefined)return;
 const amount=Math.min(1,Math.abs(value));
 const sample=Number.isFinite(amount)&&amount>=.025?Math.sign(value)*amount:0;
 if((paintedSteering.get(strip)??0)===sample)return;
 paintedSteering.set(strip,sample);
 if(!sample){
  delete strip.dataset.touchSteer;
  strip.style.removeProperty('--touch-steer-fill');
  strip.style.removeProperty('--touch-steer-color');
  return;
 }
 strip.dataset.touchSteer=value<0?'left':'right';
 strip.style.setProperty('--touch-steer-fill',String((.20+.30*amount)*100)+'%');
 strip.style.setProperty('--touch-steer-color',amount>=.72?'var(--drive-input-high)':amount>=.38?'var(--drive-input-mid)':'var(--drive-input-low)');
}
