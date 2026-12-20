import {tiltMessages,type TiltSteering} from './tilt-steering';

// Show one reminder only when a driver who has never steered starts drifting
// away from the road centre. Waiting at the grid and long straights do not count.
export class TiltLesson{
 private elapsed=0;
 private drifting=0;
 private learned=false;
 private reminded=false;
 private remaining=2.4;
 reset(){
  this.elapsed=this.drifting=0;
  this.learned=this.reminded=false;
  this.remaining=2.4;
 }
 step(dt:number,speed:number,lateral:number,manual:boolean,demand:number){
  this.elapsed+=dt;
  this.remaining=Math.max(0,this.remaining-dt);
  if(manual||Math.abs(demand)>=.1)this.learned=true;
  if(manual||this.learned&&this.reminded)this.remaining=0;
  if(!this.learned&&!this.reminded&&this.elapsed>3){
   this.drifting=speed>7&&Math.abs(lateral)>3.5?this.drifting+dt:0;
   if(this.drifting>=.4){
    this.reminded=true;
    this.remaining=2;
   }
  }
  return this.remaining>0;
 }
}

const grip=`<path d="M23 60l5-6-6-10-2-13q0-5 5-4l4 8 6-5q5-3 7 1 2 3-3 8l-4 5 3 7-5 12"/>
 <path fill="none" d="M22 41l5 1m-4 4 5 1m-2 4 4 1"/>`;

export const tiltGripIcon=`<svg viewBox="0 0 140 76" aria-hidden="true" fill="none" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">
  <path stroke="#ffdc64" d="M46 12Q29 10 14 23l2-9m-2 9 10-1m70-10q17-2 32 11l-2-9m2 9-10-1"/>
  <g class="tilt-grip" fill="#10283e" stroke="#fff6dc">
   <rect x="28" y="19" width="84" height="36" rx="6" stroke="#89ffde"/>
   <path stroke="#89ffde" fill="none" d="M65 28l-10 18m20-18 10 18M70 30v3m0 6v5"/>
   ${grip}<g transform="translate(140 0) scale(-1 1)">${grip}</g>
  </g>
 </svg>`;

export function mountTiltGuide(group:HTMLElement,tilt:TiltSteering,release:()=>void,held:()=>boolean){
 const controls=group.closest<HTMLElement>('#touch')!;
 const bar=controls.querySelector<HTMLElement>('#phoneSteer,.steering')!;
 const hint=document.createElement('div');
 hint.className='tilt-guide';hint.hidden=true;
 hint.innerHTML=`${tiltGripIcon}<div>雙手橫握<strong>左右傾斜轉向</strong></div>`;
 const notice=document.createElement('div');
 notice.className='tilt-signal';notice.hidden=true;
 notice.setAttribute('role','status');
 controls.append(notice,hint);
 const lesson=new TiltLesson();
 let ready=false;
 const show=(visible:boolean)=>{if(hint.hidden===visible)hint.hidden=!visible;};
 const guide={
  held,
  sync(){
   const active=tilt.active;
   if(controls.hasAttribute('data-tilt')!==active){
    release();
    controls.toggleAttribute('data-tilt',active);
    bar.inert=active;
    show(active);
   }
   const unavailable=active&&tilt.status!=='ready'&&tilt.status!=='waiting';
   notice.hidden=!unavailable;
   notice.textContent=unavailable?tiltMessages[tilt.status]:'';
  },
  grid(value:boolean){
   ready=value;
   if(value){lesson.reset();show(tilt.active);}
  },
  drive(dt:number,speed:number,lateral:number,manual:boolean,demand:number){
   if(!ready&&dt>0)show(lesson.step(dt,speed,lateral,manual,demand));
  },
 };
 tilt.guide=guide;
 guide.sync();
}
