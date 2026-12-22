import {playerEdgeReach,playerProjectedHalfWidth} from '../player-footprint';
import {confirmExit,exitAction} from '../arcade/exit-confirm';
import {peekStageAudio} from '../stage-audio';
import {prepareTireRoll} from '../arcade/prepare-tire-roll';
import {cedarBoreCarLight,cedarGalleryStations} from './wild-ridge-gallery';
import {mountRacePhoto} from '../race-photo';
import {GAME_VERSION} from '../build-info';
import {clearRaceCheckpoint,saveStageRaceCheckpoint,type StageRaceCheckpoint} from '../race-recovery';
import {restoreWildRidgeSession,saveWildRidgeSession} from './wr-race-recovery';
import {cedarWildlifeZ} from './wild-ridge-habitat';
import {createWrHazardRims,overlapsTravelLane} from './wr-collision-hazard-rims';
import {wildRidgeLocalQuery} from './wr-local-query';
import {updateIntegratedWorld} from './integrated-world';
import {bumperSlide,type RoadProp} from '../civilian-driving';
import {ranchRockfallPose,trafficRockfall} from './wr-r13-ranch-rockfall';
import {CoastFarmSpray} from '../coast-farm-spray';
import type {PassActor,PassId} from '../pass-by';
import {fordWaterAt} from './canyon-road';
import {cedarLaneRockMesh,cedarRockOffset} from './ford-boulder-contact';
import {ranchRockfallPresentation} from './wr-r13-ranch-rockfall-scene';
import * as T from 'three';
import {startCheckpointRace} from '../arcade/race-rules.mjs';
import {mountCheckpointHud,stepPresentedCheckpoint} from '../arcade/checkpoint-hud';
import {checkpointMarkers} from '../arcade/checkpoint-markers';
import {touring} from '../touring';
import {createArrival,stepArrival,previousTimesFor} from '../arcade/arrival';
import {bindRaceResult,raceResultMarkup} from '../arcade/race-result';
import '../arcade/race-result.css';
import {mountThrottleStart} from '../arcade/race-ready';
import {raceHudFullscreenIcon,raceHudPauseIcon} from '../arcade/race-hud-actions';
import '../arcade/race-ready.css';
import {freezeControls,racePhasePresentation,type PausableRacePhase} from '../arcade/race-phase';
import '../arcade/race-hud-actions.css';
import {EASY_HANDLING_PROFILE,easySlideContact} from '../arcade/flow-driving';
import {ArcadeChaseFeel} from '../arcade/chase-feel';
import {levelChaseCamera} from '../arcade/tilt-camera';
import {mountDrivingViews} from '../arcade/driving-views';
import {arcadeChase,followArcadeFov,poseArcadeChase,arcadeSurfaceRide,type ChaseRoadPoint} from '../arcade/chase-rig';
import {mountSpeedHud} from '../arcade/speed-hud';
import {createArcadePlayerCar} from '../car';
import {preparePlayerCarPresentation} from '../player-car-presentation';
import {disposeScene} from '../dispose-scene';
import {mountainFinishCrowd} from './finish-crowd';
import {advancePowertrain} from '../powertrain';
import {GrassClippings} from './grass-clippings';
import {cedarGrassEnabled,cedarGrassContact,cedarGrassExtra} from './cedar-grass-shoulder';
import {EngineSound} from '../sound';
import {GamepadInput,type PadAction} from '../gamepad';
import {InputController,readSwapped,saveSwapped} from '../input';
import {pedalIcon,steeringFace} from '../driving-control-faces';
import {loadingStarted,loadingFinished,loadingStep,loadingFailed,loadingProgress} from '../loading';
import {immersive,landscapeControl} from '../immersive';
import {TripPauseDock} from '../trip-pause-dock';
import {readStageMusicLevel,saveStageMusicLevel} from '../stage-music-setting';
import {readStageSfxLevel,saveStageSfxLevel} from '../stage-sfx-setting';
import {CAR_COLORS,CAR_PAINT_PRESETS,isCarColor,readCarColor,saveCarColor} from '../car-appearance';
import {brakeSkid,rivieraBodyRoll} from '../arcade/motion';
import {driftTrailIntensity,TireEffects,type TireContact} from '../tire-effects';
import {ExhaustEffects,isHighRevUpshift} from '../exhaust-effects';
import {advanceMountain,createMountainDrive,mountVehicleImpact} from './canyon-driver';
import {CameraOrbit} from '../camera-orbit';
import {h3LaneRock,carpetStart,cedarCarpet,litterDepth,integration,bridgeState,bridgeChassis,bridgeMotion,halfForSide,h3Repair,leafCoverAt,FINISH,END,gates,map,mountainHairpin,obstacles,point,roadSurface,sample,stationAtZ,worldYaw} from './canyon-road';
import {BASIN_VIEWS,lightBasin} from './canyon-light';
import {WildRidgeEvents} from './wild-ridge-events';
import {extraLitterEnabled,extraLitterDepth,mountForestLitter,mountBakedFollowingLitter} from './wr-r11-forest-litter';
import {WildRidgeBoreWeather} from './wild-ridge-bore-weather';
import {WildRidgeDawnMist,wantsDawnMist} from './wr-dawn-mist';
import {WildRidgeWorksites,worksiteAudioMix} from './wild-ridge-worksites';
import {createMountainRaceTraffic,createWildRidgeTraffic,stepWildRidgeTrafficFrame} from './wild-ridge-traffic';
import {ImpactSparks,warmImpactSparks} from '../impact-sparks';
import {createWildRidgeRival} from './wild-ridge-rival';
import {addWildRidgeStationedFleet} from './wild-ridge-stationed-fleet';
import {MobileTrafficCue} from '../mobile-traffic-cue';
import {playStats} from '../play-stats';
import {loadBlenderCanyon} from './blender-canyon-world';
import {WildRidgeCreek} from './wild-ridge-creek';
import '../arcade/checkpoint-hud.css';
import '../arcade/driver-dial.css';
import '../stage-segment-hud.css';
import '../driving-control-ink.css';
import '../touch-pedals.css';
import './stage.css';

type Phase='ready'|'playing'|'arrival'|'paused'|'finish'|'timeout';
export async function enterMountain(onExit:()=>void,recovery?:StageRaceCheckpoint|null,station?:number){
 const controller=new AbortController(),{signal}=controller;
 const tiresReady=prepareTireRoll(peekStageAudio(),signal);
 const query=wildRidgeLocalQuery();
 const surveyAvailable=import.meta.env.DEV&&query.get('mountainSurvey')==='1';
 // Same distance unit as Coast: metres on the driving route, not world Z.
 // Allow zero here so the first Region has a direct practice link as well.
 const rawAt=(import.meta.env.VITE_WR_LEAF_TEST_AT==='leaf'?String(carpetStart+38):import.meta.env.VITE_WR_LEAF_TEST_AT)||(import.meta.env.DEV&&query.get('stage')==='canyon'?query.get('at')?.trim():undefined);
 let menuPractice=import.meta.env.DEV&&station!==undefined;
 const requestedAt=menuPractice?station??NaN:rawAt&&/^\d+(?:\.\d+)?$/.test(rawAt)?Number(rawAt):NaN;
 let practice=Number.isFinite(requestedAt)&&requestedAt>=0&&requestedAt<FINISH-20;
 let startStation=practice?requestedAt:0;
 const newDrive=()=>Object.assign(createMountainDrive(),{s:startStation});
 const newClock=()=>startCheckpointRace(gates,startStation);
 const host=document.createElement('section');host.id='mountain-stage';host.setAttribute('aria-label','野脊線：試駕');
 if(practice)host.dataset.developmentRace='true';
 host.innerHTML=`
 <div class="mountain-canvas"></div>
 <aside class="mountain-segment stage-segment-hud" hidden><strong id="mountain-zone"></strong></aside>
 <nav id="mountain-actions" class="race-hud-actions" hidden><button id="mountain-full-run" class="race-hud-action" aria-label="全螢幕" type="button">${raceHudFullscreenIcon}</button><button id="mountain-pause" class="race-hud-action" aria-label="暫停" type="button">${raceHudPauseIcon}</button></nav>
 <aside id="mountain-timer" hidden></aside>
 <output id="mountain-notice" hidden></output>
 <aside hidden id="mountain-speed" class="driver-dial" aria-label="時速"><canvas aria-hidden="true"></canvas><div class="speed-reading"><strong>000</strong><small>km/h</small></div><b class="dial-gear" aria-label="自動檔位">G<span>1</span>/6</b></aside>
 <div id="touch" hidden inert>
  <div id="steering-strip" class="steering" role="slider" tabindex="0" aria-label="方向" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">${steeringFace}<i class="steer-cursor"></i></div>
  <div class="pedals" data-touch-pedals>
   <button id="mountain-go" type="button" data-control="gas" aria-label="油門">${pedalIcon}</button>
   <button type="button" data-control="brake" aria-label="煞車">${pedalIcon}</button>
  </div>
 </div>
 <button id="mountain-survey" type="button">看地形與工程</button>
 <div id="mountain-survey-panel" hidden>
  <strong>野脊線｜道路與地形檢視</strong>
  <button id="mountain-prev-view" type="button">上一視角</button>
  <button id="mountain-next-view" type="button">下一視角</button>
  <span id="mountain-view-name"></span>
  <button id="mountain-return-road" type="button">回到道路</button>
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
 const input=new InputController(host,()=>phase==='playing',signal,integration!==null);
 let passImpactId:PassId|undefined;const passActors:PassActor[]=[];
 const roadProps:RoadProp[]=[];
 const solids=obstacles.filter(o=>o.avoid&&o.kind!=='breakdown').map(o=>({o,
  prop:{s:o.at,x:o.u,halfX:o.width*.5,halfZ:o.span*.5,speed:0,avoid:o.avoid}}));
 const sound=new EngineSound(),checkpointCue=(bonus:boolean)=>sound.checkpointCue(bonus);
 const musicLevel=readStageMusicLevel('outrun.coast.musicLevel',.59),sfxLevel=readStageSfxLevel();
 sound.configureMusic(musicLevel);sound.configureSfx(sfxLevel);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.18,4100),focus=new T.Vector3();
 const chase=new ArcadeChaseFeel(),chaseRight=new T.Vector3(),chaseAnchor=new T.Vector3(),cameraOrbit=new CameraOrbit();
 const orbitTargets={eye:camera.position,look:focus};
 const cameraRoad:ChaseRoadPoint=(s,x,out)=>{const road=sample(s),[bx,by]=bridgeMotion(road.z);return out.set(road.x-Math.cos(road.heading)*x+bx,road.y+Math.tan(road.bank)*x+by,road.z-Math.sin(road.heading)*x);};
 const reducedChaseMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const sprayRight=new T.Vector3(),sprayForward=new T.Vector3();
 const fordSpray=new CoastFarmSpray(scene,s=>{
  const h=sample(s).heading;
  return {right:sprayRight.set(-Math.cos(h),0,-Math.sin(h)),tangent:sprayForward.set(-Math.sin(h),0,Math.cos(h))};
 },(s,x)=>Math.min(1,fordWaterAt(s,x)/.072),(s,x)=>point(s,x)[1]+fordWaterAt(s,x));
 const overviewCamera=new T.PerspectiveCamera(46,1,2,10000);
 let overview:T.Scene|undefined,view=0;
 lightBasin(scene);
 let blenderWorld:T.Group|undefined,creek:WildRidgeCreek|undefined;
 let roadStream:{boundaries:number[];prepareNext:(i:number)=>Promise<T.Group>}|undefined;
 let stageReady=0,followingFailed=false,streamHeld=false;
 let stageLoading:Promise<void>|undefined;
 let requestStage:((i:number)=>Promise<void>|undefined)|undefined;
 let openingLitter:T.Group|undefined;
 let ranchRockfall:ReturnType<typeof ranchRockfallPresentation>;
 let finishCrowd:ReturnType<typeof mountainFinishCrowd>,crowdTime=0,crowdCheerAt=Infinity;
 const windCloth:{station:number;weights:number[]}[]=[];
 const roadRotation=new T.Quaternion(),roadEuler=new T.Euler(0,0,0,'YXZ'),shadowBase=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
 const shadow=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:'#161818',transparent:true,opacity:.28,depthWrite:false}));shadow.scale.set(touring?1.01:1.23,touring?1.8:2.1,1);shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 let phase:Phase='ready',drive=newDrive(),clock=newClock(),closed=false,raf=0,muted=false,pauseFrom:PausableRacePhase='playing',previous=0;
 let arrival:ReturnType<typeof createArrival>|null=null;
 const car=createArcadePlayerCar();
 const views=mountDrivingViews(camera,car,cameraOrbit,()=>!overview&&(phase==='ready'||phase==='playing'||phase==='paused'),signal);
 let boreCarLight:ReturnType<typeof cedarBoreCarLight>=null;
 let gallery:ReturnType<typeof cedarGalleryStations>=null;
 const tireFx=new TireEffects(scene),dust=new TireEffects(scene,'dust');
 const vehicleSparks=new ImpactSparks(scene,true,true),sparkOrigin=new T.Vector3(),sparkRight=new T.Vector3(),sparkTangent=new T.Vector3();
 let nextScrapeSpark=0,nextRailSpark=0;
 vehicleSparks.clear();
 const grassClippings=integration&&cedarGrassEnabled?new GrassClippings(scene):undefined;
 const forestLitter=Boolean(integration)&&extraLitterEnabled();
 const litterHits=(cedarCarpet||forestLitter)?[0,0,0,0]:undefined;
 const grassHits=[0,0,0,0];
 tireFx.setGroundCling(true);
 const wildlife=new WildRidgeEvents(scene),boreWeather=new WildRidgeBoreWeather(scene);
 const dawnMist=(import.meta.env.DEV||import.meta.env.PROD)&&integration&&wildRidgeLocalQuery().get('wrDawn')==='1'&&wantsDawnMist()?new WildRidgeDawnMist(scene):undefined;
 const worksites=new WildRidgeWorksites(scene);
 let deerWarning=false;
 const traffic=createWildRidgeTraffic(scene);
 const updateStationedFleet=addWildRidgeStationedFleet(scene);
 const showCheckpoints=checkpointMarkers(scene,gates.slice(0,-1).map(gate=>gate.at),{label:true,frame(at,side){
  const road=sample(at),edge=halfForSide(road,side);
  const position=new T.Vector3(...point(at,side*(edge+1.4),-.10));
  return {position,heading:worldYaw(road.heading)+Math.PI};
 }});
 const raceTraffic=createMountainRaceTraffic(scene);
 const handset=matchMedia('(pointer:coarse)').matches;
 const rival=createWildRidgeRival(scene,handset);
 let timerBounds:DOMRect|null=null;
 if(handset){
  const measure=()=>{timerBounds=timerRoot.hidden?null:timerRoot.getBoundingClientRect();};
  const observer=new ResizeObserver(measure);
  observer.observe(timerRoot);
  window.addEventListener('resize',measure,{signal});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
 }
 if(startStation>0)rival.reset(startStation);
 const mobileTrafficCue=handset?new MobileTrafficCue(scene):undefined;
 const hazardRims=mobileTrafficCue?createWrHazardRims(scene):undefined;
 const addAnimalCue=(x:number,y:number,z:number)=>hazardRims?.add(x,y+.90,z,2.1,1.92,180);
 const hazardView={width:1,height:1};
 const deerZ=cedarWildlifeZ(),deerStation=deerZ===null?null:stationAtZ(deerZ);
 const hazardFill={light:undefined as T.HemisphereLight|undefined,base:0};

 const randomSeed=new Uint32Array(1);
 const reviewSeed=import.meta.env.DEV?(window as Window & {mountainTrafficSeed?:number}).mountainTrafficSeed??0:0;
 let trafficSeed=0,lastPersist=-Infinity;
 function rollTraffic(seed?:number){trafficSeed=seed??(reviewSeed||crypto.getRandomValues(randomSeed)[0]);raceTraffic.reset(trafficSeed);}
 const recovered=!practice&&recovery?.stage==='canyon'?restoreWildRidgeSession(recovery.session,recovery.elapsed):undefined;
 const resumeSaved=Boolean(recovered&&rival.restore(recovered.rival,recovered.drive.elapsed));
 if(resumeSaved&&recovered){
  drive=recovered.drive;clock=recovered.clock;
 }else if(recovery?.stage==='canyon'&&!practice){clearRaceCheckpoint();}
 rollTraffic(resumeSaved?recovered?.trafficSeed:undefined);
 if(resumeSaved&&recovered){
  raceTraffic.restoreWrecks(recovered.wrecks);
  traffic.restoreWrecks(recovered.wrecks);
 }
 let exhaust:ExhaustEffects|undefined;
 const contacts:TireContact[]=['rear-wheel--1','rear-wheel-1','front-wheel--1','front-wheel-1']
  .map(name=>({name,surface:[0,0,0],gap:0,onRoad:true}));
 scene.add(car);
 let renderer:T.WebGLRenderer|undefined;
 const defaultDevice=matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
 let device:import('../trip-pause-dock').DrivingDevice=defaultDevice;
 function selectDevice(next:typeof device){
  if(device===next)return;
  device=next;host.dataset.inputMode=next;dock.setInput(next);
 }
 const pad=new GamepadInput(input,onPad,()=>selectDevice('gamepad'),()=>{if(device==='gamepad')selectDevice(defaultDevice);});pad.analogDrive=true;
 window.addEventListener('keydown',()=>selectDevice('keyboard'),{signal,capture:true});
 host.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')selectDevice('touch');},{signal,capture:true});
 const fordHintStart=stationAtZ(map.detour[0])-195,fordHintEnd=stationAtZ(map.detour[0])+19;
 let rawSteering=0,bumperUntil=-1;
 const dispose=()=>{
  if(closed)return;
  closed=true;hazardRims?.dispose();controller.abort();cancelAnimationFrame(raf);pad.dispose();sound.dispose();exhaust?.dispose();car.userData.motion.dispose();
  creek?.dispose();rival.dispose();vehicleSparks.dispose();disposeScene(scene);if(overview)disposeScene(overview);renderer?.dispose();renderer?.forceContextLoss();host.remove();
  delete (window as Window & {wrProbe?:unknown}).wrProbe;
  delete document.documentElement.dataset.driveMode;
  delete (window as Window & {mountainGreybox?:unknown}).mountainGreybox;
  delete (window as Window & {mountainRaceFixture?:unknown}).mountainRaceFixture;
 };
 function persistRace(){
  if(practice||closed||!readyToDrive||clock.outcome!=='racing'||drive.elapsed<=.01||
   phase!=='playing'&&(phase!=='paused'||pauseFrom!=='playing'))return;
  saveStageRaceCheckpoint('canyon',drive.elapsed,saveWildRidgeSession(drive,clock,rival.snapshot(),trafficSeed,[...raceTraffic.wrecks(),...traffic.wrecks()]),GAME_VERSION);
  lastPersist=drive.elapsed;
 }
 function exit(){confirmExit(()=>{if(!practice)clearRaceCheckpoint();dispose();onExit();});}
 const options=get('#preferences'),go=get<HTMLButtonElement>('#mountain-go'),notice=get<HTMLOutputElement>('#mountain-notice');
 const rotateReady=get('#mountain-ready-rotate'),actions=get('#mountain-actions');
 const portraitReady=matchMedia('(pointer:coarse) and (orientation:portrait)');
 rotateReady.append(landscapeControl());
 let readyToDrive=false;host.dataset.racePhase='loading';
 const survey=get<HTMLButtonElement>('#mountain-survey'),surveyPanel=get('#mountain-survey-panel');
 function aimSurvey(index:number){
  view=(index+BASIN_VIEWS.length)%BASIN_VIEWS.length;
  const pick=BASIN_VIEWS[view];overviewCamera.position.set(pick.eye[0],pick.eye[1],pick.eye[2]);overviewCamera.lookAt(pick.look[0],pick.look[1],pick.look[2]);
  get('#mountain-view-name').textContent=pick.name;
 }
 function closeSurvey(){
  if(!overview)return;
  if(blenderWorld)scene.add(blenderWorld);disposeScene(overview);overview=undefined;
  delete host.dataset.survey;surveyPanel.hidden=true;survey.focus({preventScroll:true});
 }
 survey.onclick=()=>{
  if(phase!=='ready'||overview)return;
  if(!blenderWorld)return;
  overview=new T.Scene();lightBasin(overview,true);overview.add(blenderWorld);
  host.dataset.survey='true';surveyPanel.hidden=false;aimSurvey(0);
  get<HTMLButtonElement>('#mountain-return-road').focus({preventScroll:true});
 };
 get('#mountain-prev-view').onclick=()=>aimSurvey(view-1);
 get('#mountain-next-view').onclick=()=>aimSurvey(view+1);
 get('#mountain-return-road').onclick=closeSurvey;
 const controls=get('#touch'),swap=get<HTMLInputElement>('#mountain-swap'),speed=get('#mountain-speed strong'),gear=get('#mountain-speed .dial-gear span');
 const speedRoot=get('#mountain-speed'),segment=get('.mountain-segment');
 const speedHud=mountSpeedHud({speed,gear,canvas:get<HTMLCanvasElement>('#mountain-speed canvas')});
 const zone=get('#mountain-zone');
 const paint=get<HTMLSelectElement>('#mountain-paint'),closeSettings=get<HTMLButtonElement>('#close-settings');
 for(const value of CAR_COLORS){const option=document.createElement('option');option.value=value;option.textContent=CAR_PAINT_PRESETS[value].label;paint.append(option);}
 paint.value=readCarColor();
 if(touring)paint.closest('label')!.hidden=true;
 paint.onchange=()=>{if(isCarColor(paint.value)){saveCarColor(paint.value);car.userData.paintController?.set(paint.value);}};
 // Join a section already loading during the drive. Backward jumps reuse mounted roads.
 async function prepareThrough(at:number,speed:number,progress?:(ratio:number)=>void){
  if(!roadStream||!requestStage)return;
  const gate=at+Math.max(45,speed*.8);
  const through=roadStream.boundaries.filter(boundary=>gate>=boundary).length;
  const first=stageReady;
  for(let i=first+1;i<=through;i++){
   await (stageLoading??requestStage(i));
   signal.throwIfAborted();
   if(stageReady!==i)throw Error('Wild Ridge stage preparation failed at section '+i);
   progress?.((i-first)/(through-first));
  }
 }
 async function jump(at:number,full:boolean){
  if(!readyToDrive||phase!=='paused')return;
  readyToDrive=false;
  dock.element.inert=true;
  const title='正在切換起跑點',detail='準備野脊線道路與風景';
  loadingStarted(title,detail);
  try{
   await prepareThrough(at,0,ratio=>loadingProgress(95*ratio,title,detail));
   signal.throwIfAborted();
   startStation=at;
   menuPractice=practice=!full;
   if(practice)host.dataset.developmentRace='true';else delete host.dataset.developmentRace;
   streamHeld=false;
   restart();
   draw(0,0);
   loadingFinished();
  }catch(error){
   if(!signal.aborted){
    console.error(error);
    loadingFailed('起跑區道路無法載入，請重新載入賽道。');
   }
  }finally{readyToDrive=true;dock.element.inert=false;}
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
 const warnTraffic=sound.warnTraffic.bind(sound);
 const showGrid=mountThrottleStart(go,{tilt:input.tilt,signal,launch:start,audio:()=>sound.cueContext,muted:()=>muted,enabled:()=>!overview&&!portraitReady.matches});
 function setPhase(p:Phase){
  if(p==='arrival'||p==='finish')playStats.end('finish');
  else if(p==='timeout')playStats.end('timeout');
  else if(p==='paused')playStats.pause();
  phase=p;host.dataset.phase=host.dataset.racePhase=p;document.documentElement.dataset.driveMode=p;
  const view=racePhasePresentation(p,pauseFrom);
  showGrid(view.ready);rotateReady.hidden=!view.ready;survey.hidden=!surveyAvailable||!view.ready;
  freezeControls(controls,view.frozen);
  controls.hidden=!view.controls;controls.inert=!(view.ready||view.controlsInteractive);
  timerRoot.hidden=!view.checkpoint;speedRoot.hidden=segment.hidden=!view.instruments;
  if(!view.instruments)notice.hidden=true;
  options.hidden=true;dock.collapse();dock.update(p==='paused',muted);
  timerRoot.toggleAttribute('data-frozen',p==='paused');
  if(p==='finish'||p==='timeout'){
   raceResult.show({stage:(menuPractice?'野脊線分段':practice?'Wild Ridge Practice':'野脊線'),finishTime:p==='finish'?drive.elapsed:null,
    previous:p==='finish'&&!practice&&!touring?previousTimesFor(integration?'mountain-wild-ridge-r0':'mountain',drive.elapsed):[],remaining:(gates[clock.next]?.at??FINISH)-drive.s});
  }else raceResult.hide();
  actions.hidden=!view.actions;actions.inert=view.frozen;
  input.clear();pad.neutralize();
  if(p==='paused')dock.focusResume();
  else if(!raceResult.element.hidden)raceResult.replay.focus({preventScroll:true});
  else (document.activeElement as HTMLElement|null)?.blur();
  if(p==='finish'||p==='timeout'){if(!practice)clearRaceCheckpoint();pad.captureMenuEntry();}
  if(p==='arrival'&&!practice)clearRaceCheckpoint();
  if(p==='paused')sound.pauseMenu();else if(p!=='playing'&&p!=='arrival')sound.pause();
  if(p==='finish'){crowdCheerAt=crowdTime;sound.celebrate();}
 }
 function restart(){
  playStats.end('restart');
  if(!practice)clearRaceCheckpoint();
  lastPersist=-Infinity;
  sound.resetBicycleImpactCues();sound.resetPassBy();
  bumperUntil=-1;arrival=null;crowdTime=0;crowdCheerAt=Infinity;drive=newDrive();clock=newClock();timer.reset();timer.update(clock,0,startStation,startStation);
  car.userData.motion.reset();tireFx.clear();dust.clear();fordSpray.clear();vehicleSparks.clear();nextScrapeSpark=nextRailSpark=0;grassClippings?.reset();wildlife.reset();traffic.reset();rival.reset(startStation);rollTraffic();exhaust?.reset();chase.reset();cameraOrbit.reset();rawSteering=0;deerWarning=false;setPhase('ready');
  if(practice&&!menuPractice)start();
 }
 function start(){
  if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-start-request');
  if(!readyToDrive||overview||phase!=='ready'&&phase!=='paused'||phase==='ready'&&portraitReady.matches)return;
  sound.startMusic(phase==='ready');void sound.unlock(false).then(()=>{if(!closed)sound.warmBicycleImpactCue();}).catch(()=>{});
  if(phase==='ready'){drive.motion.speed=0;advancePowertrain(drive.gear,0,false,0);if(practice)rival.launch(0);}
  setPhase('playing');
 }
 function pause(){
  if(!readyToDrive||overview)return;
  if(phase==='paused'){backPause();return;}
  if(phase!=='ready'&&phase!=='playing'&&phase!=='arrival')return;
  pauseFrom=phase;setPhase('paused');persistRace();
 }
 function resume(){
  if(phase!=='paused')return;
  if(pauseFrom==='ready'){setPhase('ready');return;}
  if(pauseFrom==='arrival'){sound.startMusic(false);setPhase('arrival');}else start();
 }
 const photograph=mountRacePhoto({stage:'野脊線',signal,distance:()=>drive.s,render:()=>{
  if(overview)renderer!.render(overview,overviewCamera);else paintStream();
  return renderer!.domElement;
 }});
 function onPad(action:PadAction){
  if(action==='photo'){void photograph();return;}
  if(!readyToDrive)return;
  if(exitAction(action))return;
  if(overview){if(action==='back'||action==='pause')closeSurvey();if(action==='left'||action==='right')aimSurvey(view+(action==='left'?-1:1));return;}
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
  if(overview){if(e.key==='Escape'){e.preventDefault();closeSurvey();}return;}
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
 });
 window.addEventListener('outrun:back-attempt',()=>{if(phase==='playing'||phase==='arrival')pause();else if(phase==='paused')backPause();else exit();},{signal});
 document.addEventListener('visibilitychange',()=>{previous=0;},{signal});
 window.addEventListener('pagehide',persistRace,{signal});
 try{
  if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-scene-18');
  await loadingStep(18,'正在架設野脊線','載入獨立山區地形與試駕道路。');
  renderer=new T.WebGLRenderer({antialias:!matchMedia('(pointer:coarse)').matches,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?(import.meta.env.VITE_WR_MOBILE_SCALE_TEST==='1' ? .9 : 1.15):1.4));
  get('.mountain-canvas').append(renderer.domElement);
  function resize(){renderer!.setSize(innerWidth,innerHeight);camera.aspect=overviewCamera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();overviewCamera.updateProjectionMatrix();if(phase==='paused')renderer!.render(overview??scene,overview?overviewCamera:camera);}
  resize();window.addEventListener('resize',resize,{signal});
  const parallel=import.meta.env.DEV&&integration&&wildRidgeLocalQuery().get('wrLoadParallel')==='1';
  const trace=(name:string)=>{if(import.meta.env.VITE_WR_MOBILE_TIMING==='1'||(import.meta.env.DEV&&wildRidgeLocalQuery().get('startupdiag')==='1'))performance.mark('wr-'+name);};
  // The menu's Play gesture already granted audio. Do the expensive graph,
  // sample decoding and synthesized bicycle cue while the loading card is up,
  // not on the first driving frame. Music begins on throttle.
  const audioReady=tiresReady.then(()=>{
   if(!integration||closed)return;
   void sound.unlock(false,false).catch(()=>{});
   sound.warmBicycleImpactCue();
   sound.preloadRaceMusic();
   if(grassClippings)sound.prepareGrassSurface();
  }).catch(error=>console.warn('Mountain audio warmup unavailable',error));
  trace('world-request');
  const worldJob=loadBlenderCanyon(signal,scene,(!practice||menuPractice)&&!surveyAvailable,{renderer,camera}).then(world=>{trace('world-ready');return world;});
  const prepCar=()=>{trace('car-request');return preparePlayerCarPresentation(car,signal,'canyon').then(()=>{trace('car-ready');});};
  blenderWorld=parallel?(await Promise.all([worldJob,prepCar()]))[0]:await worldJob;
  await audioReady;
  if(import.meta.env.VITE_WR_LEAF_CAPTURE==='1'){
   (await import('./wr-cedar-leaf-atlas')).captureCedarLeafAtlas(blenderWorld);
  }
  trace('world-attach-start');
  scene.add(blenderWorld);
  trace('world-attach-done');
  ranchRockfall=ranchRockfallPresentation(blenderWorld);
  trace('world-rockfall-bound');
 if((import.meta.env.DEV||import.meta.env.PROD)&&integration&&wildRidgeLocalQuery().get('wrDawn')==='1'){(await import('./wr-dawn')).setWildRidgeDawn(scene,signal);}
  if(hazardRims){hazardFill.light=scene.children.find((o):o is T.HemisphereLight=>o instanceof T.HemisphereLight);hazardFill.base=hazardFill.light?.intensity??0;}
  const world=blenderWorld;
  const dressFollowing=async()=>{
   const nextTurn=async()=>{if(roadStream){await new Promise<number>(ok=>requestAnimationFrame(ok));signal.throwIfAborted();}};

  if(import.meta.env.DEV && integration && wildRidgeLocalQuery().get('wrH3Trace')==='1'){
    const trace=(await import('./wr-h3-visibility')).h3Visibility(scene,camera,renderer!,()=>({s:drive.s,t:drive.elapsed}));
    Object.assign(window,{wrH3Trace:trace});
    signal.addEventListener('abort',()=>{trace.dispose();Reflect.deleteProperty(window,'wrH3Trace');},{once:true});
  }
  if(import.meta.env.DEV&&integration&&wildRidgeLocalQuery().get('wrFinishSite')==='1'){
   try{
    const crest=world.children.find(o=>o.name==='Wild Ridge crest');
    if(!crest)throw Error('Placed Crest missing');
    const {mountFinishSite}=await import('./wr-finish-site');
    mountFinishSite(scene,world,crest,signal);
   }catch(error){
    signal.throwIfAborted();
    console.warn('WR_FINISH_SITE retained native visual '+String(error));
   }
  }
  trace('world-leaves-start');
  if(forestLitter){if(openingLitter)await mountBakedFollowingLitter(openingLitter,signal);else try{mountForestLitter(world);}catch(error){console.warn('WR forest litter skipped',error);}}
  await nextTurn();trace('world-wildlife-start');
  let until=performance.now()+16;
  const work=roadStream?()=>performance.now()<until?undefined:nextTurn().then(()=>{until=performance.now()+16;}):undefined;
  await wildlife.installTerrain(world,work);
  await nextTurn();trace('world-creek-start');
  creek=new WildRidgeCreek(world,renderer!);
  trace('world-creek-done');
  const lookAhead=(import.meta.env.DEV||import.meta.env.PROD)&&Boolean(integration)&&wildRidgeLocalQuery().get('wrH3FinishAhead')==='1';
  await nextTurn();trace('world-finish-start');
  finishCrowd=mountainFinishCrowd(scene,world,(import.meta.env.DEV||import.meta.env.PROD)&&Boolean(integration)&&wildRidgeLocalQuery().get('wrH3R10')==='1',lookAhead);
  if((import.meta.env.DEV||import.meta.env.PROD)&&integration&&wildRidgeLocalQuery().get('wrH3R10')==='1'){
   try{
    const {mountFinishStop}=await import('./wr-r10-finish');
    mountFinishStop(world,signal,lookAhead);
   }catch(error){signal.throwIfAborted();console.warn('WR finish overlook skipped',error);}
  }
  trace('world-cloth-scan-start');
  world.traverse(obj=>{
   const mesh=obj as T.Mesh;
   const station=String(mesh.userData.name??'').match(/^Wind cloth \| (\d+) \|/)?.[1];
   if(station&&mesh.morphTargetInfluences?.length===2)
    windCloth.push({station:Number(station),weights:mesh.morphTargetInfluences});
  });
  trace('world-dressing-done');

  };
  roadStream=world.userData.followingRoad;
  if(!roadStream)await dressFollowing();
  else{
   if(forestLitter){openingLitter=mountForestLitter(world,true);wildlife.bindOpeningLitter(world);}
   const yieldFrame=()=>new Promise<number>(ok=>requestAnimationFrame(ok));
   await wildlife.installTerrain(world,()=>undefined);
   requestStage=i=>{
    if(stageLoading||followingFailed||i!==stageReady+1)return;
    return stageLoading=(async()=>{
     await yieldFrame();signal.throwIfAborted();
     const block=await roadStream!.prepareNext(i);
     if(openingLitter&&(i===3||i===4))void(async()=>{if(i===4){while(drive.s<8055){signal.throwIfAborted();await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));}trace('finish-detail-leaf-request');}signal.throwIfAborted();const owner=openingLitter;if(owner)await mountBakedFollowingLitter(owner,signal,i===3?[0,1]:[2]);signal.throwIfAborted();trace('leaf-fields-'+i+'-mounted');})().catch(error=>{if(!signal.aborted){trace('leaf-fields-'+i+'-failed');console.warn('Prepared leaf field',error);}});
     block.traverse(obj=>{const mesh=obj as T.Mesh; const station=String(mesh.userData.name??'').match(/^Wind cloth [|] ([0-9]+) [|]/)?.[1];
      if(station&&mesh.morphTargetInfluences?.length===2){windCloth.push({station:Number(station),weights:mesh.morphTargetInfluences});trace('cloth-bound');}
     });

     await yieldFrame();signal.throwIfAborted();
     if(i===2){creek=new WildRidgeCreek(block,renderer!);const {mountA5FordLead}=await import('./wr-a5-ford-lead');mountA5FordLead(world);}
     if(i===2){
      const shelves=block.children.filter(n=>n.name==='WP04_UpperFordBanks'&&n.children.length===1) as T.Group[];
      if(shelves.length!==4)throw Error('Ford native shelves missing');
      const earth:T.Mesh[]=[];block.traverse(node=>{if(node instanceof T.Mesh&&(node.name.includes('graded_banks_and_main_road_bed')||/^Terrain(?:[._]|$)/.test(node.name)))earth.push(node);});
      const {upperFordPatina}=await import('./wp04-upper-ford-patina');signal.throwIfAborted();
      const release=upperFordPatina(earth,shelves);signal.addEventListener('abort',()=>release?.(),{once:true});
      trace('ford-scenery-native-upper-bound');
     }

     if(i===2) void (async()=>{
      const safe=()=>signal.throwIfAborted();
      const wait=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      const lower=await import('./wr-lower-ford-packet');safe();
      await wait();safe();
      try{await lower.mountBakedLowerFord(world,signal,'shelf');safe();trace('ford-scenery-shelf-bound');}
      catch(error){if(!signal.aborted){trace('ford-scenery-shelf-failed');console.warn('Ford prepared shelf',error);}}
      await wait();safe();
      await wait();safe();
      try{await lower.mountBakedLowerFord(world,signal,'decor');safe();trace('ford-scenery-decor-bound');}
      catch(error){if(!signal.aborted){trace('ford-scenery-decor-failed');console.warn('Ford prepared decor',error);}}
     })().catch(error=>{if(!signal.aborted)console.warn('Ford scenery job',error);});


     if(i===4){

      const atStation=async(s:number,name:string)=>{
       while(drive.s<s){
        signal.throwIfAborted();
        await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
       }
       signal.throwIfAborted();trace('finish-detail-'+name+'-request');
      };
      const root=import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/';
      const read=async(name:string)=>{
       const response=await fetch(root+name,{signal});
       if(!response.ok)throw Error('Prepared finish asset '+name+' unavailable');
       const data=new Uint8Array(await response.arrayBuffer());
       const json=data[0]===31&&data[1]===139?new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(data);
       return json.json();
      };
      const attach=(host:T.Object3D,o:T.Object3D,map?:T.Texture)=>{
       host.add(o);signal.addEventListener('abort',()=>{
        o.removeFromParent();const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
        o.traverse(n=>{if(n instanceof T.Mesh){geometries.add(n.geometry);for(const m of [n.material].flat())materials.add(m);if(n instanceof T.InstancedMesh)n.dispose();}});
        geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());map?.dispose();
       },{once:true});
      };
      void atStation(7180,'static').then(()=>read('crest-finish-static-v1.json.gz')).then(p=>{
       signal.throwIfAborted();
       if(p.version!==1||p.finish!==FINISH||p.spectators?.length!==19)throw Error('Finish route/people package mismatch');
       const loader=new T.ObjectLoader();
       attach(world,loader.parse(p.objects.turnout));
       attach(world,loader.parse(p.objects.world));
       attach(block,loader.parse(p.objects.local));
       finishCrowd=mountainFinishCrowd(scene,world,true,true,p.spectators);
       if(!finishCrowd)throw Error('Prepared finish crowd missing');
       trace('finish-static-regional-mounted');
      }).catch(error=>{if(!signal.aborted){trace('finish-static-regional-failed');console.warn('WR finish overlook skipped',error);}});
      void atStation(7600,'yard').then(()=>read('crest-yard-static-v1.json.gz')).then(async p=>{
       signal.throwIfAborted();
       if(p.version!==1)throw Error('Bad finish yard');
       const yard=new T.ObjectLoader().parse(p.object);
       const map=await new T.TextureLoader().loadAsync(root+'crest-yard-packed-shale-v1.png');
       signal.throwIfAborted();
       let maps=0;
       yard.traverse(n=>{if(n instanceof T.Mesh)for(const m of [n.material].flat()){
        const desc=m.userData.preparedMap;
        if(desc?.name!=='crest-yard-packed-shale-v1.png')continue;
        Object.assign(map,{colorSpace:desc.colorSpace,flipY:desc.flipY,wrapS:desc.wrapS,wrapT:desc.wrapT,minFilter:desc.minFilter,magFilter:desc.magFilter,rotation:desc.rotation,channel:desc.channel,anisotropy:desc.anisotropy});
        map.offset.fromArray(desc.offset);map.repeat.fromArray(desc.repeat);map.needsUpdate=true;
        if(m instanceof T.MeshStandardMaterial){m.map=map;m.needsUpdate=true;maps++;}
       }});
       if(!maps){map.dispose();throw Error('Prepared finish yard material missing');}
       attach(block,yard,map);trace('finish-yard-mounted');
      }).catch(error=>{if(!signal.aborted){trace('finish-yard-failed');console.warn('Prepared finish yard skipped',error);}});
     }

     signal.throwIfAborted();
     await renderer!.compileAsync(block,camera,scene);signal.throwIfAborted();
     stageReady=i;trace('segment-'+i+'-drivable');
    })().catch(error=>{if(!signal.aborted){followingFailed=true;trace('segment-following-error');console.error('WR next road unavailable',error);}}).finally(()=>{stageLoading=undefined;});
   };
   if(resumeSaved||menuPractice)await prepareThrough(drive.s,drive.motion.speed);
  }
  await loadingStep(63,'正在準備車輛','載入跑車與兩位主角。');
  if(!parallel)await prepCar();
  boreCarLight=cedarBoreCarLight(car);
  if(views)gallery=cedarGalleryStations();
  exhaust=new ExhaustEffects(car.userData.exhaustOutlets??[]);
  await loadingStep(88,'正在檢查出發位','方向、油門、煞車準備完成。');
  trace('first-draw-start');timer.update(clock,drive.elapsed,drive.s,startStation);draw(0,0);trace('first-draw-end');
  trace('gpu-request');await renderer.compileAsync(scene,camera);trace('gpu-compiled');
  // compileAsync links programs, but Three still reflects their uniforms lazily
  // on the first draw. Finish that work behind the loading card so the first
  // moving frame does not wait on the GPU when a not-yet-visible material enters.
  if(integration)for(const program of renderer.info.programs??[])program.getUniforms();
  warmImpactSparks(renderer,scene,camera,vehicleSparks);
  trace('ready-frame');readyToDrive=true;setPhase(resumeSaved?'paused':'ready');
  loadingFinished();
  if(practice&&!menuPractice)start();
  raf=requestAnimationFrame(frame);
 }catch(error){dispose();throw error;}
 function paintStream(){renderer!.render(scene,camera);}
 function draw(dt:number,ds:number){
  const {s,motion:m}=drive, road=sample(s),x=m.lateral;
  if(integration)bridgeState(drive.elapsed,s,reducedChaseMotion.matches);showCheckpoints(s);
  updateStationedFleet(s,drive.elapsed,drive.incidents);
  boreWeather.update(s,drive.elapsed);
  dawnMist?.update(s,x,m.speed,drive.elapsed,phase==='playing',rival.actors());
  worksites.update(s,drive.elapsed,reducedChaseMotion.matches);creek?.update(dt);
  for(const {station,weights} of windCloth){
   if(Math.abs(station-s)>260)continue;
   const breeze=reducedChaseMotion.matches?0:Math.sin(drive.elapsed*5.4+station*.032)*(.75+.22*Math.sin(drive.elapsed*1.2));
   weights[0]=Math.max(0,breeze);weights[1]=Math.max(0,-breeze);
  }
  mobileTrafficCue?.begin();
  const trafficCue=phase==='playing'?mobileTrafficCue:undefined;
  traffic.update(s,drive.elapsed,trafficCue);
  raceTraffic.update(s,drive.elapsed,trafficCue);
  mobileTrafficCue?.finish();
  boreCarLight?.at(s);
  car.position.set(...point(s,x,.045));
  car.rotation.set(-Math.atan(road.grade),worldYaw(road.heading+m.heading+m.rotation),road.bank+rivieraBodyRoll(-m.steering),'YXZ');
  const brake=phase==='arrival'?1:input.pedal('brake',pad.braking);
  car.userData.motion.advance(ds,m.steering,dt,0,0,brakeSkid(m.speed,brake));
  car.userData.motion.render();
  shadow.position.set(...point(s,x,.027));shadow.quaternion.copy(roadRotation.setFromEuler(roadEuler.set(-Math.atan(road.grade),worldYaw(road.heading),road.bank))).multiply(shadowBase);
  const chaseActive=(phase==='playing'||phase==='arrival')&&!reducedChaseMotion.matches;
  chase.begin(s,x);
  if(chaseActive&&m.speed>39&&Math.abs(cameraOrbit.angle)<.025)
   for(const a of rival.actors())if(a.finishTime===null)chase.consider(a.id,a.station,a.x);
  const motion=chase.step(m.speed,phase==='arrival'?0:rawSteering,dt,chaseActive);
  const material=roadSurface(road.z,x,road.y,road.heading);
  const ride=arcadeSurfaceRide(s,m.speed,chaseActive&&material.audio>=3?material.loose:0,0);
  const [bridgeHeave,bridgePitch]=bridgeChassis(road.z);
  car.userData.applyChassisMotion(motion.bodyY+ride.heave+bridgeHeave,motion.bodyPitch+ride.pitch+bridgePitch);
  views.prepare();
  const rig=arcadeChase(m.speed,x,m.heading,m.rotation,handset);
  const fov=phase==='ready'?rig.fov:followArcadeFov(camera.fov,rig.fov,dt);
  if(Math.abs(fov-camera.fov)>.012){camera.fov=fov;camera.updateProjectionMatrix();}
  // In the tight switchbacks a full phone look-ahead can aim across the
  // hairpin, pushing the tail below the near edge. Ease the target back
  // with the road's heading change, leaving the focal length unchanged.
  let verticalLimit=touring ? .59 : .78;
  if(handset){
   const turn=Math.abs(sample(s+rig.ahead*.5).heading-sample(s-rig.behind).heading);
   const tight=T.MathUtils.smoothstep(turn,.28,.65);
   rig.ahead-=14*tight;
   verticalLimit=T.MathUtils.lerp(verticalLimit,.59,tight);
  }
  poseArcadeChase(rig,s,cameraRoad,camera.position,focus,car.position,camera.fov,camera.aspect,verticalLimit);
  views.adapt(dt,s,m.speed,brake,cameraRoad,camera.position,focus,handset,!overview);
  cameraOrbit.apply(orbitTargets,car.position);
  camera.lookAt(focus);
  if(chaseActive&&Math.abs(cameraOrbit.angle)<.025){
   const target=chase.target,atEye=sample(s-rig.behind);
   if(target.active)chaseAnchor.fromArray(point(target.distance,target.lateral,.77));
   chase.apply(camera,focus,target.active?chaseAnchor:null,chaseRight.set(-Math.cos(atEye.heading),0,-Math.sin(atEye.heading)));
  }
  views.frame(dt,m.speed,chase.motion,handset,true,
   gallery?7.95-Math.abs(x)+Math.max(0,gallery[0]-s-11,s-gallery[1]-11)*.09:undefined);
  levelChaseCamera(camera,car,phase==='playing'&&!overview?input.cameraRoll:0,views.protectTail);
  rival.present(s,dt,camera,innerHeight,timerBounds);
  speedHud.update(m.speed*3.6,drive.gear);
  if(zone.textContent!==road.name)zone.textContent=road.name;
  if(integration)updateIntegratedWorld(blenderWorld,drive.elapsed,road.z);
  ranchRockfall?.draw(drive.ranchRockfall,reducedChaseMotion.matches);
  const cedarSlab=blenderWorld&&cedarLaneRockMesh(blenderWorld);
  if(cedarSlab&&(drive.cedarRock.age>=0||cedarSlab.position.lengthSq()>0)){
   const shift=cedarRockOffset(drive.cedarRock);
   cedarSlab.position.set(shift.x,shift.y,shift.z);
  }
  if(hazardRims){
   hazardView.width=innerWidth;hazardView.height=innerHeight;
   const active=phase==='playing'&&!overview;
   hazardRims.begin(camera,hazardView,active);
   if(hazardFill.light){
    // Lift the existing sky fill around the Cedar encounter, keeping dawn color,
    // sun direction and shade elsewhere. No new light or shader state.
    const distance=deerStation===null?Infinity:Math.abs(s-deerStation+35);
    hazardFill.light.intensity=hazardFill.base*(1+.18*(1-T.MathUtils.smoothstep(distance,45,145)));
   }
   if(active){
    wildlife.visitCollisionAnimals(addAnimalCue);
    raceTraffic.visitCollisionCyclists(s,drive.elapsed,hazardRims.add);
    const fall=drive.ranchRockfall;
    if(ranchRockfall&&!fall.contact&&fall.age!==null){
     const rock=ranchRockfallPose(ranchRockfall.track,fall.age);
     if(rock.station>=s-5&&rock.station<s+180&&overlapsTravelLane(sample(rock.station),rock.u,1.45))hazardRims.add(rock.x,rock.y,rock.z,1.45,1.35,180);
    }
    for(const o of obstacles){
     if(o.kind==='breakdown'||o.at<s-3||o.at>s+190)continue;
     const h=o.kind==='boulder'?Math.min(3.05,Math.max(.95,o.width*.58)):o.kind==='slide'?1.12:1.40;
     const [hx,hy,hz]=point(o.at,o.u,h*.52);
     if(o===h3LaneRock&&drive.cedarRock.age>=0){
      const shift=cedarRockOffset(drive.cedarRock);
      const normal=sample(o.at).heading;
      const lateral=o.u-shift.x*Math.cos(normal)-shift.z*Math.sin(normal);
      if(overlapsTravelLane(sample(o.at),lateral,o.width))hazardRims.add(hx+shift.x,hy+shift.y,hz+shift.z,Math.max(.65,o.width),h,190);
     }else if(overlapsTravelLane(sample(o.at),o.u,o.width))hazardRims.add(hx,hy,hz,Math.max(.65,o.width),h,190);
    }
    for(const o of drive.incidents){
     if(o.station<s-2||o.station>s+170||!overlapsTravelLane(sample(o.station),o.lateral,o.width))continue;
     const [hx,hy,hz]=point(o.station,o.lateral,.91);
     hazardRims.add(hx,hy,hz,o.width,1.82,170);
    }
   }
   hazardRims.end();
  }

  if(phase==='paused')return;
  const fordHint=s>=fordHintStart&&s<fordHintEnd&&phase==='playing';
  const text=fordHint?'← 賽道往左 · 溪床路線':'';
  if(fordHint)notice.dataset.route='ford';else delete notice.dataset.route;
  if(text&&notice.textContent!==text)notice.textContent=text;notice.hidden=!text||phase==='finish'||phase==='timeout';
 }
 function frame(now:number){
  if(closed)return;
  const dt=previous?Math.min(.05,(now-previous)/1000):0;previous=now;
  pad.poll(phase==='finish'||phase==='timeout'?'result-menu':phase==='playing');if(closed)return;
  if(phase==='playing'&&!practice)playStats.frame(now,drive.s,device,input.usingTilt);
  if(phase==='paused'){raf=requestAnimationFrame(frame);return;}
  cameraOrbit.advance(pad.orbitAxis,dt,phase==='playing'&&!overview&&document.hasFocus()&&!document.hidden);
  let ds=0;passImpactId=undefined;
  if(phase==='playing'&&roadStream){
   const boundaries=roadStream.boundaries;
   const current=boundaries.reduce((section,at)=>section+Number(drive.s>=at),0);
   const entry=current===0?0:boundaries[current-1];
   if(current<boundaries.length&&drive.s>=entry+300)requestStage?.(current+1);
   const hold=stageReady<=current&&current<boundaries.length&&drive.s+Math.max(45,drive.motion.speed*.8)>=boundaries[current];
   if(hold!==streamHeld){streamHeld=hold;performance.mark('wr-segment-hold-'+(hold?'start':'end'));}
   if(hold){draw(0,0);notice.textContent=followingFailed?'下一段載入失敗，請返回重試':'正在準備下一段道路';notice.hidden=false;paintStream();raf=requestAnimationFrame(frame);return;}
  }
  if(phase==='playing'){
   input.update(dt,drive.motion.speed,drive.motion.lateral);
   // Easy takes the same raw, continuous axis as Coast; legacy detents are display-only.
   rawSteering=input.arcadeAxis;
   const gas=input.pedal('gas',pad.throttle),brake=input.pedal('brake',pad.braking);
   const safe=wildlife.avoidanceSpeed(drive.s,drive.motion.lateral,drive.motion.speed);
   // Warn, then let the driver choose to yield or steer. Contact is resolved
   // on the same swept update as the car rather than after rendering.
   const warning=Number.isFinite(safe);
   deerWarning=warning;
   const brakeDemand=brake;
   const lastGear=drive.gear.gear,lastRpm=drive.gear.rpm;
   let remaining=dt;
   while(remaining>1e-6&&phase==='playing'){
    const h=Math.min(remaining,1/100);remaining-=h;
    const {s:old,elapsed:start,hit}=drive,oldX=drive.motion.lateral,oldSpeed=drive.motion.speed;
    const headingBefore=drive.motion.heading+drive.motion.rotation;
    const previousRailUntil=drive.railUntil;
    if(integration)bridgeState(drive.elapsed,drive.s,reducedChaseMotion.matches);
    ds+=advanceMountain(drive,h,rawSteering,gas,brakeDemand,ranchRockfall?.track);
    const railSide=drive.railSide,rail=sample(drive.s);
    if(railSide&&!(rail.z>=map.detour[0]&&rail.z<=map.detour[1])){
     const edge=halfForSide(rail,railSide)+rail.shoulder+(integration?cedarGrassExtra(rail.z,railSide):0);
     const extent=playerEdgeReach(drive.motion.heading+drive.motion.rotation);
     const newRail=drive.railUntil!==previousRailUntil;
     if(newRail||(drive.motion.speed>8&&railSide*drive.motion.lateral>=edge-extent-.09&&drive.elapsed>=nextRailSpark)){
      sparkOrigin.fromArray(point(drive.s,railSide*(edge-.06),.49));
      sparkRight.set(-Math.cos(rail.heading),0,-Math.sin(rail.heading));
      const ahead=point(drive.s+1,0),here=point(drive.s,0);sparkTangent.set(ahead[0]-here[0],0,ahead[2]-here[2]).normalize();
      vehicleSparks.burst(drive.elapsed,sparkOrigin,sparkRight,sparkTangent,newRail?.68:.26,'metal',drive.motion.speed,-railSide*.55);
      nextRailSpark=drive.elapsed+.095;
     }
    }
    if(drive.rockfallHit)wildlife.rockfallImpact(drive.rockfallHit.z,drive.rockfallHit.at,drive.elapsed,drive.rockfallHit.speed);
    if(hit!==drive.hit){

     const railShake=drive.railSide ? .28*mountainHairpin(drive.s) : 0;
     chase.kick(.72-railShake,-Math.sign(drive.motion.lateral));
     if(drive.lastHit==='賽事路障')sound.coneHit(drive.motion.speed);
     else sound.impact(.72,drive.lastHit.includes('故障車')?'vehicle':'guardrail');
    }
    const contact=wildlife.hitPlayer(old,oldX,drive.s,drive.motion.lateral,drive.elapsed,oldSpeed,start);
    if(contact){
     const m=drive.motion,force=Math.min(.94,.29+m.speed*.012);
     m.speed*=.67-force*.14;m.heading-=contact.side*.09;
     easySlideContact(m,.8);drive.hit++;drive.lastHit='撞到鹿群　減速';
     chase.kick(force,-contact.side);sound.impact(force,'wildlife');
    }
    roadProps.length=0;
    for(const {o,prop} of solids){
     if(o===h3LaneRock){
      const shift=cedarRockOffset(drive.cedarRock),heading=sample(o.at).heading;
      prop.x=o.u-shift.x*Math.cos(heading)-shift.z*Math.sin(heading);
      prop.s=o.at-shift.x*Math.sin(heading)+shift.z*Math.cos(heading);
     }
     roadProps.push(prop);
    }
    wildlife.trafficAnimals(drive.elapsed,roadProps);
    if(ranchRockfall)trafficRockfall(ranchRockfall.track,drive.ranchRockfall,roadProps);
    const rivalSegments=stepWildRidgeTrafficFrame(drive.elapsed-start,drive.elapsed,drive.s,drive.motion.speed,drive.incidents,
     raceTraffic,traffic,rival,drive.motion.lateral,roadProps,warnTraffic);
    const contactYaw=(headingBefore+drive.motion.heading+drive.motion.rotation)*.5;
    const rivalContact=rival.hitPlayer(old,oldX,drive.s,drive.motion.lateral,contactYaw);
    if(rivalContact){
     ds+=rivalContact.safeS-drive.s;drive.s=rivalContact.safeS;drive.motion.lateral=rivalContact.safeX;
     if(!rivalContact.fresh&&rivalContact.strike.contactKind==='rear'&&rivalContact.strike.playerIsTrailing)
      drive.motion.speed=Math.min(drive.motion.speed,rivalContact.strike.speed);
    }
    const mixedContact=rivalContact?null:raceTraffic.hitPlayer(old,oldX,drive.s,drive.motion.lateral,start,drive.elapsed,contactYaw);
    const roadContact=rivalContact?null:mixedContact??traffic.hitPlayer(old,oldX,drive.s,drive.motion.lateral,start,drive.elapsed,contactYaw);
    if(roadContact){
     ds+=roadContact.safeS-drive.s;drive.s=roadContact.safeS;drive.motion.lateral=roadContact.safeX;
     if(!roadContact.fresh&&roadContact.contactKind==='rear'&&roadContact.playerIsTrailing){
      const m=drive.motion,edge=sample(drive.s);
      m.lateral=Math.max(-edge.leftHalf+1,Math.min(edge.rightHalf-1,m.lateral-roadContact.side*h*Math.min(4,m.speed*.12)));
      if(roadContact.speed===0)bumperUntil=drive.elapsed+.14;
     }
    }
    // Bridge the 4.5 cm gap left by the contact solver while crawling.
    if(drive.elapsed<=bumperUntil&&drive.motion.speed<3&&!rivalContact){
     const edge=sample(drive.s),slide=bumperSlide(drive.motion.steering,gas,0,h);
     drive.motion.lateral=Math.max(-edge.leftHalf,Math.min(edge.rightHalf,drive.motion.lateral+slide));
    }
    const vehicle=rivalContact?rivalContact.fresh?{...rivalContact.strike,applyTarget:rivalContact.applyTarget}:null:
     roadContact?.fresh?roadContact:null;
    const event=vehicle??rivalContact?.strike??roadContact;
    if(event&&(vehicle||event.contactKind==='side'&&drive.motion.speed>7&&drive.elapsed>=nextScrapeSpark)){
      const s=drive.s,x=drive.motion.lateral,heading=sample(s).heading,side=event.side;
      sparkOrigin.fromArray((rivalContact?.sparkPoint??point(s+(event.contactKind==='rear'?2.12:0),x+side*(event.contactKind==='side'?.94:.25),.57)) as [number,number,number]);
      sparkRight.set(-Math.cos(heading),0,-Math.sin(heading));
      const ahead=point(s+1,x),here=point(s,x);sparkTangent.set(ahead[0]-here[0],0,ahead[2]-here[2]).normalize();
      const sparkCarry=drive.motion.speed;
      const sparkStrength=vehicle?Math.min(.96,.53+Math.abs(drive.motion.speed-event.speed)*.017):.24;
      vehicleSparks.burst(drive.elapsed,sparkOrigin,sparkRight,sparkTangent,sparkStrength,'metal',sparkCarry,event.contactKind==='rear'?0:event.side,!vehicle);
      nextScrapeSpark=drive.elapsed+.09;
    }
    if(vehicle){
     passImpactId=rivalContact?rivalContact.strike.id:mixedContact?mixedContact.id:'highway:'+roadContact!.id;
     const m=drive.motion,big=vehicle.kind==='bus',twoWheels=vehicle.kind==='bicycle'||vehicle.kind==='motorcycle';
     if(!rivalContact&&!twoWheels)warnTraffic(drive.elapsed,drive.elapsed,0,vehicle.side*2,big,true);
     const force=mountVehicleImpact(m,vehicle,!!rivalContact);vehicle.applyTarget(force);drive.hit++;
     drive.lastHit=big?'碰撞大客車':vehicle.kind==='bicycle'?'碰撞自行車':vehicle.kind==='motorcycle'?'碰撞重機':'碰撞民車';
     chase.kick(force,-vehicle.side);sound.impact(force,twoWheels?'soft':'vehicle');
    if(twoWheels)sound.bicycleImpactCue(vehicle.id,force,vehicle.side);
    }
    const e=stepPresentedCheckpoint(timer,checkpointCue,clock,old,drive.s,start,drive.elapsed,rivalSegments);
    if(rival.passed(drive.s)){
     const gesture=car.userData.motion.onRivalPass();if(gesture)sound.passengerCue(gesture);
    }
    if(e?.kind==='finish'){
     drive.s=FINISH;drive.elapsed=e.time;
     arrival=createArrival(drive.motion.speed,END-FINISH);setPhase('arrival');
    }else if(e?.kind==='timeout'){drive.elapsed=e.time;drive.s=e.at;drive.motion.speed=0;setPhase('timeout');}
   }
   timer.update(clock,drive.elapsed,drive.s,startStation);
   if(drive.elapsed-lastPersist>=1)persistRace();
   if(phase==='playing'){
    const m=drive.motion;
    const p=sample(drive.s);
    const lock=brakeSkid(m.speed,brakeDemand),drift=driftTrailIntensity(m.rotation);
    let leafWheels=0,wetWheels=0;
    contacts.forEach((c,i)=>{
     const x=m.lateral+(i%2===0?-.89:.89),s=drive.s+(i<2?-1.25:1.36);
     const surface=point(s,x);c.surface![0]=surface[0];c.surface![1]=surface[1];c.surface![2]=surface[2];
     const matRoad=sample(s),material=roadSurface(matRoad.z,x);
     const side=(roadSurface(matRoad.z,x+.40).lift-roadSurface(matRoad.z,x-.40).lift)/.80;
     const along=(point(s+.60,x)[1]-point(s-.60,x)[1])/1.20;
     const sx=Math.cos(matRoad.heading),sz=Math.sin(matRoad.heading);
     const nx=side*sx+along*sz,nz=side*sz-along*sx,norm=Math.hypot(nx,1,nz);
     const normal=c.normal??(c.normal=[0,1,0]);
     normal[0]=nx/norm;normal[1]=1/norm;normal[2]=nz/norm;
     if(h3Repair?leafCoverAt(matRoad.z,x):material.audio===5)leafWheels++;
     if(litterHits){
      litterHits[i]=c.gap!==null && Math.abs(c.gap)<=.12?Math.max(litterDepth(s,x),forestLitter&&wildlife.hasForestLitter()?extraLitterDepth(s,x):0):0;
      leafWheels+=litterHits[i];
     }
     if(grassClippings)grassHits[i]=c.gap!==null&&Math.abs(c.gap)<=.12?cedarGrassContact(matRoad.z,x,halfForSide(matRoad,1)):0;
     c.dustWeight=grassClippings?1-Math.min(1,grassHits[i]*1.45):1;
     c.onRoad=Math.abs(x)<halfForSide(p,x);c.roadDust=material.audio===3?.56:0;
     const water=material.waterDepth??0;
     const nearWater=matRoad.z>=map.detour[0]-10&&matRoad.z<=map.detour[1]+10;
     const grounded=Math.abs(c.gap??1)<.23;
     if(grounded&&water>0)wetWheels+=Math.min(1,water/.094);
     if(nearWater)fordSpray.wheel(c.name,drive.elapsed,grounded?{distance:s,x,surface,speed:m.speed,side:i%2===0?-1:1}:null);
    });
    fordSpray.update(drive.elapsed,renderer!.domElement.height);
    sound.fordSplash(m.speed,wetWheels);
    tireFx.update(drive.elapsed,m.speed,lock,contacts,1,Math.max(lock,drift),drift,lock);
    dust.update(drive.elapsed,m.speed,0,contacts,.6);
    wildlife.update(drive.s,m.lateral,m.speed,drive.elapsed,reducedChaseMotion.matches,litterHits,contacts);
    car.userData.brakeLights?.set(brakeDemand>.22);
    if(isHighRevUpshift(lastGear,drive.gear.gear,gas>.1,brake>.1,lastRpm))exhaust?.burst(drive.elapsed,lastRpm);
    exhaust?.update(drive.elapsed,true);
    const material=roadSurface(p.z,m.lateral);
    const grassWheels=grassClippings?grassHits[0]+grassHits[1]+grassHits[2]+grassHits[3]:0;
    const dirtWheels=grassWheels>0?contacts.reduce((n,c)=>n+(c.onRoad===false?(c.dustWeight??1):0),0):Math.abs(m.lateral)>halfForSide(p,m.lateral)?2:0;
    sound.surface(m.speed,dirtWheels,dt,(material.audio===3?.72:material.audio===4?.32:0)*(1-Math.min(1,grassWheels/2)));
    sound.leafRoll(m.speed,leafWheels,drive.elapsed);
    if(grassClippings)sound.grassRoll(m.speed,grassWheels,drive.elapsed);
    grassClippings?.update(drive.elapsed,m.speed,p.heading+m.heading,contacts,grassHits);
    sound.worksiteAmbience(worksiteAudioMix(drive.s,m.lateral),drive.elapsed);
    sound.musicScene(Math.min(3,Math.floor(drive.s/FINISH*4)));
    sound.update(m.speed,Math.abs(m.rotation)*2.3,gas,dt,{...drive.gear,offRoad:Math.abs(m.lateral)>halfForSide(sample(drive.s),m.lateral),slipAngle:m.rotation,brakeSlip:brakeSkid(m.speed,brake)});
   }
  }else if(phase==='arrival'&&arrival){
   rival.step(dt,drive.s,drive.motion.speed);
   const travel=stepArrival(arrival,dt),m=drive.motion,wasAt=drive.s;
   drive.s=FINISH+travel.offset;ds=drive.s-wasAt;m.speed=travel.speed;
   const settle=Math.exp(-7*dt);m.heading*=settle;m.rotation*=settle;m.steering*=settle;rawSteering=0;
   advancePowertrain(drive.gear,m.speed,false,dt,touring);
   car.userData.brakeLights?.set(!travel.stopped);
   const lock=brakeSkid(m.speed,1),road=sample(drive.s);
   contacts.forEach((contact,i)=>{
    const x=m.lateral+(i%2===0?-.89:.89),s=drive.s+(i<2?-1.25:1.36);
    const p=point(s,x);contact.surface!.splice(0,3,...p);contact.onRoad=Math.abs(x)<halfForSide(road,x);
   });
   tireFx.update(drive.elapsed+arrival.age,m.speed,lock,contacts,1,lock,0,lock);
   sound.update(m.speed,0,0,dt,{...drive.gear,offRoad:false,slipAngle:0,brakeSlip:lock});
   exhaust?.update(drive.elapsed+arrival.age,false);
   if(travel.stopped)setPhase('finish');
  }
  crowdTime+=dt;
  finishCrowd?.(drive.s,crowdTime,phase==='finish'?crowdTime-crowdCheerAt:-1);
  if(integration){const z=sample(drive.s).z;sound.alpineAmbience(drive.elapsed,z-integration.ranch.z,z<integration.regions[1].entryZ-35&&(phase==='playing'||phase==='arrival'));}
  if(overview)renderer!.render(overview,overviewCamera);
  else {vehicleSparks.update(drive.elapsed+(arrival?.age??0),sparkOrigin,sparkRight,sparkTangent,0,drive.motion.speed);draw(phase==='playing'||phase==='arrival'?dt:0,ds);wildlife.presentNearLeaves(camera,!reducedChaseMotion.matches);paintStream();}
  if(phase==='playing'&&!overview){
   const {s,elapsed,motion:m}=drive,p=sample(s),cx=Math.cos(p.heading),sz=Math.sin(p.heading);
   const origin=point(s,0);passActors.length=0;
   const add=(id:PassId,type:number,width:number,at:number,wx:number,wy:number,wz:number)=>{
    if(Math.abs(at-s)>90||Math.abs(wy-origin[1])>6)return;
    const dx=wx-origin[0],dz=wz-origin[2],lateral=-dx*cx-dz*sz;
    if(Math.abs(lateral-m.lateral)>=10)return;
    passActors.push({id,type,width,distance:at,lateral,visible:true});
   };
   raceTraffic.visitPassActors(s,elapsed,add);
   for(const a of traffic.inspect())if(a.visible&&a.opacity>.25)add('highway:'+a.id,a.kind==='bus'?1:0,a.kind==='bus'?2.35:1.8,stationAtZ(a.z),a.x,a.y,a.z);
   for(const a of rival.actors())if(a.finishTime===null&&a.station>s-20&&a.station<s+90)
    passActors.push({id:a.id,type:0,distance:a.station,lateral:a.x,visible:true,rival:true,width:2.16});
   const yaw=m.heading+m.rotation;
   sound.spatialPass(elapsed,s,m.lateral,playerProjectedHalfWidth(yaw),passActors,passImpactId);
  }else if(phase==='arrival')sound.suspendPassBy();
  if(import.meta.env.VITE_WR_LEAF_TEST_AT&&blenderWorld){
   const leaf=blenderWorld.getObjectByName('Cedar exit leaf carpet');
   Object.assign(window,{wrLeafTestPosition:{station:drive.s,eye:camera.position.toArray(),road:point(drive.s,drive.motion.lateral),visible:leaf?.visible,layers:leaf?.layers.mask,wildlife:wildlife.inspect()}});
  }
  if(import.meta.env.VITE_WR_MOBILE_RENDER_COUNTERS==='1'&&phase==='playing'&&renderer){
   const w=window as Window&{wrMobileRenderSample?:{at:number;ratio:number;size:number[];calls:number;triangles:number}};
   const now=performance.now();if(now-(w.wrMobileRenderSample?.at??-Infinity)>1000)w.wrMobileRenderSample={at:now,...renderer.info.render,ratio:renderer.getPixelRatio(),size:[renderer.domElement.width,renderer.domElement.height]};
  }
  if(import.meta.env.DEV&&!overview)(window as Window & {canyonBenchmarkFrame?:(canvas:HTMLCanvasElement,metrics:{calls:number;triangles:number})=>void}).canyonBenchmarkFrame?.(renderer!.domElement,renderer!.info.render);
  raf=requestAnimationFrame(frame);
 }
 if(import.meta.env.VITE_WR_STAGED_FULL_QA==='1')Object.assign(window,{wrQaRoute:await import('./canyon-road')});
 if(import.meta.env.DEV){
  (window as Window & {mountainRaceFixture?:(station:number,speed?:number,lateral?:number)=>void}).mountainRaceFixture=(station,speed=0,lateral=0)=>{
   if(phase!=='playing'||!Number.isFinite(station)||!Number.isFinite(speed)||!Number.isFinite(lateral))return;
   const at=T.MathUtils.clamp(station,0,FINISH-.01);
   drive=createMountainDrive();drive.s=at;drive.motion.speed=Math.max(0,speed);drive.motion.lateral=lateral;
   clock=startCheckpointRace(gates,at);timer.reset();timer.update(clock,0,at,0);
  };
  if(integration)Object.assign(window,{wrProbe(x:number,y:number){
   const ray=new T.Raycaster();camera.updateMatrixWorld();scene.updateMatrixWorld(true);
   ray.setFromCamera(new T.Vector2(x,y),camera);
   return ray.intersectObject(blenderWorld!,true).slice(0,4).map(h=>({name:h.object.name,parent:h.object.parent?.name,world:h.point.toArray(),distance:h.distance,face:h.faceIndex,material:h.object instanceof T.Mesh?(Array.isArray(h.object.material)?h.object.material[h.face?.materialIndex??0]?.name:h.object.material.name):null,materialIndex:h.face?.materialIndex??null,node:h.object.userData.name??null}));
  }});
  (window as Window & {mountainGreybox?:unknown}).mountainGreybox=()=>({phase,practice,startStation,drive:{...drive,motion:{...drive.motion}},clock:{...clock},profile:EASY_HANDLING_PROFILE,events:{...wildlife.inspect(),deerWarning,boreCarLight:boreCarLight?.inspect(),boreWeather:boreWeather.inspect(),worksites:worksites.inspect(drive.s),creek:creek?.inspect(),fordSpray:fordSpray.inspect(),grassClippings:grassClippings?.inspect()??0},chase:{...chase.motion},audio:sound.inspect(),traffic:raceTraffic.inspect(drive.s,drive.elapsed),highwayTraffic:traffic.inspect(),rival:rival.inspect(),vehicleSparks:vehicleSparks.inspect(),worldPosition:car.position.toArray(),cameraPosition:camera.position.toArray(),cameraAim:focus.toArray(),cameraFov:camera.fov,carFrame:new T.Vector3().copy(car.position).project(camera).toArray(),car:document.documentElement.dataset.playerCar});
 }
}
