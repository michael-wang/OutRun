import {steeringTrial} from './arcade/heading-assist';
import {mountSteeringTrial} from './arcade/steering-trial';
import './trip-pause-dock.css';
import {musicLab,type PauseAudio} from './arcade/pause-audio';
import {mountMusicPanel} from './arcade/music-panel';
import {tiltGripIcon} from './tilt-guide';
import {steeringFace} from './driving-control-faces';
import {mountTiltPanel} from './tilt-panel';
import {staleMs,tiltMessages,tiltUnavailable,type TiltSteering} from './tilt-steering';
import {photoFolderSettings} from './photo-storage';
import {playStats} from './play-stats';
import {photoButtonIndex} from './pad-menu-navigation';
import type {RacingStage} from './racing-stages';
import {mountVolume,volumeRow} from './arcade/volume';
import {COAST_SHADOW_TECHNIQUES,coastShadowTechniqueSnapshot,type CoastShadowTechnique} from './coast-shadow-techniques';

export type DrivingDevice='keyboard'|'gamepad'|'touch';
type Page='primary'|'finish'|'guide'|'confirm'|'stations'|'tilt'|'tilt-help'|'overview'|'music';

const tiltHelp={
 secure:'這個 HTTP 網址無法讀取手機傾角。\n請改用 HTTPS 網址或已安裝的離線版。',
 unsupported:'目前的裝置或瀏覽器不支援方向感測器。\n請換用支援此功能的手機或瀏覽器。',
 denied:'未取得感測器權限。\n請在網站設定中允許使用動作感測器後重試。',
 lost:'尚未收到手機的傾斜訊號。\n請確認已允許瀏覽器使用動作感測器。',
};

function instructions(device:DrivingDevice,holdReset:boolean,tilt:boolean){
 if(device==='touch'&&tilt)return [
  ['轉向','雙手橫握，左右傾斜手機'],['加速','按住上箭頭'],['煞車','按住下箭頭，煞車優先'],['滑行','放開兩側踏板'],['對調','暫停時可交換左右踏板'],['暫停','點右上角暫停鍵'],['截圖','點右上角相機圖示'],
 ];
 if(device==='touch')return [
  ['轉向','按住方向條左右滑動'],['加速','按住上方踏板'],['煞車','按住下方踏板'],['滑行','放開踏板或滑到中間'],['暫停','點右上角暫停鍵'],['截圖','點右上角相機圖示'],
 ];
 if(device==='gamepad'){
  const pads=Array.from(navigator.getGamepads?.()??[]).filter(p=>p?.connected&&p.mapping==='standard');
  const pad=pads.find(p=>p?.buttons.some(b=>b.pressed))??pads[0];
  const xbox=/xbox|xinput|045e/i.test(pad?.id??'');
  return [
   ['轉向','左搖桿 ／ 方向鍵'],['加速',xbox?'RT':'R2'],['煞車',xbox?'LT':'L2'],['環視','右搖桿左右轉動'],
   ['回到追車視角',(holdReset?'長按':'按下')+(xbox?'右搖桿':' R3')+(holdReset?'半秒':'')],['截圖',photoButtonIndex(pad?.buttons.length??0)===17?'按下觸控板':xbox?'按下左搖桿':'L3'],['暫停',xbox?'MENU':'OPTIONS'],['確認 ／ 返回',xbox?'A ／ B':'✕ ／ ○'],
  ];
 }
 return [
  ['轉向','A D　／　← →'],['加速','W　↑　空白鍵'],['煞車','S　↓　Enter'],['截圖','F8'],['暫停','P　／　Esc'],['重新開始','R　再確認'],['確認 ／ 返回','Enter　／　Esc'],
 ];
}
export interface TripPauseActions {
 tilt:TiltSteering;
 practice?:{route:RacingStage['id'];current:()=>number;jump:(at:number,full:boolean)=>void};
 startFpsTest?:()=>void;
 swap:HTMLInputElement;
 resume():void;restart():void;exitToMenu():void;
 sound?():void;
 input:()=>DrivingDevice;
 trial?:{holdReset:boolean;retry:HTMLElement;checkpoint:()=>boolean;restartLabel:()=>string;retryFromCheckpoint:()=>void};
 music?:{mix:PauseAudio;level:number;change(value:number):void};
 sfx?:{level:number;change(value:number):void};
}
export interface TripShadowAudit {onChange(technique:CoastShadowTechnique,enabled:boolean):void}
export class TripPauseDock {
 readonly element:HTMLElement;
 readonly resumeButton:HTMLButtonElement;
 readonly controlsButton:HTMLButtonElement;
 private readonly title:HTMLElement;
 private refreshStats?:()=>void;
 private page:Page='primary';
 private readonly showMusic?:(visible:boolean)=>void;
 private readonly showTilt:(page:Page)=>void;
 private tiltWait?:number;
 private refreshSteering?:()=>void;
 private muted=false;
 private device?:DrivingDevice;
 private pending?:()=>void;
 private origin?:HTMLElement;
 constructor(root:HTMLElement|ShadowRoot,private actions:TripPauseActions,shadowAudit?:TripShadowAudit){
  const element=document.createElement('aside');this.element=element;
  element.id='trip-pause-dock';element.hidden=true;element.setAttribute('aria-label','暫停操作');
  const phone=matchMedia('(pointer:coarse)').matches;
  const shadowMarkup=shadowAudit?
   `<details id="tp-shadow-audit">
    <summary>陰影技術／成本測試 ▸</summary>
    <small>勾選＝啟用這套技術。預期成本是待驗證假設；物件仍全部顯示。</small>
    <div class="tp-shadow-options">
     ${COAST_SHADOW_TECHNIQUES.map(tech=>`<label class="tp-shadow-tech"><input type="checkbox" data-shadow-technique="${tech.id}" ${coastShadowTechniqueSnapshot()[tech.id]?'checked':''}><span><strong>${tech.label}</strong><small>${tech.cost} · 預期：${tech.expected}</small></span></label>`).join('')}
    </div>
    <button id="tp-shadow-reset" type="button">全部開啟</button>
   </details>`:'';
  element.innerHTML=`<div class="tp-heading"><h2 class="tp-title">暫停</h2><span class="tp-status">PAUSE</span></div>
   <div class="tp-list" id="tp-primary">
     <button id="tp-resume" type="button">繼續</button>
     <button id="tp-end" type="button" aria-controls="tp-finish">結束</button>
     <div class="tp-steering" role="group" aria-label="操控">
       ${phone?`<button id="tp-steering" type="button" role="switch" aria-label="傾斜轉向">
         ${tiltGripIcon}${steeringFace}<i aria-hidden="true"></i>
       </button>`:
        '<button id="tp-help" type="button" aria-controls="tp-guide">操控</button>'}
       <button id="tp-swap" type="button" aria-label="左右對調" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h17l-5-5M21 16H4l5 5"/></svg>對調
       </button>
       ${phone?`<button id="tp-tilt" type="button" aria-label="傾斜調校" aria-controls="tp-tilt-panel">
        <svg viewBox="0 0 24 24" aria-hidden="true">
         <path d="M3 5h5m4 0h9M3 12h11m4 0h3M3 19h2m4 0h12"/>
         <circle cx="10" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="7" cy="19" r="2"/>
        </svg>調校
       </button>
       <small role="status" hidden></small>`:''}
     </div>
     ${actions.music?volumeRow('tp-music','音樂'):''}
     ${actions.sfx?volumeRow('tp-sfx',actions.music?'音效':'音量'):''}
     ${shadowMarkup}${actions.startFpsTest?'<button id="tp-fps-test" type="button">開始標準 FPS 測試 · 10＋20 秒</button>':''}
   </div>
   <div class="tp-list" id="tp-finish" hidden>
     <button id="tp-restart" type="button">重頭開始</button>
     <button id="tp-exit" type="button">回主選單</button>
     <button id="tp-end-back" type="button">返回</button>
   </div>
   <div class="tp-list" id="tp-confirm" hidden>
     <p id="tp-loss"></p>
     <button id="tp-cancel" type="button">取消</button>
     <button id="tp-accept" type="button" aria-describedby="tp-loss">確認重新開始</button>
   </div>
   <div class="tp-list" id="tp-tilt-help" hidden>
     <p id="tp-tilt-reason"></p>
     <p id="tp-tilt-tip"></p>
     <button type="button" id="tp-tilt-help-back" aria-describedby="tp-tilt-reason tp-tilt-tip">返回</button>
     <button type="button" id="tp-tilt-help-settings">查看調校</button>
     <button type="button" id="tp-tilt-help-touch">改用方向條</button>
   </div>
   <div class="tp-list" id="tp-guide" hidden>
    <dl></dl>
    <button id="tp-help-back" type="button">返回</button>
   </div>`;
  root.append(element);
  if(!phone)photoFolderSettings(element.querySelector<HTMLElement>('#tp-guide')!);
  const button=(id:string)=>element.querySelector<HTMLButtonElement>('#'+id)!;
  if(playStats.endpoint){
   const share=document.createElement('button');
   share.type='button';share.id='tp-share-stats';
   const label=()=>{
    share.setAttribute('aria-pressed',String(playStats.enabled));
    share.textContent=(playStats.endpoint==='local'?'本機統計測試':'分享遊玩統計')+'　'+(playStats.enabled?'開':'關');
   };
   share.onclick=()=>{playStats.setEnabled(!playStats.enabled);label();};
   this.refreshStats=label;
   const detail=document.createElement('small');
   detail.id='tp-stats-detail';share.setAttribute('aria-describedby',detail.id);
   detail.textContent=playStats.endpoint==='local'?'僅在本頁試算，不上傳。':'透過 PostHog 統計裝置、賽道、操控、時長、卡頓與錯誤，用於改善遊戲。關閉立即生效，開啟從下一局開始。';
   element.querySelector('#tp-primary')!.append(share,detail);
  }
  this.title=element.querySelector('.tp-title')!;
  this.resumeButton=button('tp-resume');
  this.controlsButton=button('tp-swap');
  this.resumeButton.onclick=actions.resume;
  if(steeringTrial)mountSteeringTrial(this.resumeButton);
  if(musicLab&&actions.music)this.showMusic=mountMusicPanel(element,actions.music.mix,()=>this.show('music'),()=>this.back());
  const {tilt}=actions;
  const touchFallback=button('tp-tilt-help-touch');
  const help=(source:HTMLButtonElement,reason:keyof typeof tiltHelp)=>{
   this.origin=source;
   this.node('tilt-reason').textContent=tiltHelp[reason];
   this.node('tilt-tip').textContent=reason==='lost'?'可返回等候訊號，或改用觸控轉向。':'仍可左右滑動方向條來轉彎。';
   button('tp-tilt-help-settings').hidden=this.page==='tilt'||reason==='lost';
   touchFallback.hidden=reason!=='lost';
   this.show('tilt-help');
   button('tp-tilt-help-back').focus();
  };
  button('tp-tilt-help-back').onclick=()=>this.back();
  button('tp-tilt-help-settings').onclick=()=>{this.origin=undefined;this.show('tilt');};
  touchFallback.onclick=()=>{void tilt.select(false);this.back();};
  const requestTilt=async(source:HTMLButtonElement)=>{
   const reason=tiltUnavailable();
   if(reason){help(source,reason);return;}
   if(tilt.status==='permission')return;
   const page=this.page;
   const current=()=>!element.hidden&&this.page===page&&source.isConnected;
   await tilt.select(true);
   // A permission prompt may outlive the page that requested it.
   if(!current())return;
   if(tilt.status==='denied')help(source,'denied');
   // Some browsers expose the API but never deliver a reading. Only explain
   // this after an explicit request, never on a mid-race signal interruption.
   if(tilt.active&&tilt.status==='waiting'){
    this.tiltWait=window.setTimeout(()=>{
     if(current()&&tilt.active&&(tilt.status==='waiting'||tilt.status==='lost'))help(source,'lost');
    },2*staleMs);
   }
   this.refreshSteering?.();
  };
  this.showTilt=mountTiltPanel(element,tilt,()=>this.back(),()=>this.show('overview'),actions.resume,requestTilt);
  button('tp-end').onclick=()=>{this.show('finish');button('tp-restart').focus();};
  button('tp-end-back').onclick=()=>this.back();
  if(phone){
   const notice=element.querySelector<HTMLElement>('.tp-steering small')!;
   const toggle=button('tp-steering'),tune=button('tp-tilt');
   tune.onclick=()=>{
    const reason=tiltUnavailable();
    if(reason)help(tune,reason);
    else this.show('tilt');
   };
   this.refreshSteering=()=>{
    toggle.setAttribute('aria-checked',String(tilt.active));
    const {status}=tilt;
    const explain=tilt.active?status!=='ready':status==='secure'||status==='unsupported'||status==='denied'||status==='permission';
    notice.textContent=explain?tiltMessages[status]:tilt.saved?'':'僅本局有效';
    notice.hidden=!notice.textContent;
   };
   // The first valid reading may arrive while the pause menu is already open.
   tilt.onStatusChange=()=>{
    if(tilt.status!=='waiting'&&tilt.status!=='lost')clearTimeout(this.tiltWait);
    if(!element.hidden&&this.page==='primary')this.refreshSteering?.();
    // Keep both buttons in place if the sensor recovers under the driver's finger.
    if(this.page==='tilt-help'&&!touchFallback.hidden&&tilt.active){
     const ready=tilt.status==='ready';
     this.title.textContent=ready?'傾斜轉向已就緒':'等候傾斜訊號';
     this.node('tilt-reason').textContent=ready?'已收到手機的傾斜訊號。':tiltMessages[tilt.status];
     this.node('tilt-tip').textContent=ready?'按返回保留傾斜轉向，或改用方向條。':'可返回等候訊號，或改用觸控轉向。';
    }
   };
   toggle.onclick=async()=>{
    if(!tilt.active)return requestTilt(toggle);
    await tilt.select(false);
    this.refreshSteering?.();
   };
  }else{
   button('tp-help').onclick=()=>{this.show('guide');button('tp-help-back').focus();};
   button('tp-help-back').onclick=()=>this.back();
  }
  button('tp-cancel').onclick=()=>this.back();
  button('tp-accept').onclick=()=>{
   const run=this.pending;
   this.collapse();
   run?.();
  };
  if(actions.trial){
   const trial=actions.trial;
   trial.retry.onclick=()=>this.requestRestart(trial.retryFromCheckpoint,trial.retry,'將回到上一個通過點，之後的進度會清除。');
  }
  element.addEventListener('keydown',e=>{
   if(e.isComposing)return;
   if(e.repeat&&['Enter','Space','KeyR'].includes(e.code)){e.preventDefault();e.stopPropagation();return;}
   if((e.key==='ArrowUp'||e.key==='ArrowDown'||e.key==='Tab')&&!(e.target instanceof HTMLSelectElement&&e.key!=='Tab')){
    e.preventDefault();e.stopPropagation();this.move(e.key==='ArrowUp'||e.shiftKey?-1:1);
   }
  });
  button('tp-restart').onclick=()=>this.requestRestart(actions.restart,button('tp-restart'));
  if(actions.practice){
   const practice=actions.practice;
   void import('./practice-menu').then(({mountJump})=>mountJump(this,practice,()=>this.show('stations'),actions.trial?.retry));
  }
  button('tp-exit').onclick=actions.exitToMenu;
  this.controlsButton.onclick=()=>{
   actions.swap.click();
   this.controlsButton.setAttribute('aria-pressed',String(actions.swap.checked));
  };
  for(const [id,setting] of [['tp-music',actions.music],['tp-sfx',actions.sfx]] as const){
   if(!setting)continue;
   const slider=element.querySelector<HTMLInputElement>('#'+id)!;
   mountVolume(slider,{level:setting.level,change:value=>{
    if(value>0&&this.muted)this.toggleSound();
    setting.change(value);
   }});
   if(id==='tp-music'&&actions.music){
    const {mix}=actions.music;
    let held=false;
    slider.addEventListener('pointerdown',event=>{
     if(!event.isPrimary)return;
     slider.setPointerCapture(event.pointerId);held=true;mix.preview(true);
    });
    const release=()=>{if(held){held=false;mix.preview();}};
    for(const event of ['pointerup','lostpointercapture','pointercancel','blur'])slider.addEventListener(event,release);
    slider.addEventListener('keydown',e=>{
     if(/^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(e.key))mix.preview();
    });
    slider.addEventListener('input',()=>mix.preview(held));
   }
  }
  if(actions.startFpsTest)button('tp-fps-test').onclick=()=>this.requestRestart(actions.startFpsTest,button('tp-fps-test'));
  if(shadowAudit){
   const inputs=element.querySelectorAll<HTMLInputElement>('input[data-shadow-technique]');
   inputs.forEach(input=>input.addEventListener('change',()=>{
    shadowAudit.onChange(input.dataset.shadowTechnique as CoastShadowTechnique,input.checked);
   }));
   button('tp-shadow-reset').onclick=()=>{
    inputs.forEach(input=>{if(!input.checked){input.checked=true;shadowAudit.onChange(input.dataset.shadowTechnique as CoastShadowTechnique,true);}});
   };
  }
 }
 private node(id:string){return this.element.querySelector<HTMLElement>('#tp-'+id)!;}
 private show(page:Page){
  clearTimeout(this.tiltWait);
  if(this.page==='music'&&page!=='music'&&this.actions.music?.mix.listening)this.actions.music.mix.compare(false);
  this.page=page;
  this.element.dataset.page=page;
  for(const id of ['primary','finish','guide','confirm','tilt-help'])this.node(id).hidden=id!==page;
  if(this.node('stations'))this.node('stations').hidden=page!=='stations';
  this.title.textContent={primary:'暫停',finish:'結束',guide:'操控',confirm:'重新開始？',stations:'起始位置',tilt:'傾斜調校','tilt-help':'無法啟用傾斜轉向',overview:'截圖總覽',music:'音樂調教'}[page];
  this.element.querySelector('.tp-status')!.textContent={primary:'PAUSE',finish:'EXIT',guide:'HELP',confirm:'RESTART',stations:'START',tilt:'TILT','tilt-help':'TILT',overview:'TILT',music:'MIX'}[page];
  this.showTilt(page);
  this.showMusic?.(page==='music');
  this.element.scrollTop=0;
  if(page==='guide'){this.device=undefined;this.setInput(this.actions.input());}
  if(page==='primary'){
   this.refreshSteering?.();
   this.controlsButton.setAttribute('aria-pressed',String(this.actions.swap.checked));
   this.refreshStats?.();
  }
  if(page==='stations'&&this.actions.trial)this.actions.trial.retry.hidden=!this.actions.trial.checkpoint();
 }
 setInput(device:DrivingDevice){
  if(this.page!=='guide'||device===this.device)return;
  this.device=device;
  this.element.querySelector('.tp-status')!.textContent={keyboard:'鍵盤',touch:'觸控',gamepad:'控制器'}[device];
  this.element.querySelector('dl')!.innerHTML=instructions(device,!!this.actions.trial?.holdReset,this.actions.tilt.active).map(([label,key])=>'<dt>'+label+'</dt><dd>'+key+'</dd>').join('');
 }
 requestRestart(run=this.actions.restart,origin:HTMLElement=this.resumeButton,message=this.actions.trial?.restartLabel()??'本次進度將會清除，並回到起跑線。'){
  if(this.element.hidden||this.page==='confirm')return;
  this.pending=run;this.origin=origin;
  this.node('loss').textContent=message;
  this.show('confirm');this.node('cancel').focus();
 }
 move(delta:number){
  const items=this.focusable(),i=items.findIndex(el=>el.matches(':focus'));
  items[i<0?0:(i+delta+items.length)%items.length]?.focus();
 }
 back(){
  if(this.page==='primary')return false;
  if(this.page==='music'){
   this.show('primary');this.node('music-open').focus();return true;
  }
  if(this.page==='overview'){this.show('tilt');return true;}
  const from=this.page==='confirm'||this.page==='tilt-help'?this.origin:this.page==='guide'?this.node('help'):
   this.page==='tilt'?this.node('tilt'):this.page==='finish'?this.node('end'):
   this.node('jump');
  this.pending=undefined;this.origin=undefined;
  this.show(from?.closest('#tp-tilt-panel')?'tilt':from?.closest('#tp-stations')?'stations':from?.closest('#tp-finish')?'finish':'primary');
  from?.focus();
  return true;
 }
 focusControls(){this.collapse();this.controlsButton.focus();}
 collapse(){this.pending=undefined;this.origin=undefined;this.show('primary');}
 setShadowAuditVisible(visible:boolean){
  const node=this.element.querySelector<HTMLDetailsElement>('#tp-shadow-audit');
  if(node){node.hidden=!visible;if(!visible)node.open=false;}
 }
 focusable(){return Array.from(this.element.querySelectorAll<HTMLElement>('button,input,select,summary')).filter(node=>!node.hasAttribute('disabled')&&node.getClientRects().length);}
 get isExpanded(){return this.page!=='primary';}
 focusResume(){this.resumeButton.focus();}
 toggleSound(){this.actions.sound?.();}
 update(paused:boolean,muted:boolean){
  this.muted=muted;
  const opening=paused&&this.element.hidden&&this.page==='primary';
  if(opening)this.collapse();
  this.element.hidden=!paused;
  if(steeringTrial&&opening)this.focusResume();
 }
}
