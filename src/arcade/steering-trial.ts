import {selectTrial,trialCode,trialCodes,type TrialCode} from './heading-assist';
import styles from './steering-trial.css?inline';

const key='outrun.steering-trial.v1';
// Homeward has its own module graph. The host readout keeps the tab's
// current letter available even if session storage is disabled.
function readout(){
 return (window.frameElement?.ownerDocument??document).getElementById('steering-letter');
}
function restore(){
 let saved=readout()?.dataset.code;
 try{saved??=sessionStorage.getItem(key)??undefined;}catch{/* Storage is optional. */}
 const code=trialCodes.find(c=>c===saved);
 if(code)selectTrial(code);
}
function showCode(){
 const tag=readout();
 if(tag){
  tag.dataset.code=trialCode;
  tag.textContent='盲測 '+trialCode;
 }
}
export function mountTrialReadout(version:HTMLElement){
 restore();
 const tag=document.createElement('strong');
 tag.id='steering-letter';
 tag.style.cssText='color:#ffdf6a;font:900 12px/1 system-ui';
 version.before(tag);
 showCode();
}

export function mountSteeringTrial(resume:HTMLButtonElement){
 restore();
 const group=document.createElement('div'),style=document.createElement('style');
 group.id='tp-candidates';
 group.setAttribute('role','group');
 group.setAttribute('aria-label','操控盲測');
 style.textContent=styles;
 group.innerHTML='<span>盲測</span>';
 const buttons=trialCodes.map((code:TrialCode)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=code;
  button.onclick=()=>{
   selectTrial(code);
   try{sessionStorage.setItem(key,code);}catch{/* See restore(). */}
   showCode();
   update();
   resume.focus({preventScroll:true});
  };
  button.onkeydown=e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
   e.preventDefault();
   e.stopPropagation();
   const i=buttons.indexOf(button)+(e.key==='ArrowLeft'?-1:1);
   buttons[(i+buttons.length)%buttons.length].focus();
  };
  group.append(button);
  return button;
 });
 function update(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(trialCode===trialCodes[i])));
 }
 update();
 resume.after(style,group);
}
