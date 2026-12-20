import './trip-pause-dock.css';
import {mountTiltPanel} from './tilt-panel';
import {tiltMessages,type TiltSteering} from './tilt-steering';
import {photoFolderSettings} from './photo-storage';
import {playStats} from './play-stats';
import {photoButtonIndex} from './pad-menu-navigation';
import type {RacingStage} from './racing-stages';
import {mountVolume,volumeRow} from './arcade/volume';
import {COAST_SHADOW_TECHNIQUES,coastShadowTechniqueSnapshot,type CoastShadowTechnique} from './coast-shadow-techniques';

export type DrivingDevice='keyboard'|'gamepad'|'touch';
type Page='primary'|'actions'|'guide'|'confirm'|'stations'|'tilt'|'overview';

function instructions(device:DrivingDevice,holdReset:boolean,tilt:boolean){
 if(device==='touch'&&tilt)return [
  ['轉向','雙手橫握，左右傾斜手機'],['加速','按住上箭頭'],['煞車','按住下箭頭，煞車優先'],['滑行','放開兩側踏板'],['對調','設定中可交換左右踏板'],['暫停','點右上角暫停鍵'],['截圖','點右上角相機圖示'],
 ];
 if(device==='touch')return [
  ['轉向','按住方向條左右滑動'],['加速','按住上方踏板'],['煞車','按住下方踏板'],['滑行','移到兩個踏板之間'],['暫停','點右上角暫停鍵'],['截圖','點右上角相機圖示'],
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
 display?:{readonly active:boolean;toggle():Promise<void>};
 resume():void;restart():void;exitToMenu():void;settings():void;
 sound?():void;
 input:()=>DrivingDevice;
 trial?:{holdReset:boolean;options:HTMLElement;retry:HTMLElement;checkpoint:()=>boolean;restartLabel:()=>string;retryFromCheckpoint:()=>void};
 music?:{level:number;change(value:number):void};
 sfx?:{level:number;change(value:number):void};
}
export interface TripShadowAudit {onChange(technique:CoastShadowTechnique,enabled:boolean):void}
export class TripPauseDock {
 readonly element:HTMLElement;
 readonly resumeButton:HTMLButtonElement;
 readonly moreButton:HTMLButtonElement;

 readonly controlsButton:HTMLButtonElement;
 private readonly title:HTMLElement;
 private refreshStats?:()=>void;
 private page:Page='primary';
 private readonly showTilt:(page:Page)=>void;
 private refreshSteering?:()=>void;
 private tiltFrom:'primary'|'actions'='primary';
 private device?:DrivingDevice;
 private pending?:()=>void;
 private origin?:HTMLElement;
 constructor(root:HTMLElement|ShadowRoot,private actions:TripPauseActions,shadowAudit?:TripShadowAudit){
  const element=document.createElement('aside');this.element=element;
  element.id='trip-pause-dock';element.hidden=true;element.setAttribute('aria-label','暫停操作');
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
     <button id="tp-restart" type="button">重新開始</button>
     <button id="tp-exit" type="button">回到主選單</button>
     <button id="tp-more" type="button" aria-controls="tp-actions">設定</button>
     <button id="tp-tilt" type="button" aria-controls="tp-tilt-panel">傾斜調校</button>
     <button id="tp-help" type="button" aria-controls="tp-guide">操作說明</button>
   </div>
   <div class="tp-list" id="tp-confirm" hidden>
     <p id="tp-loss"></p>
     <button id="tp-cancel" type="button">取消</button>
     <button id="tp-accept" type="button" aria-describedby="tp-loss">確認重新開始</button>
   </div>
   <div class="tp-list" id="tp-guide" hidden>
    <dl></dl>
    <button id="tp-help-back" type="button">返回</button>
   </div>
   <div class="tp-list" id="tp-actions" hidden>
     <button id="tp-settings" type="button">操作設定</button>
     <button id="tp-mode" type="button" aria-controls="tp-tilt-panel">轉向方式</button>
     <button id="tp-exit-fullscreen" type="button" hidden>離開全螢幕</button>
     <button id="tp-sound" type="button" aria-pressed="true">音效　開</button>
     ${actions.music?volumeRow('tp-music','音樂音量'):''}
     ${actions.sfx?volumeRow('tp-sfx','音效音量'):''}
     ${shadowMarkup}${actions.startFpsTest?'<button id="tp-fps-test" type="button">開始標準 FPS 測試 · 10＋20 秒</button>':''}
     <button id="tp-back" type="button">返回</button>
   </div>`;
  root.append(element);
  photoFolderSettings(element.querySelector<HTMLElement>('#tp-actions')!);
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
   button('tp-back').before(share,detail);
  }
  this.title=element.querySelector('.tp-title')!;
  this.resumeButton=button('tp-resume');
  this.moreButton=button('tp-more');
  this.controlsButton=button('tp-settings');
  this.resumeButton.onclick=actions.resume;
  this.showTilt=mountTiltPanel(element,actions.tilt,()=>this.back(),()=>this.show('overview'),actions.resume);
  if(matchMedia('(pointer:coarse)').matches){
   const tilt=actions.tilt,tune=button('tp-tilt');
   const row=document.createElement('div');
   row.className='tp-steering';
   row.innerHTML=`<button id="tp-steering" type="button" role="switch" aria-label="傾斜轉向">
     <span></span><i aria-hidden="true"></i>
    </button>
    <small role="status" hidden></small>`;
   tune.before(row);
   tune.setAttribute('aria-label','傾斜調校');
   tune.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">
     <path d="M3 5h5m4 0h9M3 12h11m4 0h3M3 19h2m4 0h12"/>
     <circle cx="10" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="7" cy="19" r="2"/>
    </svg>調校`;
   const notice=row.querySelector('small')!;
   notice.before(tune);
   const toggle=button('tp-steering'),label=toggle.querySelector('span')!;
   this.refreshSteering=()=>{
    toggle.setAttribute('aria-checked',String(tilt.active));
    label.textContent=tilt.active?'傾斜轉向':'方向 BAR';
    const {status}=tilt;
    notice.textContent=status==='secure'||status==='unsupported'||status==='denied'||status==='permission'
     ?tiltMessages[status]:tilt.saved?'':'僅本局有效';
    notice.hidden=!notice.textContent;
   };
   // The first valid reading may arrive while the pause menu is already open.
   tilt.onStatusChange=()=>{
    if(!element.hidden&&this.page==='primary')this.refreshSteering?.();
   };
   toggle.onclick=async()=>{
    if(tilt.status==='permission')return;
    await tilt.select(!tilt.active);
    this.refreshSteering?.();
   };
  }
  button('tp-tilt').onclick=()=>{this.tiltFrom='primary';this.show('tilt');};
  button('tp-mode').onclick=()=>{this.tiltFrom='actions';this.show('tilt');};
  button('tp-help').onclick=()=>{this.show('guide');button('tp-help-back').focus();};
  button('tp-help-back').onclick=()=>this.back();
  button('tp-cancel').onclick=()=>this.back();
  button('tp-accept').onclick=()=>{
   const run=this.pending;
   this.collapse();
   run?.();
  };
  if(actions.trial){
   const trial=actions.trial;
   button('tp-settings').replaceWith(trial.options);
   button('tp-back').before(trial.retry);
   trial.retry.onclick=()=>this.requestRestart(trial.retryFromCheckpoint,trial.retry,'將回到上一個通過點，之後的進度會清除。');
  }
  button('tp-sound').hidden=!actions.sound;
  element.addEventListener('keydown',e=>{
   if(e.isComposing)return;
   if(e.repeat&&['Enter','Space','KeyR'].includes(e.code)){e.preventDefault();e.stopPropagation();return;}
   if((e.key==='ArrowUp'||e.key==='ArrowDown'||e.key==='Tab')&&!(e.target instanceof HTMLSelectElement&&e.key!=='Tab')){
    e.preventDefault();e.stopPropagation();this.move(e.key==='ArrowUp'||e.shiftKey?-1:1);
   }
  });
  button('tp-restart').onclick=()=>this.requestRestart();
  if(actions.practice){
   const practice=actions.practice;
   void import('./practice-menu').then(({mountJump})=>mountJump(this,practice,()=>this.show('stations')));
  }
  button('tp-exit').onclick=actions.exitToMenu;
  button('tp-exit-fullscreen').onclick=()=>{
   const display=actions.display;
   if(display?display.active:document.fullscreenElement)void (display?display.toggle():document.exitFullscreen()).then(()=>{
    this.refreshFullscreen();this.focusable()[0]?.focus();
   }).catch(()=>{});
  };
  this.moreButton.onclick=()=>{this.openSettings();this.focusable()[0]?.focus();};
  this.controlsButton.onclick=actions.settings;
  button('tp-back').onclick=()=>{this.collapse();this.moreButton.focus();};
  button('tp-sound').onclick=actions.sound??null;
  for(const [id,setting] of [['tp-music',actions.music],['tp-sfx',actions.sfx]] as const){
   if(!setting)continue;
   const slider=element.querySelector<HTMLInputElement>('#'+id)!;
   mountVolume(slider,setting);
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
  this.page=page;
  this.element.dataset.page=page;
  for(const id of ['primary','actions','guide','confirm'])this.node(id).hidden=id!==page;
  if(this.node('stations'))this.node('stations').hidden=page!=='stations';
  this.title.textContent={primary:'暫停',actions:'設定',guide:'操作說明',confirm:'重新開始？',stations:'選擇起跑點',tilt:'傾斜調校',overview:'截圖總覽'}[page];
  this.element.querySelector('.tp-status')!.textContent={primary:'PAUSE',actions:'SETTINGS',guide:'HELP',confirm:'RESTART',stations:'START',tilt:'TILT',overview:'TILT'}[page];
  this.showTilt(page);
  this.element.scrollTop=0;
  if(page==='primary')this.refreshSteering?.();
  if(page==='guide'){this.device=undefined;this.setInput(this.actions.input());}
  if(page==='actions')this.node('mode').textContent='轉向方式　'+(this.actions.tilt.settings.enabled?'傾斜':'觸控')+' ›';
  if(page==='actions')this.refreshStats?.();
  if(page==='actions'&&this.actions.trial)this.actions.trial.retry.hidden=!this.actions.trial.checkpoint();
 }
 setInput(device:DrivingDevice){
  if(this.page!=='guide'||device===this.device)return;
  this.device=device;
  this.element.querySelector('.tp-status')!.textContent={keyboard:'鍵盤',touch:'觸控',gamepad:'控制器'}[device];
  this.element.querySelector('dl')!.innerHTML=instructions(device,!!this.actions.trial?.holdReset,this.actions.tilt.active).map(([label,key])=>'<dt>'+label+'</dt><dd>'+key+'</dd>').join('');
 }
 requestRestart(run=this.actions.restart,origin=this.node('restart'),message=this.actions.trial?.restartLabel()??'本次進度將會清除，並回到起跑線。'){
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
  if(this.page==='overview'){this.show('tilt');return true;}
  if(this.page==='tilt'){
   this.show(this.tiltFrom);this.node(this.tiltFrom==='primary'?'tilt':'mode').focus();return true;
  }
  const from=this.page==='confirm'?this.origin:this.page==='guide'?this.node('help'):this.page==='stations'?this.node('jump'):this.moreButton;
  this.collapse();
  if(from?.closest('#tp-actions'))this.show('actions');
  if(from?.closest('#tp-stations'))this.show('stations');
  from?.focus();
  return true;
 }
 openSettings(){this.show('actions');}
 collapse(){this.pending=undefined;this.origin=undefined;this.show('primary');}
 setShadowAuditVisible(visible:boolean){
  const node=this.element.querySelector<HTMLDetailsElement>('#tp-shadow-audit');
  if(node){node.hidden=!visible;if(!visible)node.open=false;}
 }
 focusable(){return Array.from(this.element.querySelectorAll<HTMLElement>('button,input,select,summary')).filter(node=>!node.hasAttribute('disabled')&&node.getClientRects().length);}
 get isExpanded(){return this.page!=='primary';}
 focusResume(){this.resumeButton.focus();}
 refreshFullscreen(){
  this.element.querySelector<HTMLButtonElement>('#tp-exit-fullscreen')!.hidden=!(this.actions.display?.active??document.fullscreenElement);
 }
 update(paused:boolean,muted:boolean){
  this.refreshFullscreen();
  if(paused&&this.element.hidden&&this.page==='primary')this.collapse();
  this.element.hidden=!paused;
  const sound=this.element.querySelector<HTMLButtonElement>('#tp-sound')!;
  sound.textContent=muted?'聲音　OFF':'聲音　ON';
  sound.setAttribute('aria-pressed',String(!muted));
 }
}
