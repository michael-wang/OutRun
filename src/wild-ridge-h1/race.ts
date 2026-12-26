import {shoulderFeedback} from './shoulder-feedback';
import {confirmExit,exitAction} from '../arcade/exit-confirm';
import {peekStageAudio} from '../stage-audio';
import {prepareTireRoll} from '../arcade/prepare-tire-roll';
import {mountRacePhoto} from '../race-photo';
import {GAME_VERSION} from '../build-info';
import {clearRaceCheckpoint,saveStageRaceCheckpoint,type StageRaceCheckpoint} from '../race-recovery';
import type {PassActor,PassId} from '../pass-by';
import * as T from 'three';
import {mountCheckpointHud} from '../arcade/checkpoint-hud';
import {checkpointMarkers} from '../arcade/checkpoint-markers';
import {touring} from '../touring';
import {previousTimesFor} from '../arcade/arrival';
import {bindRaceResult,raceResultMarkup} from '../arcade/race-result';
import '../arcade/race-result.css';
import {mountThrottleStart} from '../arcade/race-ready';
import {raceHudFullscreenIcon,raceHudPauseIcon} from '../arcade/race-hud-actions';
import '../arcade/race-ready.css';
import {freezeControls,racePhasePresentation,type PausableRacePhase} from '../arcade/race-phase';
import '../arcade/race-hud-actions.css';
import {mountDrivingViews} from '../arcade/driving-views';
import {mountSpeedHud} from '../arcade/speed-hud';
import {createArcadePlayerCar} from '../car';
import {preparePlayerCarPresentation} from '../player-car-presentation';
import {EngineSound} from '../sound';
import {GamepadInput,type PadAction} from '../gamepad';
import {InputController,readSwapped,saveSwapped} from '../input';
import {pedalIcon,steeringFace} from '../driving-control-faces';
import {loadingFinished,loadingStep} from '../loading';
import {immersive,landscapeControl} from '../immersive';
import {TripPauseDock} from '../trip-pause-dock';
import {readStageMusicLevel,saveStageMusicLevel} from '../stage-music-setting';
import {readStageSfxLevel,saveStageSfxLevel} from '../stage-sfx-setting';
import {CAR_COLORS,CAR_PAINT_PRESETS,isCarColor,readCarColor,saveCarColor} from '../car-appearance';
import {CameraOrbit} from '../camera-orbit';
import {ImpactSparks,warmImpactSparks} from '../impact-sparks';
import {playStats} from '../play-stats';
import '../arcade/checkpoint-hud.css';
import '../arcade/driver-dial.css';
import '../stage-segment-hud.css';
import '../driving-control-ink.css';
import '../touch-pedals.css';
import {sceneDisposal} from '../dispose-scene';
import {playerProjectedHalfWidth} from '../player-footprint';
import {ridgeArrival,rollToStop} from './finish';
import {ridgeMusic} from './music';
import {mountStartLights} from './start-lights';
import {newRace,raceStep,restoreRace,saveRace} from './race-session';
import {raceGates} from './stages';
import {ridgeChase} from './ridge-chase';
import {fleetView} from './fleet-view';
import {bendAt,buildWorld} from './world';
import {prepareMaps} from './prepare-maps';
import {finish,point,rim,sample,sections,sectionAt} from './route';
import '../mountain/stage.css';
import './race.css';

type Phase='ready'|'playing'|'arrival'|'paused'|'finish'|'timeout';
export async function enterWildRidge(onExit:()=>void,recovery?:StageRaceCheckpoint,station?:number){
 const controller=new AbortController(),{signal}=controller;
 const tiresReady=prepareTireRoll(peekStageAudio(),signal);
 const query=import.meta.env.DEV?new URL(location.href).searchParams:undefined;
 const entry=station??(query?.get('stage')==='canyon'&&query.has('at')?Number(query.get('at')):NaN);
 let practice=Number.isFinite(entry)&&entry>=0&&entry<finish-20;
 let startStation=practice?entry:0;
 const resumeSaved=!practice&&recovery?restoreRace(recovery.session,recovery.elapsed):undefined;
 if(!practice&&recovery&&!resumeSaved)clearRaceCheckpoint();
 let race=resumeSaved??newRace(startStation),drive=race.drive,clock=drive.clock;
 let phase:Phase='ready',pauseFrom:PausableRacePhase='playing',previous=0,raf=0,lastPersist=-Infinity;
 let closed=false,muted=false,launching=false;
 let arrival:ReturnType<typeof ridgeArrival>|null=null;
 const host=document.createElement('section');host.id='mountain-stage';host.setAttribute('aria-label','野脊線：試駕');
 if(practice)host.dataset.developmentRace='true';
 host.innerHTML=`
 <div class="mountain-canvas"></div>
 <aside class="mountain-segment stage-segment-hud" hidden><strong id="mountain-zone"></strong></aside>
 <nav id="mountain-actions" class="race-hud-actions" hidden><button id="mountain-full-run" class="race-hud-action" aria-label="全螢幕" type="button">${raceHudFullscreenIcon}</button><button id="mountain-pause" class="race-hud-action" aria-label="暫停" type="button">${raceHudPauseIcon}</button></nav>
 <aside id="mountain-timer" hidden></aside>
 <output id="mountain-notice" hidden></output>
 <aside hidden id="mountain-speed" class="driver-dial" aria-label="時速"><canvas aria-hidden="true"></canvas><div class="speed-reading"><strong>000</strong><small>km/h</small></div><b class="dial-gear" aria-label="自動檔位">G<span>1</span>/6</b></aside>
 <div id="ridge-lights" hidden aria-hidden="true" data-photo-ignore>
  <b>READY</b><div><i></i><i></i><i></i></div>
 </div>
 <div id="touch" hidden inert>
  <div id="steering-strip" class="steering" role="slider" tabindex="0" aria-label="方向" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">${steeringFace}<i class="steer-cursor"></i></div>
  <div class="pedals" data-touch-pedals>
   <button id="mountain-go" type="button" data-control="gas" aria-label="油門">${pedalIcon}</button>
   <button type="button" data-control="brake" aria-label="煞車">${pedalIcon}</button>
  </div>
 </div>
 <div id="mountain-ready-rotate" class="race-ready-rotate" hidden><hgroup><h1>極速漫遊</h1><p>野脊線</p></hgroup></div>
 ${raceResultMarkup}
 <section id="preferences" class="trip-settings-drawer" hidden>
  <h2>操作設定</h2><label class="setting"><input id="mountain-swap" type="checkbox"> 左右操作對調</label>
  <label class="setting" for="mountain-paint">車身顏色 <select id="mountain-paint" aria-label="車身顏色"></select></label>
  <p>傾斜時對調油門與煞車，觸控時對調方向條與踏板。</p><button id="close-settings" type="button">完成</button>
 </section>
 `;
 document.getElementById('app')!.append(host);
 const get=<E extends HTMLElement=HTMLElement>(selector:string)=>host.querySelector<E>(selector)!;
 const timerRoot=get('#mountain-timer'),timer=mountCheckpointHud(timerRoot);
 const raceResult=bindRaceResult(host);
 const input=new InputController(host,()=>phase==='playing',signal,true);
 let passImpactId:PassId|undefined;const passActors:PassActor[]=[];
 const music=ridgeMusic(touring,signal);
 const sound=new EngineSound(undefined,music.attach),checkpointCue=(bonus:boolean)=>sound.checkpointCue(bonus);
 const musicLevel=readStageMusicLevel('outrun.coast.musicLevel',.59),sfxLevel=readStageSfxLevel();
 sound.configureMusic(musicLevel);sound.configureSfx(sfxLevel);
 const lights=mountStartLights(get('#ridge-lights'),sound);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.28,8250);
 const car=createArcadePlayerCar();scene.add(car);
 const cameraOrbit=new CameraOrbit();
 const views=mountDrivingViews(camera,car,cameraOrbit,()=>phase==='ready'||phase==='playing'||phase==='paused',signal);
 const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({
  color:0x121922,transparent:true,opacity:.58,depthWrite:false,side:T.DoubleSide
 }));
 shadow.scale.set(touring?1.01:1.21,touring?1.93:2.65,1);scene.add(shadow);
 const rig=ridgeChase(camera,car,shadow,input,views,cameraOrbit);
 const handset=matchMedia('(pointer:coarse)').matches;
 const shoulder=shoulderFeedback(scene,handset,sound);
 let timerBounds:DOMRect|null=null;
 if(handset){
  const measure=()=>{timerBounds=timerRoot.hidden?null:timerRoot.getBoundingClientRect();};
  const observer=new ResizeObserver(measure);
  observer.observe(timerRoot);
  window.addEventListener('resize',measure,{signal});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
 }
 const sparks=new ImpactSparks(scene,true,true);
 const sparkOrigin=new T.Vector3(),right=new T.Vector3(),forward=new T.Vector3();
 let nextScrape=0;
 let renderer:T.WebGLRenderer,world:ReturnType<typeof buildWorld>,traffic:ReturnType<typeof fleetView>;
 let showCheckpoints:ReturnType<typeof checkpointMarkers>;
 const defaultDevice=matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
 let device:import('../trip-pause-dock').DrivingDevice=defaultDevice;
 function selectDevice(next:typeof device){
  if(device===next)return;
  device=next;host.dataset.inputMode=next;dock.setInput(next);
 }
 const pad=new GamepadInput(input,onPad,()=>selectDevice('gamepad'),()=>{if(device==='gamepad')selectDevice(defaultDevice);});pad.analogDrive=true;
 window.addEventListener('keydown',()=>selectDevice('keyboard'),{signal,capture:true});
 host.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')selectDevice('touch');},{signal,capture:true});
 function dispose(){
  if(closed)return;
  closed=true;cancelAnimationFrame(raf);
  const release=sceneDisposal(scene);
  controller.abort();pad.dispose();sound.dispose();car.userData.motion.dispose();
  traffic?.dispose();sparks.dispose();release();
  renderer?.dispose();renderer?.forceContextLoss();host.remove();
  delete document.documentElement.dataset.driveMode;
  if(import.meta.env.DEV)delete (window as Window & {mountainGreybox?:unknown}).mountainGreybox;
 }
 function persistRace(){
  if(practice||closed||!readyToDrive||clock.outcome!=='racing'||drive.elapsed<=.01||
   phase!=='playing'&&(phase!=='paused'||pauseFrom!=='playing'))return;
  saveStageRaceCheckpoint('canyon',drive.elapsed,saveRace(race),GAME_VERSION);
  lastPersist=drive.elapsed;
 }
 function exit(){confirmExit(()=>{if(!practice)clearRaceCheckpoint();dispose();onExit();});}
 const options=get('#preferences'),go=get<HTMLButtonElement>('#mountain-go'),notice=get<HTMLOutputElement>('#mountain-notice');
 const rotateReady=get('#mountain-ready-rotate'),actions=get('#mountain-actions');
 const portraitReady=matchMedia('(pointer:coarse) and (orientation:portrait)');
 rotateReady.append(landscapeControl());
 let readyToDrive=false;host.dataset.racePhase='loading';
 const controls=get('#touch'),swap=get<HTMLInputElement>('#mountain-swap'),speed=get('#mountain-speed strong'),gear=get('#mountain-speed .dial-gear span');
 const speedRoot=get('#mountain-speed'),segment=get('.mountain-segment');
 const speedHud=mountSpeedHud({speed,gear,canvas:get<HTMLCanvasElement>('#mountain-speed canvas')});
 const zone=get('#mountain-zone');
 const paint=get<HTMLSelectElement>('#mountain-paint'),closeSettings=get<HTMLButtonElement>('#close-settings');
 for(const value of CAR_COLORS){const option=document.createElement('option');option.value=value;option.textContent=CAR_PAINT_PRESETS[value].label;paint.append(option);}
 paint.value=readCarColor();
 if(touring)paint.closest('label')!.hidden=true;
 paint.onchange=()=>{if(isCarColor(paint.value)){saveCarColor(paint.value);car.userData.paintController?.set(paint.value);}};
 const target=get('[data-cp-target]');
 function jump(at:number,full:boolean){
  if(!readyToDrive||phase!=='paused')return;
  // The saved full run stays available during segment practice.
  startStation=at;practice=!full;
  if(practice)host.dataset.developmentRace='true';else delete host.dataset.developmentRace;
  restart();
 }
 const dock=new TripPauseDock(host,{
  tilt:input.tilt,
  practice:{route:'canyon',current:()=>startStation,jump},
  input:()=>device,
  resume,restart,exitToMenu:exit,
  swap,
  sound:()=>{muted=!muted;sound.setMuted(muted);dock.update(true,muted);if(!muted)void sound.unlock(false).catch(()=>{});},
  music:{mix:sound.mix,level:musicLevel,change:value=>{saveStageMusicLevel(value);sound.configureMusic(value);}},
  sfx:{level:sfxLevel,change:value=>{saveStageSfxLevel(value);sound.configureSfx(value);}},
 });
 const menuItems=():HTMLElement[]=>!raceResult.element.hidden?[raceResult.replay,raceResult.menu]:phase==='paused'?
  options.hidden?dock.focusable():[swap,...(touring?[]:[paint]),closeSettings]:[];
 function backPause(){
  if(!readyToDrive)return;
  if(!options.hidden){options.hidden=true;dock.update(true,muted);dock.controlsButton.focus();return;}
  if(dock.back())return;
  resume();
 }
 function moveMenu(delta:number){
  const items=menuItems(),index=items.indexOf(document.activeElement as HTMLElement);
  items[(index+items.length+delta)%items.length]?.focus({preventScroll:true});
 }
 function changeMenuValue(delta:number){
  const item=document.activeElement;
  if(item instanceof HTMLInputElement&&item.type==='range'){delta>0?item.stepUp():item.stepDown();item.dispatchEvent(new Event('input'));return true;}
  if(item===paint){paint.selectedIndex=(paint.selectedIndex+delta+paint.length)%paint.length;paint.dispatchEvent(new Event('change'));return true;}
  return false;
 }
 function confirmMenu(){const item=menuItems().find(node=>node===document.activeElement);if(item?.matches('button,input[type=checkbox]'))item.click();}
 closeSettings.onclick=backPause;
 const fullRun=get<HTMLButtonElement>('#mountain-full-run');
 const reflectFullscreen=()=>{fullRun.setAttribute('aria-pressed',String(immersive.active));fullRun.setAttribute('aria-label',immersive.active?'離開全螢幕':'全螢幕');};
 fullRun.onclick=()=>{fullRun.blur();void immersive.toggle();};reflectFullscreen();
 document.addEventListener('fullscreenchange',()=>{reflectFullscreen();},{signal});

 const showGrid=mountThrottleStart(go,{tilt:input.tilt,signal,launch:start,audio:()=>sound.cueContext,muted:()=>muted,enabled:()=>!portraitReady.matches});
 function setPhase(p:Phase){
  if(p==='arrival'||p==='finish')playStats.end('finish');
  else if(p==='timeout')playStats.end('timeout');
  else if(p==='paused')playStats.pause();
  phase=p;host.dataset.phase=host.dataset.racePhase=p;document.documentElement.dataset.driveMode=p;
  const view=racePhasePresentation(p,pauseFrom);
  showGrid(view.ready);rotateReady.hidden=!view.ready;
  freezeControls(controls,view.frozen);
  controls.hidden=!view.controls;controls.inert=!(view.ready||view.controlsInteractive);
  timerRoot.hidden=!view.checkpoint;speedRoot.hidden=segment.hidden=!view.instruments;
  if(!view.instruments)notice.hidden=true;
  options.hidden=true;dock.collapse();dock.update(p==='paused',muted);
  timerRoot.toggleAttribute('data-frozen',p==='paused');
  if(p==='finish'||p==='timeout'){
   raceResult.show({stage:(practice?'野脊線分段':'野脊線'),finishTime:p==='finish'?drive.elapsed:null,
    previous:p==='finish'&&!practice&&!touring?previousTimesFor('ridge12',drive.elapsed):[],remaining:(raceGates[clock.next]?.at??finish)-drive.s});
  }else raceResult.hide();
  actions.hidden=!view.actions;actions.inert=view.frozen;
  input.clear();pad.neutralize();
  if(p==='paused')dock.focusResume();
  else if(!raceResult.element.hidden)raceResult.replay.focus({preventScroll:true});
  else (document.activeElement as HTMLElement|null)?.blur();
  if(p==='finish'||p==='timeout'){if(!practice)clearRaceCheckpoint();pad.captureMenuEntry();}
  if(p==='arrival'&&!practice)clearRaceCheckpoint();
  if(p==='paused')sound.pauseMenu();else if(p!=='playing'&&p!=='arrival')sound.pause();
  if(p==='finish')sound.celebrate();
 }
 function restart(){
  playStats.end('restart');
  if(!practice)clearRaceCheckpoint();
  lastPersist=-Infinity;
  sound.resetBicycleImpactCues();sound.resetPassBy();
  arrival=null;race=newRace(startStation);drive=race.drive;clock=drive.clock;
  timer.reset();rig.reset();traffic.reset();shoulder.clear();sparks.clear();nextScrape=0;
  launching=false;lights.clear();previous=0;
  renderer.shadowMap.needsUpdate=true;
  setPhase('ready');draw(0,0,0);
 }
 function start(){
  if(!readyToDrive||phase!=='ready'&&phase!=='paused'||phase==='ready'&&portraitReady.matches)return;
  launching=phase==='ready';
  previous=performance.now();
  if(launching)lights.begin(previous);
  if(!launching)sound.startMusic(false);
  wake();
  setPhase('playing');
 }
 function pause(){
  if(!readyToDrive)return;
  if(phase==='paused'){backPause();return;}
  if(phase!=='ready'&&phase!=='playing'&&phase!=='arrival')return;
  pauseFrom=launching?'ready':phase;launching=false;lights.clear();
  setPhase('paused');persistRace();
 }
 function resume(){
  if(phase!=='paused')return;
  if(pauseFrom==='ready'){setPhase('ready');return;}
  if(pauseFrom==='arrival'){sound.startMusic(false);setPhase('arrival');}else start();
 }
 const photograph=mountRacePhoto({stage:'野脊線',signal,distance:()=>drive.s,render:()=>{
  renderer.render(scene,camera);
  return renderer.domElement;
 }});
 function onPad(action:PadAction){
  if(action==='photo'){void photograph();return;}
  if(!readyToDrive)return;
  if(exitAction(action))return;
  if(action==='camera-reset'){cameraOrbit.reset();return;}
  if(action==='pause')return pause();
  if(action==='back'){if(phase==='paused')backPause();else if(phase==='ready'||phase==='finish'||phase==='timeout')exit();return;}
  if(action==='fullscreen'){void immersive.toggle();return;}
  if(action==='confirm'){if(phase!=='ready')confirmMenu();return;}
  if((phase==='paused'||phase==='finish'||phase==='timeout')&&(action==='up'||action==='down'||action==='left'||action==='right')){
   const delta=action==='up'||action==='left'?-1:1;
   if((action==='left'||action==='right')&&changeMenuValue(delta))return;
   moveMenu(delta);
  }
 }
 raceResult.replay.onclick=restart;raceResult.menu.onclick=exit;
 get('#mountain-pause').onclick=pause;
 controls.classList.toggle('swapped',swap.checked=readSwapped());swap.onchange=()=>{saveSwapped(swap.checked);controls.classList.toggle('swapped',swap.checked);};
 window.addEventListener('keydown',e=>{
  if(e.isComposing||e.repeat||!readyToDrive)return;
  if(phase==='ready'&&e.target instanceof Element&&e.target.closest('.landscape-control'))return;
  if(e.key==='Escape'){e.preventDefault();if(phase==='finish'||phase==='timeout')exit();else pause();}
  if(e.code==='KeyP'){e.preventDefault();pause();return;}
  if(phase==='paused'){
   const node=e.target instanceof HTMLElement?e.target:null, nativeControl=node?.matches('input[type=range],select');
   if(nativeControl&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;
   if(e.code==='ArrowUp'||e.code==='ArrowDown'){e.preventDefault();moveMenu(e.code==='ArrowUp'?-1:1);}
   if(e.code==='Enter'){e.preventDefault();confirmMenu();}
  }
  if(phase==='finish'||phase==='timeout'){
   if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key)){e.preventDefault();moveMenu(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1);return;}
   if(e.key==='Enter'||e.key===' '){e.preventDefault();confirmMenu();return;}
  }
  if(e.code==='KeyR'&&options.hidden){
   if(phase==='playing'||phase==='arrival')pause();
   if(phase==='paused')dock.requestRestart();
   else if(phase==='finish'||phase==='timeout')restart();
  }
 },{signal});
 input.onFocusLoss=()=>{
  if(phase==='playing'&&(document.hidden||!immersive.changingDisplay))freezeControls(controls,true);
 };
 sound.mix.watch(signal,()=>immersive.changingDisplay,()=>{
  if(phase==='playing'||phase==='arrival')pause();else persistRace();
 },music);
 window.addEventListener('outrun:back-attempt',()=>{if(phase==='playing'||phase==='arrival')pause();else if(phase==='paused')backPause();else exit();},{signal});
 document.addEventListener('visibilitychange',()=>{previous=0;},{signal});
 window.addEventListener('pagehide',persistRace,{signal});
 // A partially depressed RT can precede browser activation by several frames.
 let triedActivation=false;
 function wake(){
  if(muted)return;
  triedActivation=navigator.userActivation?.isActive===true;
  void sound.unlock(false,triedActivation).then(()=>{if(!closed)sound.warmBicycleImpactCue();}).catch(()=>{});
 }
 for(const event of ['keydown','pointerdown','pointerup','touchend','click']){
  window.addEventListener(event,e=>{
   if(e.isTrusted&&sound.contextState!=='running'&&navigator.userActivation?.isActive)wake();
  },{capture:true,signal,passive:true});
 }
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,(innerHeight<540?1280:1920)/innerWidth));
  renderer.setSize(innerWidth,innerHeight,false);
  if(readyToDrive){
   world?.reframe?.(camera);
   renderer.render(scene,camera);
  }
 }
 function hud(){
  const {s,m,elapsed}=drive,index=sectionAt(s);
  speedHud.update(m.speed*3.6,drive.gear);
  timer.update(clock,elapsed,s,startStation);
  const upcoming=raceGates[clock.next];
  if(upcoming){
   const metres=Math.max(0,Math.ceil((upcoming.at-s)/10)*10);
   const name=(upcoming.at===finish?'終點':'檢查點')+'　'+metres+' m';
   if(target.textContent!==name)target.textContent=name;
  }
  const label=sections[index][1];
  if(zone.textContent!==label)zone.textContent=label;
  const dryLeft=s>=4260&&s<4430,dryRight=s>=4550&&s<4730;
  const bend=bendAt(s);
  const show=bend&&bend.entry-s<=(bend.sharp?286:218);
  let hint='';
  if(dryLeft||dryRight)hint='淺溪　'+(dryLeft?'左側乾線':'右側乾線');
  else if(show){
   const lead=Math.ceil((bend.entry-s)/10)*10;
   const turn=bend.linked?(bend.right?'右接左':'左接右'):(bend.right?'右彎':'左彎');
   hint=(bend.hairpin?bend.right?'↷':'↶':bend.right?'↱':'↰')+'　'+
    (bend.hairpin?'髮夾':bend.sharp?'急':'')+turn+(lead>0?'　'+lead+' m':'');
  }
  notice.hidden=!hint||phase!=='playing'||launching;
  if(hint!==notice.textContent)notice.textContent=hint;
  notice.dataset.kind=dryLeft||dryRight?'water':show&&bend.sharp&&bend.entry-s<=150?'tight':'bend';
 }
 function draw(dt:number,ds:number,brake:number){
  const moving=phase==='playing'||phase==='arrival';
  const {s,m,ground,lock,yaw}=rig.pose(drive,dt,ds,brake,moving);
  const time=drive.elapsed+(arrival?.age??0);
  if(moving&&dt>0){
   sound.update(m.speed,Math.abs(m.rotation)*2.3,arrival?0:m.previousGas,dt,{...drive.gear,slipAngle:m.rotation,brakeSlip:lock});
   shoulder.update(drive,dt,brake,ground.loose);
   sound.fordSplash(m.speed,Math.round(ground.wet*4));
   passActors.length=0;
   for(const a of race.fleet.cars){
    const gap=a.s-s;
    if(Math.abs(gap)>90||a.crash)continue;
    if(!a.rival&&a.hornAt!==undefined)sound.warnTraffic(time,a.hornAt,gap,a.x-m.lateral,a.kind==='bus');
    if(Math.abs(a.x-m.lateral)<10)passActors.push({id:a.id,type:0,width:a.halfX*2,distance:a.s,lateral:a.x,visible:true,rival:a.rival});
   }
   if(arrival)sound.suspendPassBy();
   else sound.spatialPass(time,s,m.lateral,playerProjectedHalfWidth(yaw),passActors,passImpactId);
  }
  showCheckpoints(s);
  traffic.present(race.fleet,s,time,camera,timerBounds,m.lateral,yaw);
  sparks.update(time,sparkOrigin,right,forward,0,m.speed);
  if(world(s,camera,rig.reduced.matches?0:time,m.lateral,yaw,m.speed))renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,camera);
  hud();
 }
 function burst(side:number,force:number,rear=false,scrape=false){
  const {s,m,elapsed}=drive,h=sample(s).h;
  point(s+(rear?2:0),m.lateral+side*(rear?.23:1),.51,sparkOrigin);
  right.set(Math.cos(h),0,Math.sin(h));forward.set(Math.sin(h),0,-Math.cos(h));
  sparks.burst(elapsed,sparkOrigin,right,forward,force,'metal',m.speed,rear?0:side,scrape);
  nextScrape=elapsed+.11;
 }
 function play(dt:number,gas:number,brake:number){
  const steps=Math.ceil(dt*120);
  for(let i=0;i<steps;i++){
   const result=raceStep(race,dt/steps,input.arcadeAxis,gas,brake,timer,checkpointCue);
   if(!result)break;
   const {event,hit,pass}=result;
   if(drive.impact){
    rig.chase.kick(drive.impact,drive.side);sound.impact(drive.impact,'guardrail');
   }
   if(drive.rub>.84&&drive.m.speed>8&&drive.elapsed>=nextScrape)
    burst(drive.side,Math.max(.24,drive.impact),false,!drive.impact);
   if(hit){
    const {force,side,id,light}=hit;passImpactId=id;
    rig.chase.kick(force,-side);sound.impact(force,light?'soft':'vehicle');
    if(light)sound.bicycleImpactCue(id,force,side);
    else{
     burst(side,force,hit.rear);
     if(!hit.rival)sound.warnTraffic(drive.elapsed,drive.elapsed,0,side*2,hit.heavy,true);
    }
   }
   if(pass){
    const gesture=car.userData.motion.onRivalPass();if(gesture)sound.passengerCue(gesture);
   }
   if(event?.kind==='finish'){
    arrival=ridgeArrival(race);
    setPhase('arrival');break;
   }
   if(event?.kind==='timeout'){setPhase('timeout');break;}
  }
  if(drive.elapsed-lastPersist>=1)persistRace();
 }
 function frame(now:number){
  if(closed)return;
  raf=requestAnimationFrame(frame);
  const dt=previous?Math.max(0,Math.min(.1,(now-previous)/1000)):0;previous=now;
  pad.poll(phase==='finish'||phase==='timeout'?'result-menu':phase==='playing');
  if(closed||!readyToDrive||phase==='paused'||phase==='finish'||phase==='timeout')return;
  if(!navigator.userActivation?.isActive)triedActivation=false;
  else if(!triedActivation&&sound.contextState!=='running')wake();
  if(phase==='ready'||!dt)return;
  cameraOrbit.advance(pad.orbitAxis,dt,phase==='playing'&&document.hasFocus()&&!document.hidden);
  const {s,m}=drive;
  passImpactId=undefined;
  if(phase==='playing'){
   input.update(dt,m.speed,m.lateral);
   const gas=input.pedal('gas',pad.throttle),brake=input.pedal('brake',pad.braking);
   if(launching){
    if(!lights.step(now,dt,brake?0:gas,muted))return;
    launching=false;sound.startMusic(true);
   }
   lights.fade(now);
   if(!practice)playStats.frame(now,s,device,input.usingTilt);
   play(dt,gas,brake);
   draw(dt,drive.s-s,brake);
  }else if(arrival){
   const stopped=rollToStop(race,arrival,dt);
   draw(dt,drive.s-s,1);
   if(stopped)setPhase('finish');
  }
 }
 try{
  const maps=handset?prepareMaps(signal):undefined;
  await loadingStep(12,'正在架設野脊線','果園、溪谷與茶園　／　12 km');
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  get('.mountain-canvas').append(renderer.domElement);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  renderer.domElement.addEventListener('webglcontextlost',e=>{
   e.preventDefault();pause();readyToDrive=false;
  },{signal});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
   renderer.shadowMap.needsUpdate=true;readyToDrive=true;resize();
  },{signal});
  window.addEventListener('resize',resize,{signal});
  void sound.unlock(false,false).catch(()=>{});
  sound.preloadRaceMusic();
  await loadingStep(24,'正在準備車輛','載入座車與旅伴');
  await Promise.all([preparePlayerCarPresentation(car,signal,'canyon'),tiresReady]);
  await loadingStep(44,'正在鋪設山路','明隧道、谷底溯溪與風口吊橋');
  world=buildWorld(scene,true,true,handset,maps);world.finishCar?.(car);
  traffic=fleetView(scene,handset,car);
  showCheckpoints=checkpointMarkers(scene,raceGates.slice(0,-1).map(g=>g.at),{label:true,frame(at,side){
   return {position:point(at,side*(rim(at,side)+1.22),-.13),heading:-sample(at).h};
  }});
  if(maps)await maps.fill();
  await loadingStep(82,'正在檢查賽道','檢查路面、車流與通過點');
  // Compile the seven distinct gallery / water / storm / foliage views
  // before granting control, including a warm draw of the moving vehicles.
  const probe=new T.PerspectiveCamera(75,16/9,.28,8250);
  // Queue the shaders as a batch before the first draw asks the driver
  // for link results. Keep the draws for uploads, shadows and live rigs.
  renderer.compile(scene,probe);
  renderer.setViewport(0,0,128,72);
  for(const s of [52,1580,4380,8060,8840,10710,11810]){
   probe.position.copy(point(s,0,2.4));probe.lookAt(point(s+64,0,1.4));
   world(s,probe,0);showCheckpoints(s);traffic.present(newRace(s).fleet,s,0,probe,null);
   renderer.render(scene,probe);
  }
  traffic.reset();renderer.shadowMap.needsUpdate=true;
  await loadingStep(96,'準備出發','野脊線　／　'+(touring?'小橘漫遊':'海燕 62 計時賽'));
  resize();draw(0,0,0);warmImpactSparks(renderer,scene,camera,sparks);
  if(renderer.getContext().isContextLost())throw Error('山路繪圖環境失效');
  readyToDrive=true;setPhase(resumeSaved?'paused':'ready');
  if(import.meta.env.DEV){
   Object.assign(window,{mountainGreybox:()=>({
    phase,practice,startStation,launching,particles:shoulder.stats(),drive:{...drive,motion:{...drive.m}},clock:{...clock},traffic:race.fleet.cars,
    car:document.documentElement.dataset.playerCar,worldPosition:car.position.toArray(),cameraPosition:camera.position.toArray(),
    geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
   })});
  }
  loadingFinished();
  if(import.meta.env.PROD&&isSecureContext&&'serviceWorker' in navigator){
   void navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline mode unavailable',error));
  }
  raf=requestAnimationFrame(frame);
 }catch(error){dispose();throw error;}
}
