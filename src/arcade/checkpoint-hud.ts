import {touring} from '../touring';
import {advanceCheckpoints,type Clock,type Crossing} from './race-rules.mjs';

/** Advance timing exactly once and deliver the shared HUD and audio feedback for a gate. */
export function stepPresentedCheckpoint(
 hud: Pick<ReturnType<typeof mountCheckpointHud>,'show'>,
 cue: (bonus:boolean)=>void,
 clock:Clock,from:number,to:number,begin:number,end:number,rivals:Parameters<typeof advanceCheckpoints>[5]
){
 const previousDeadline=clock.deadline;
 const event=advanceCheckpoints(clock,from,to,begin,end,rivals,touring);
 if(event?.kind==='gate'){
  if(!touring)hud.show(event,previousDeadline,clock.deadline);
  cue(event.bonus>0);
 }
 return event;
}

export function checkpointAward(crossing:Crossing,previousDeadline:number,deadline:number){
 return {gate:crossing.gate,seconds:Math.round((deadline-previousDeadline-crossing.bonus)*10)/10,bonus:crossing.bonus};
}
const secondsLabel=(seconds:number)=>(seconds>0?'+':seconds<0?'−':'')+Math.abs(seconds)+' s';
const feedbackDuration=2.6;

/** All racing stages present the same rules clock. No independent countdown or award logic. */
export function mountCheckpointHud(root:HTMLElement,{practice=false,untimed=touring}:{practice?:boolean;untimed?:boolean}={}){
 root.classList.add('checkpoint-hud');
 root.setAttribute('aria-label',untimed?'自由試駕進度':practice?'試駕計時':'檢查點倒數');
 root.innerHTML=`
  <div class="cp-panel">
   <div class="cp-target"><span data-cp-target>檢查點</span><span class="cp-time-delta" data-cp-delta role="status" aria-atomic="true" hidden></span></div>
   <div class="cp-meter" role="progressbar" aria-label="檢查點進度" aria-valuenow="0"><i></i></div>
   <div class="cp-clock"${untimed?' hidden':''}>
    <svg class="cp-stopwatch" aria-hidden="true" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
     <path d="M9.5 2h5M12 2v3m7 2 1.5-1.5"/>
     <circle cx="12" cy="14.5" r="9" fill="#0d2134" fill-opacity=".78"/>
     <path d="M12 14.5V8.8a5.7 5.7 0 0 1 5.7 5.7Z" stroke="none" fill="currentColor" opacity=".55"/>
     <path d="m12 14.5 3.5-3.5"/>
    </svg>
    <b class="cp-time" role="timer" aria-label="${practice?'試駕用時':'剩餘秒數'}" data-cp-time>00<span>.0</span></b>
   </div>
  </div>
  <div class="cp-feed" role="status" aria-atomic="true">
   <div class="cp-card cp-pass" data-cp-pass hidden><i aria-hidden="true"></i><span>檢查點 <small data-cp-cleared></small></span><b data-cp-adjust></b></div>
   <div class="cp-card cp-rival" data-cp-rival hidden><i aria-hidden="true"></i><span>RIVAL BONUS <small>領先獎勵</small></span><b data-cp-bonus></b></div>
  </div>`;
 const find=(key:string)=>root.querySelector<HTMLElement>('[data-cp-'+key+']')!;
 const time=find('time'),fraction=time.querySelector('span')!,whole=time.firstChild!;
 const meter=root.querySelector<HTMLElement>('.cp-meter')!,fill=meter.querySelector('i')!;
 const pass=find('pass'),rival=find('rival');
 const cleared=find('cleared'),adjust=find('adjust'),bonus=find('bonus'),delta=find('delta');
 let showUntil=-Infinity,overtakeUntil=-Infinity,lastTime=-1,lastProgress=-1,lastGate=-1;
 let gateChange=0;
 function put(el:HTMLElement,value:string){if(el.textContent!==value)el.textContent=value;}
 function updateTarget(gates:readonly {at:number}[],next:number,traveled:number,start:number){
  const end=gates[next]?.at??gates.at(-1)?.at??start,from=Math.max(start,gates[next-1]?.at??start);
  if(next!==lastGate){
   lastGate=next;
   meter.setAttribute('aria-label',next>=gates.length-1?'終點進度':'檢查點 '+(next+1)+' / '+(gates.length-1));
  }
  const progress=Math.round(100*Math.min(1,Math.max(0,(traveled-from)/Math.max(1,end-from))));
  if(progress!==lastProgress){
   lastProgress=progress;fill.style.transform='scaleX('+(progress/100)+')';
   meter.setAttribute('aria-valuenow',String(progress));
  }
 }
 function showGateDelta(){
  const change=gateChange;
  put(delta,(change>0?'+':change<0?'\u2212':'')+Math.abs(change).toFixed(1)+'s');
  delta.hidden=change===0;
  if(change===0)delete root.dataset.award; else root.dataset.award=change>0?'gain':'loss';
 }
 function dismiss(){
  pass.hidden=rival.hidden=delta.hidden=true;delete root.dataset.award;
  showUntil=overtakeUntil=-Infinity;
 }
 return {
  updateTarget,
  reset(){dismiss();delete root.dataset.urgency;lastTime=lastProgress=lastGate=-1;},
  showOvertake(seconds:number,elapsed:number){
   if(untimed||practice)return;
   put(rival.querySelector('small')!,'超車獎勵');
   put(bonus,secondsLabel(seconds));rival.hidden=false;
   put(delta,'RIVAL +'+seconds+'s');delta.hidden=false;root.dataset.award='gain';
   overtakeUntil=elapsed+feedbackDuration;
  },
  show(crossing:Crossing,previousDeadline:number,deadline:number){
   if(crossing.kind!=='gate'||practice)return;
   const award=checkpointAward(crossing,previousDeadline,deadline);
   put(cleared,'CP '+String(award.gate).padStart(2,'0'));
   put(adjust,secondsLabel(award.seconds));pass.hidden=false;
   gateChange=Math.round((deadline-previousDeadline)*10)/10;
   if(crossing.time>=overtakeUntil){
    put(bonus,secondsLabel(award.bonus));rival.hidden=award.bonus===0;
    showGateDelta();
   }
   showUntil=crossing.time+feedbackDuration;
  },
  update(clock:Clock,elapsed:number,distanceTraveled:number,start:number){
   if(untimed){updateTarget(clock.gates,clock.next,distanceTraveled,start);return;}
   const remaining=Math.max(0,clock.deadline-elapsed),value=practice?elapsed:remaining;
   const urgency=practice||clock.outcome!=='racing'||remaining>8?'normal':remaining>4?'warning':'critical';
   if(root.dataset.urgency!==urgency)root.dataset.urgency=urgency;
   const tenths=practice?Math.floor(value*10):Math.ceil(value*10);
   if(tenths!==lastTime){
    lastTime=tenths;whole.nodeValue=String(Math.floor(tenths/10)).padStart(2,'0');fraction.textContent='.'+(tenths%10);
   }
   updateTarget(clock.gates,clock.next,distanceTraveled,start);
   if(elapsed>=showUntil&&elapsed>=overtakeUntil){
    if(!pass.hidden||!rival.hidden)dismiss();
   }else if(elapsed>=showUntil){if(!pass.hidden)pass.hidden=true;}
   else if(overtakeUntil!==-Infinity&&elapsed>=overtakeUntil){
    overtakeUntil=-Infinity;rival.hidden=true;showGateDelta();
   }
  }
 };
}
