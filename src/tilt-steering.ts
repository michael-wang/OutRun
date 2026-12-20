export const tiltPercent=(demand:number)=>(demand<0?'左 ':demand>0?'右 ':'')+Math.abs(demand*100).toFixed(1)+'%';

export const CURVE_VERSION='T1';
const storageKey='outrun.tilt.'+CURVE_VERSION;
export const initialAngles=[3,6,10,16,25] as const;
export const initialSmoothing=25;
export const staleMs=700;
export const projectionLimit=.18;
export const initialLeveling=75;
export const viewSmoothingMs=30;
const radians=Math.PI/180;
type Settings={enabled:boolean;angles:number[];smoothing:number;center:number|null;leveling:number};
const defaults=():Settings=>({enabled:false,angles:[...initialAngles],smoothing:initialSmoothing,center:null,leveling:initialLeveling});

export function parseTiltSettings(json:string|null):Settings{
 try{
  const s=JSON.parse(json??'null');
  if(s&&typeof s.enabled==='boolean'&&Array.isArray(s.angles)&&s.angles.length===5&&
   s.angles.every((n:number,i:number)=>Number.isInteger(n*2)&&Number.isFinite(n)&&n>=0&&n<=45&&(!i||n>s.angles[i-1]))&&
   Number.isInteger(s.smoothing)&&s.smoothing>=0&&s.smoothing<=100&&s.smoothing%5===0&&
   (s.center===null||Number.isFinite(s.center)&&Math.abs(s.center)<=45)){
    // First-generation T1 profiles have no camera setting.
    const leveling=Number.isInteger(s.leveling)&&s.leveling>=0&&s.leveling<=100?s.leveling:initialLeveling;
    return {enabled:s.enabled,angles:s.angles,smoothing:s.smoothing,center:s.center,leveling};
  }
 }catch{/* Fall back to touch for corrupt data. */}
 return defaults();
}

export function setAngle(angles:number[],i:number,degrees:number){
 const min=i===0?0:angles[i-1]+.5,max=i===4?45:angles[i+1]-.5;
 angles[i]=Math.min(max,Math.max(min,Math.round(degrees*2)/2));
}

export function tiltDemand(angle:number,angles:readonly number[]){
 const a=Math.abs(angle);
 if(a<=angles[0])return 0;
 for(let i=1;i<angles.length;i++){
  if(a<=angles[i])return Math.sign(angle)*.25*(i-1+(a-angles[i-1])/(angles[i]-angles[i-1]));
 }
 return Math.sign(angle);
}

// Project Earth's up vector onto the screen, independent of compass heading.
// Clockwise wheel rotation (right edge down) is positive in either landscape.
export function screenRoll(beta:number,gamma:number,orientation:number){
 const x=-Math.cos(beta*radians)*Math.sin(gamma*radians),y=Math.sin(beta*radians);
 const c=Math.cos(orientation*radians),s=Math.sin(orientation*radians);
 if(Math.hypot(x,y)<projectionLimit)return null; // Flat on a table has no stable wheel axis.
 return Math.atan2(y*s-x*c,x*s+y*c)/radians;
}

// Orientation events may stop at a steady angle. Accept a fresh gravity sample
// only as confirmation of the same pose, never as a second steering source.
export function gravityConfirms(roll:number,orientation:number,x:number,y:number){
 const length=Math.hypot(x,y);
 if(length<projectionLimit*9.81||length>11)return false;
 const a=(orientation-roll)*radians;
 return Math.abs(x*Math.cos(a)-y*Math.sin(a))<=length*Math.sin(1*radians);
}

export function filterTilt(previous:number,angle:number,dtMs:number,smoothing:number,dead:number){
 if(Math.abs(angle)<=dead)return 0;
 if(!smoothing||previous*angle<0)return angle;
 const value=angle+(previous-angle)*Math.exp(-dtMs/smoothing);
 return Math.abs(angle-value)<.001?angle:value;
}

// Smooth sub-degree noise only. Never hold the view behind a fast wheel
// movement, or apply a steering dead zone to the horizon.
function filterView(previous:number,angle:number,dtMs:number){
 const delta=previous-angle;
 if(Math.abs(delta)>=1)return angle;
 const residual=delta*Math.exp(-dtMs/viewSmoothingMs);
 return Math.abs(residual)<.001?angle:angle+residual;
}

type OrientationAPI=typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>};
const permissionKey='outrun.tilt.permission';
function mobileSensor(){
 return window.isSecureContext&&!!window.DeviceOrientationEvent&&window.matchMedia?.('(pointer: coarse)').matches;
}
// Ask on the menu gesture, before loading a route. A grant allows a probe,
// never a mode switch by itself. The same-origin Homeward frame shares it.
export async function prepareTiltPermission(){
 const api=window.DeviceOrientationEvent as OrientationAPI|undefined;
 if(!mobileSensor()||!api?.requestPermission)return;
 try{
  const saved=localStorage.getItem(storageKey);
  if(saved&&!parseTiltSettings(saved).enabled||sessionStorage.getItem(permissionKey))return;
  const result=await api.requestPermission();
  sessionStorage.setItem(permissionKey,result==='granted'?'granted':'denied');
 }catch{/* Touch stays available, including when permission needs a new gesture. */}
}
const orientationAngle=()=>screen.orientation?.angle??Number(window.orientation??0);
type Status='touch'|'permission'|'waiting'|'ready'|'lost'|'flat'|'horizontal'|'center'|'secure'|'unsupported'|'denied';
export const tiltMessages:Record<Status,string>={
 touch:'橫握手機，按「傾斜轉向」啟用',permission:'請允許動作與方向感測器',
 waiting:'保持自然握姿，等候感測器',ready:'左右轉動手機即可試舵',
 lost:'訊號中斷，暫用觸控。請檢查感測器權限',
 flat:'請稍微立起手機，暫用觸控',horizontal:'請橫握手機，暫用觸控',
 center:'請回正或按「設為正中」',secure:'請使用 HTTPS 或本機安全網址',
 unsupported:'裝置未支援方向感測器，使用觸控',denied:'未取得權限，請在網站設定允許動作感測器',
};

/** One sensor subscription per active race document, including the Homeward frame. */
export class TiltSteering{
 readonly settings:Settings;
 private state:Status='touch';
 private probing=false;
 guide?:{
  held:()=>boolean;
  activate:(active:boolean)=>void;
  grid:(ready:boolean)=>void;
  drive:(dt:number,speed:number,lateral:number,manual:boolean,demand:number)=>void;
 };
 get active(){return this.state==='ready';}
 get status(){return this.state;}
 private set status(next:Status){
  const wasActive=this.active;
  this.state=next;
  if(wasActive!==this.active)this.guide?.activate(this.active);
 }
 saved=true;
 angle:number|null=null;
 filtered=0;
 private viewAngle=0;
 private roll:number|null=null;
 private last=0;
 private filterTime=0;
 private orientation=0;
 private requireCenter=false;
 private generation=0;
 private listening=false;
 private readonly signal?:AbortSignal;
 private readonly onMotion=(event:DeviceMotionEvent)=>{
  if(document.hidden||this.roll===null||this.orientation!==orientationAngle()||innerWidth<innerHeight)return;
  const g=event.accelerationIncludingGravity;
  if(!g||g.x===null||g.y===null)return;
  const now=performance.now();
  if(now-this.last<=staleMs&&gravityConfirms(this.roll,this.orientation,g.x,g.y)){
   this.last=now;
   if(this.status==='waiting')this.accept(this.roll,now);
  }
 };
 private readonly onOrientation=(event:DeviceOrientationEvent)=>{
  if(document.hidden||!this.listening)return;
  const {beta,gamma}=event,rotation=orientationAngle(),now=performance.now();
  if(rotation!==this.orientation){this.invalidate('waiting');this.orientation=rotation;}
  if(innerWidth<innerHeight){this.invalidate('horizontal');return;}
  if(beta===null||gamma===null||!Number.isFinite(beta)||!Number.isFinite(gamma)){
   this.invalidate('lost');return;
  }
  const roll=screenRoll(beta,gamma,rotation);
  if(roll===null){this.invalidate('flat');return;}
  if(now-this.last>staleMs&&this.roll!==null)this.invalidate('lost');
  // A single orientation event is insufficient for automatic selection.
  // A second event or matching live gravity also works on a stationary phone.
  const first=this.roll===null;
  this.last=now;this.roll=roll;
  if(first&&(this.probing||this.status==='lost')){this.status='waiting';return;}
  this.accept(roll,now);
 };
 private accept(roll:number,now:number){
  // During detection/recovery let the driver finish any touch input first.
  if(!this.active&&this.guide?.held()){this.status='waiting';return;}
  if(this.probing){
   if(Math.abs(roll)>45)return;
   this.probing=false;this.settings.enabled=true;
  }
  if(this.settings.center===null&&Math.abs(roll)<=45){this.center();return;}
  const relative=roll-(this.settings.center??0);
  this.angle=Math.abs(relative)<1e-9?0:relative;
  if(this.settings.center===null||this.requireCenter&&Math.abs(this.angle)>Math.max(.1,this.settings.angles[0])){
   this.status='center';return;
  }
  if(this.requireCenter){this.viewAngle=this.angle;this.filtered=0;this.filterTime=now;this.requireCenter=false;}
  else this.advanceFilter(now);
  this.status='ready';
 }
 constructor(signal?:AbortSignal){
  this.signal=signal;
  try{
   const saved=localStorage.getItem(storageKey);
   this.settings=parseTiltSettings(saved);
   if(mobileSensor()){
    const api=window.DeviceOrientationEvent as OrientationAPI;
    const granted=!api.requestPermission||sessionStorage.getItem(permissionKey)==='granted';
    this.probing=!saved&&granted;
    if(!granted&&this.settings.enabled){this.settings.enabled=false;this.status='denied';}
   }
  }
  catch{this.settings=defaults();this.saved=false;}
  signal?.addEventListener('abort',()=>this.stop(),{once:true});
  if(this.settings.enabled||this.probing)this.start();
 }
 private store(){
  try{localStorage.setItem(storageKey,JSON.stringify(this.settings));this.saved=true;}
  catch{this.saved=false;}
 }
 private invalidate(status:Status){
  this.requireCenter=true;
  this.roll=this.angle=null;this.filtered=this.viewAngle=0;this.status=status;
 }
 private readonly resetSample=()=>{
  this.invalidate('waiting');this.last=performance.now();
  // Re-subscribe after foregrounding so a stationary phone gets an initial reading.
  if(this.listening){
   window.removeEventListener('deviceorientation',this.onOrientation);
   if(!document.hidden)window.addEventListener('deviceorientation',this.onOrientation);
  }
 };
 private stop(){
  this.generation++;this.listening=this.probing=false;
  window.removeEventListener('deviceorientation',this.onOrientation);
  window.removeEventListener('devicemotion',this.onMotion);
  window.removeEventListener('orientationchange',this.resetSample);
  screen.orientation?.removeEventListener?.('change',this.resetSample);
  document.removeEventListener('visibilitychange',this.resetSample);
  this.invalidate('touch');
 }
 private start(){
  if(!window.isSecureContext){this.status='secure';return;}
  if(!window.DeviceOrientationEvent){this.status='unsupported';return;}
  this.resetSample();this.orientation=orientationAngle();this.listening=true;
  window.addEventListener('deviceorientation',this.onOrientation);
  window.addEventListener('devicemotion',this.onMotion);
  window.addEventListener('orientationchange',this.resetSample);
  screen.orientation?.addEventListener?.('change',this.resetSample);
  document.addEventListener('visibilitychange',this.resetSample);
 }
 async select(enabled:boolean){
  this.stop();
  const generation=this.generation;
  this.settings.enabled=false;
  if(!enabled){this.store();return;}
  const api=window.DeviceOrientationEvent as OrientationAPI|undefined;
  if(window.isSecureContext&&api?.requestPermission){
   this.status='permission';
   let granted=false;
   try{granted=await api.requestPermission()==='granted';}catch{/* Settings may block the prompt. */}
   if(generation!==this.generation||this.signal?.aborted)return;
   try{sessionStorage.setItem(permissionKey,granted?'granted':'denied');}catch{/* Session storage is optional. */}
   if(!granted){this.status='denied';this.store();return;}
  }
  this.start();this.settings.enabled=this.listening;this.store();
 }
 get canCenter(){return !this.probing&&this.roll!==null&&Math.abs(this.roll)<=45;}
 center(){
  if(this.roll===null||!this.canCenter)return;
  this.settings.center=Math.round(this.roll*10)/10;
  this.angle=this.filtered=this.viewAngle=0;this.filterTime=performance.now();
  this.requireCenter=false;this.status='ready';this.store();
 }
 adjust(i:number,value:number){
  if(!Number.isFinite(value))return;
  if(i===5)this.settings.smoothing=Math.max(0,Math.min(100,Math.round(value/5)*5));
  else setAngle(this.settings.angles,i,value);
  this.filtered=this.angle??0;this.store();
 }
 setLeveling(value:number){
  if(!Number.isFinite(value))return;
  this.settings.leveling=Math.max(0,Math.min(100,Math.round(value)));this.store();
 }
 get cameraRoll(){
  // Rendering can continue during a streaming hold without another drive().
  if(this.status!=='ready'||!this.settings.leveling||performance.now()-this.last>staleMs)return 0;
  return -this.viewAngle*radians*this.settings.leveling/100;
 }
 reset(){
  this.settings.leveling=initialLeveling;
  this.settings.angles=[...initialAngles];this.settings.smoothing=initialSmoothing;
  this.filtered=this.angle??0;this.store();
 }
 get demand(){return this.status==='ready'?tiltDemand(this.filtered,this.settings.angles):0;}
 private advanceFilter(now:number){
  if(this.angle===null)return;
  this.viewAngle=filterView(this.viewAngle,this.angle,now-this.filterTime);
  this.filtered=filterTilt(this.filtered,this.angle,now-this.filterTime,this.settings.smoothing,this.settings.angles[0]);
  this.filterTime=now;
 }
 refresh(){
  if(!this.listening)return;
  const now=performance.now();
  if((this.roll!==null||this.status==='waiting')&&now-this.last>staleMs)this.invalidate('lost');
  // Some browsers report changes only. Settle towards the last fresh reading
  // with the same clock as the sensor, including during a pause.
  else if(this.status==='ready')this.advanceFilter(now);
 }
 // Manual steering wins even while the phone is tilted. A missing sample never holds lock.
 drive(strip:HTMLElement|null,manual:boolean,dt=0,speed=0,lateral=0){
  this.refresh();
  const fallback=this.settings.enabled&&this.status!=='ready';
  if(strip&&strip.dataset.frozen===undefined){
   const message=fallback?(this.status==='center'?'請先回正':'暫用觸控'):undefined;
   if(strip.dataset.tiltFallback!==message){
    if(message)strip.dataset.tiltFallback=message;else delete strip.dataset.tiltFallback;
   }
  }
  if(!this.active)return null;
  const demand=this.demand;
  this.guide?.drive(dt,speed,lateral,manual,demand);
  return manual?null:demand;
 }
}
