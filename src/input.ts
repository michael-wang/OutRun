import {bindTouchPedals,paintPedalDemand} from './touch-pedals';
import {paintTouchSteer,steeringPressOrigin} from './touch-steer-feedback';
import {arcadeAxis,relativeTouchAxis,touchTravel} from './city/steer-bar.mjs';
import type { InputState } from './handling';
import {TiltSteering,tiltPercent} from './tilt-steering';
import {easyAxisForDemand} from './arcade/flow-driving';
import {quantizeSteering,STEERING_STEPS} from './steering';
export type Control = 'left' | 'right' | 'gas' | 'brake';
const keyControls: Record<string, Control> = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space:'gas', Enter:'brake', KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake' };
export function raceKeyControl(code:string):Control|undefined{return keyControls[code];}
export const SETTINGS_KEY = 'first-drive-controls-swapped';
export function readSwapped(storage: Pick<Storage, 'getItem'> = localStorage): boolean { try { return storage.getItem(SETTINGS_KEY) === 'true'; } catch { return false; } }
export function saveSwapped(value: boolean, storage: Pick<Storage, 'setItem'> = localStorage): void { try { storage.setItem(SETTINGS_KEY, String(value)); } catch { /* Private browsing can disable persistence. */ } }

/** Separate sources ensure releasing one finger never releases another held input. */
export class InputLatch {
  private sources = new Map<string, Control>();
  private pedalAmounts=new Map<string,number>();
  private analogSource:string|null=null;
  protected get manualSteering(){return this.analogSource!==null||this.held('left')||this.held('right');}
  steeringTarget=0;
  effectiveSteer=0;
  get arcadeAxis(){return arcadeAxis(this.held('left'),this.held('right'),this.analogSource===null?0:this.steeringTarget);}
  press(source: string, control: Control, amount=1) {
    const previous=this.pedalAmounts.get(source);
    if(control==='gas'||control==='brake')this.pedalAmounts.set(source,amount);else this.pedalAmounts.delete(source);
    if(this.sources.get(source)===control)return previous!==this.pedalAmounts.get(source);
    this.sources.set(source,control);
    return true;
  }
  setAnalog(source:string,value:number){
    if(this.analogSource!==null&&this.analogSource!==source)return;
    this.analogSource=source;this.steeringTarget=Math.max(-1,Math.min(1,value));this.quantize();
  }
  release(source: string) {
    if(source===this.analogSource){this.analogSource=null;this.steeringTarget=0;this.effectiveSteer=0;}
    this.pedalAmounts.delete(source);return this.sources.delete(source);
  }
  clear() { this.sources.clear();this.pedalAmounts.clear();this.analogSource=null;this.steeringTarget=0;this.effectiveSteer=0; }
  // A 144px touch strip needs a little more normalized hysteresis to absorb
  // 1–2px finger jitter; keyboard and vehicle calibration stay unchanged.
  private quantize(){this.effectiveSteer=quantizeSteering(this.steeringTarget,this.effectiveSteer,STEERING_STEPS,this.analogSource===null?undefined:.035);}
  update(dt:number){
    if(this.analogSource!==null)return;
    const direction=Number(this.held('right'))-Number(this.held('left'));
    // Keyboard moves the same axis: 400ms to lock, 125ms maximum return time.
    if(direction){
      let remaining=dt;
      // Countersteer unloads the old lock as quickly as release, then builds the new lock.
      if(direction*this.steeringTarget<0){const unload=Math.min(remaining,Math.abs(this.steeringTarget)/8);this.steeringTarget+=direction*8*unload;remaining-=unload;}
      this.steeringTarget=Math.max(-1,Math.min(1,this.steeringTarget+direction*2.5*remaining));
    }
    else this.steeringTarget=(Math.sign(this.steeringTarget)*Math.max(0,Math.abs(this.steeringTarget)-8*dt))||0;
    this.quantize();
  }
  snapshot(): InputState {
    const values = [...this.sources.values()];
    return { gas: values.includes('gas'), brake: values.includes('brake'), steer: this.effectiveSteer };
  }
  pedal(control: 'gas'|'brake', analog: number) {
    let demand=analog;
    for (const [source, held] of this.sources) {
      if (held === control && !source.startsWith('pad:')) demand=Math.max(demand,this.pedalAmounts.get(source)??1);
    }
    return demand;
  }
  held(control: Control) { return [...this.sources.values()].includes(control); }
}

export class InputController extends InputLatch {
  readonly tilt:TiltSteering;
  private tiltDemand:number|null=null;
  get usingTilt(){return this.tiltDemand!==null&&this.tilt.status==='ready';}
  get cameraRoll(){return this.tiltDemand===null?0:this.tilt.cameraRoll;}
  override get arcadeAxis(){return this.tiltDemand===null?super.arcadeAxis:easyAxisForDemand(this.tiltDemand);}
  /** Freeze the visible race before clearing any held input on focus loss. */
  onFocusLoss?:()=>void;
  private buttons: HTMLElement[];
  private strip:HTMLElement|null;
  private pedalFaces:Partial<Record<'gas'|'brake',HTMLElement>>={};
  private touchPedals?:ReturnType<typeof bindTouchPedals>;
  private steeringPointer:number|null=null;
  private steeringMouse=false;
  private pedalMouse:number|null=null;
  private hasDrivingGamepad(){
    if(!document.hasFocus()||document.hidden)return false;
    try {
      return Array.from(navigator.getGamepads?.()??[]).some(p=>p?.connected&&p.mapping==='standard'
        &&(Math.abs(p.axes[0]??0)>.08 || [6,7,14,15].some(i=>!!p.buttons[i]?.pressed||(p.buttons[i]?.value??0)>.05)));
    }catch{return false;}
  }
  private releaseSteeringPointer(){
    const id=this.steeringPointer;
    if(id===null||!this.steeringMouse)return;
    this.steeringPointer=null;this.steeringMouse=false;
    this.release('steering:'+id);
    if(this.strip?.hasPointerCapture(id))this.strip.releasePointerCapture(id);
    this.strip?.classList.remove('pressed');
  }
  override setAnalog(source:string,value:number){
    this.tiltDemand=null;
    if(this.guardRacePointer&&source==='pad:axis'&&Math.abs(value)>.08)this.releaseSteeringPointer();
    super.setAnalog(source,value);
  }
  constructor(root: Document | HTMLElement = document, isDriving:()=>boolean=()=>true, signal?:AbortSignal, private readonly guardRacePointer=false) {
    super();
    this.tilt=new TiltSteering(signal);
    this.buttons = Array.from(root.querySelectorAll<HTMLElement>('[data-control]'));
    this.strip=root.querySelector<HTMLElement>('#steering-strip');
    for(const b of this.buttons){const c=b.dataset.control;if(c==='gas'||c==='brake')this.pedalFaces[c]=b;}
    const paint = () => {
      // The analog strip is also a held control: tint only while the pointer
      // or keyboard key is down, never while steering merely recenters.
      const heldSteering=this.steeringPointer!==null||this.held('left')||this.held('right');
      if(this.strip?.classList.contains('pressed')!==heldSteering)this.strip?.classList.toggle('pressed',heldSteering);
    };
    const editing=(target:EventTarget|null)=>target instanceof HTMLElement&&!!target.closest('input,textarea,select,button,a,[contenteditable], [role=button],[role=slider]');
    // A cleared hold must require a fresh press after a pause or feedback dialog.
    window.addEventListener('keydown', event => { const control = raceKeyControl(event.code); if (control&&isDriving()&&!event.isComposing&&!editing(event.target)) { event.preventDefault(); if(!event.repeat)this.press(`key:${event.code}`, control); paint(); } },{signal});
    window.addEventListener('keyup', event => { if(raceKeyControl(event.code)&&isDriving()&&!editing(event.target))event.preventDefault();this.release(`key:${event.code}`); paint(); },{signal});
    // Keep native menu protection inside the race surface only. A secondary pointer is never a race control.
    root.addEventListener('contextmenu',event=>{if(this.guardRacePointer&&isDriving())event.preventDefault();},{capture:true,signal});
    const pedals=root.querySelector<HTMLElement>('[data-touch-pedals]');
    root.addEventListener('pointerdown',event=>{
      const p=event as PointerEvent;
      const target=p.target;
      if(!this.guardRacePointer||!isDriving()||p.pointerType!=='mouse'||!(target instanceof Element)||!target.closest('#steering-strip,[data-touch-pedals]'))return;
      if(p.button!==0||this.hasDrivingGamepad()){p.preventDefault();p.stopPropagation();return;}
      if(pedals?.contains(target))this.pedalMouse=p.pointerId;
    },{capture:true,signal});
    for(const type of ['pointerup','pointercancel','lostpointercapture'] as const){
      root.addEventListener(type,event=>{if((event as PointerEvent).pointerId===this.pedalMouse)this.pedalMouse=null;},{capture:true,signal});
    }
    if(pedals)this.touchPedals=bindTouchPedals(pedals,(pedal,strength)=>{
      if(pedal)this.press('touch:pedal',pedal,strength);else this.release('touch:pedal');
      for(const c of ['gas','brake'] as const)this.pedal(c,0);
      paint();
    },isDriving,signal,this.tilt,()=>this.steeringPointer!==null);
    const strip=this.strip;
    if(strip){
      let origin=0,travel=54;
      const move=(event:PointerEvent)=>{
        if(event.pointerId!==this.steeringPointer)return;
        const raw=relativeTouchAxis(event.clientX-origin,travel);
        this.setAnalog(`steering:${event.pointerId}`,raw);this.paintSteering();
      };
      strip.addEventListener('pointerdown',event=>{
        if(this.tilt.active||!isDriving()||this.steeringPointer!==null||(this.guardRacePointer&&event.button!==0))return;
        event.preventDefault();const box=strip.getBoundingClientRect();origin=steeringPressOrigin(event.pointerType,event.clientX,box);travel=touchTravel(box.width);
        this.steeringPointer=event.pointerId;this.steeringMouse=event.pointerType==='mouse';strip.setPointerCapture(event.pointerId);move(event);paint();
      });
      strip.addEventListener('pointermove',move);
      const release=(event:PointerEvent)=>{if(event.pointerId!==this.steeringPointer)return;this.release(`steering:${event.pointerId}`);this.steeringPointer=null;this.steeringMouse=false;this.paintSteering();paint();};
      strip.addEventListener('pointerup',release);strip.addEventListener('pointercancel',release);strip.addEventListener('lostpointercapture',release);
      for(const name of ['contextmenu','selectstart','dragstart','touchstart'])strip.addEventListener(name,event=>event.preventDefault(),{passive:false});
    }
    const suspend=()=>{this.onFocusLoss?.();this.clear();};
    window.addEventListener('blur',suspend,{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();},{signal});
  }
  private paintSteering(){
    if(this.strip?.dataset.frozen!==undefined)return;
    const target=this.tiltDemand??this.steeringTarget,effective=this.tiltDemand??this.effectiveSteer;
    paintTouchSteer(this.strip,target);
    this.strip?.style.setProperty('--steer',String(target));this.strip?.style.setProperty('--effective-steer',String(effective));
    this.strip?.setAttribute('aria-valuenow',String(Math.round(target*100)));
    this.strip?.setAttribute('aria-valuetext',this.tiltDemand!==null?tiltPercent(target):this.effectiveSteer?`${this.effectiveSteer<0?'Left':'Right'} ${Math.abs(this.effectiveSteer)*STEERING_STEPS} of ${STEERING_STEPS}`:'Neutral');
  }
  private paintPedals(){
    for(const button of this.buttons)button.classList.toggle('pressed',this.held(button.dataset.control as Control));
  }
  override pedal(control:'gas'|'brake',analog:number){
    const value=super.pedal(control,analog);paintPedalDemand(this.pedalFaces[control],value);return value;
  }
  override press(source:string,control:Control,amount=1){
    const changed=super.press(source,control,amount);
    if(changed)this.paintPedals();
    return changed;
  }
  override release(source:string){
    const changed=super.release(source);
    if(changed)this.paintPedals();
    return changed;
  }
  override update(dt:number,speed?:number,lateral=0){
    if(this.guardRacePointer&&(this.steeringMouse||this.pedalMouse!==null)&&this.hasDrivingGamepad()){
      this.releaseSteeringPointer();
      if(this.pedalMouse!==null){this.pedalMouse=null;this.touchPedals?.clear();}
    }
    super.update(dt);
    this.tiltDemand=this.tilt.drive(this.tilt.active&&this.manualSteering,speed===undefined?0:dt,speed,lateral);
    this.paintSteering();
  }
  override clear() {
    this.tiltDemand=null;
    this.touchPedals?.clear();this.pedalMouse=null;
    const id=this.steeringPointer;this.steeringPointer=null;this.steeringMouse=false;
    if(id!==null&&this.strip?.hasPointerCapture(id))this.strip.releasePointerCapture(id);
    super.clear();for(const b of Object.values(this.pedalFaces))paintPedalDemand(b,0);this.paintSteering();this.buttons?.forEach(button => button.classList.remove('pressed'));this.strip?.classList.remove('pressed'); }
}
