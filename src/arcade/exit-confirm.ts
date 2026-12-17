import './exit-confirm.css';

let active:HTMLDialogElement|undefined;

export function exitPending(){return !!active;}

/** A single modal for pause, results and preview settings, including shadow-root stages.
 * Never clear a checkpoint or tear down the renderer until the second, explicit action. */
export function confirmExit(leave:()=>void){
 if(active)return;
 const dialog=document.createElement('dialog');
 dialog.id='exit-confirm';
 dialog.setAttribute('aria-labelledby','exit-title');
 dialog.setAttribute('aria-describedby','exit-note');
 dialog.innerHTML=`<h2 id="exit-title">回到主選單？</h2>
  <p id="exit-note">離開會失去本次進度。<br>再次進入時需要重新載入賽道。</p>
  <div><button id="exit-cancel" type="button" autofocus>取消</button>
  <button id="exit-accept" type="button">確認離開</button></div>`;
 const [cancel,accept]=Array.from(dialog.querySelectorAll('button'));
 const events=new AbortController();
 function close(confirmed=false){
  if(active!==dialog)return;
  events.abort();
  active=undefined;
  dialog.close();
  dialog.remove();
  if(confirmed)leave();
 }
 cancel.onclick=()=>close();
 accept.onclick=()=>close(true);
 dialog.oncancel=e=>{e.preventDefault();close();};
 window.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  e.stopImmediatePropagation();
  if(e.key==='Tab')return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.key==='Escape')close();
  else if(e.key==='Enter'||e.key===' ')exitAction('confirm');
  else if(e.key.startsWith('Arrow'))exitAction('move');
 },{capture:true,signal:events.signal});
 window.addEventListener('outrun:back-attempt',e=>{
  e.stopImmediatePropagation();close();
 },{capture:true,signal:events.signal});
 document.body.append(dialog);active=dialog;
 dialog.showModal();cancel.focus();
}

/** Consume all controller commands until the prompt has been dismissed. */
export function exitAction(action:string){
 if(!active)return false;
 const [cancel,accept]=Array.from(active.querySelectorAll('button'));
 const leaving=document.activeElement===accept;
 if(action==='back')cancel.click();
 else if(action==='confirm')(leaving?accept:cancel).click();
 else if(['move','up','down','left','right'].includes(action))(leaving?cancel:accept).focus();
 return true;
}
