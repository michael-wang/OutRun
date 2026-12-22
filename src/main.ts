import {touring,mandarin} from './touring';
import {playerHalf,playerProjectedHalfWidth} from './player-footprint';
import {confirmExit,exitAction} from './arcade/exit-confirm';
import './arcade/race-ready.css';
import {freezeControls,racePhasePresentation,type RacePhase} from './arcade/race-phase';
import {mountThrottleStart} from './arcade/race-ready';
import {preparePlayerCarPresentation} from './player-car-presentation';
import {coastSurfaceAt,coastSurfaceRide,coastVehicleRide} from './coast-surface-profile';
import {coastPuddleAt,CoastFarmSuspension} from './coast-farm-puddles';
import {CoastFarmSpray} from './coast-farm-spray';
import {CoastMobileResolution} from './coast-performance';
import {farmProbeDepartureAt,farmProbePrefetchAt,CoastFarmProbes,farmProbeTime} from './coast-farm-probes';
import {COAST_FARM_REFLECTION_LAYER} from './coast-farm-reflection-layer';
import {mountCheckpointHud,stepPresentedCheckpoint} from './arcade/checkpoint-hud';
import './arcade/checkpoint-hud.css';
import {coastRunoffWidth} from './coast-runoff';
import {coastBeachHeight} from './scenery-cross-section';
import {EASY_HANDLING_PROFILE} from './arcade/flow-driving';
import './arcade/driver-dial.css';
import './arcade/race-hud-actions.css';
import {raceHudFullscreenIcon,raceHudPauseIcon} from './arcade/race-hud-actions';
import {brakeSkid,rivieraWheelInput} from './arcade/motion';
import {levelChaseCamera} from './arcade/tilt-camera';
import {mountDrivingViews} from './arcade/driving-views';
import {arcadeChase,followArcadeFov,poseArcadeChase,type ChaseRoadPoint} from './arcade/chase-rig';
import {ArcadeChaseFeel} from './arcade/chase-feel';
import {steeringFace,pedalIcon} from './driving-control-faces';
import {CoastDriver,updateCoastFootprint} from './coast-driver';
import {kentingPlaced} from './kenting-installation';
import {beach2,BEACH2_INCIDENT_SIGHTLINE} from './beach2-profile';
import {DeparturePreparation} from './departure-preparation';
import {configureKentingCoast,beachMacro,sunsetRoute,sunSide,beachLife,beachVista,beachFlow,coastClose,beachPlan} from './beach-macro';
import {coastLampPoleShadowsActive} from './coast-lamp-lighting';
import {mountCoastStaticProps} from './content/coast-static-props';
import {coastStaticStage} from './content/stage-data';
import {COAST_STAGE,COAST_RUNTIME_IDENTITY} from './content/coast-stage';
import {coastGameplayAt,coastFeedbackPhases} from './content/coast-gameplay-sample';
import {coastWorkerRoad} from './content/coast-worker-road';
import {WORKING_HARBOUR_ACTIVE} from './working-harbour-profile';
import {coastLessonAt} from './content/coast-onboarding';
import {coastHeroNear} from './content/coast-direction';
import {COAST_SCENIC_ACTS,coastScenicActAt,coastSegmentNameAt} from './coast-journey-layout';
import {MobileCarShadow} from './mobile-car-shadow';
import {WheelContactPatch} from './wheel-contact-patch';
import {GAME_VERSION} from './build-info';
import {saveRaceCheckpoint,clearRaceCheckpoint,type RaceCheckpoint} from './race-recovery';
import {disposeScene} from './dispose-scene';
import {loadingStep,loadingProgress,loadingStarted,loadingFinished,loadingFailed} from './loading';
import {getStartupDiagnostics,endStageDiagnostics} from './startup-diagnostics';
import {DriveFpsDiagnostics} from './drive-fps-diagnostics';
import {peekStageAudio} from './stage-audio';
import {prepareTireRoll} from './arcade/prepare-tire-roll';
import {canonicalGameQuery,isDevelopmentRace} from './runtime-query';
import {sharedFlowerMaskStats} from './vendor/three-stylized/flowerShapes';
import {RockContact} from './rocky-shoulder';
import {CoastStoneContact} from './coast-stone-contact';
import {RoadCones} from './road-cones';
import {TrafficImpact} from './traffic-impact';
import {GuardrailContact} from './guardrail-contact';
import {emergencyRelativePose} from './arcade/emergency-voice';
import type {TrafficActor as EmergencyTrafficActor} from './traffic';
import {coastContactSurface} from './coast-contact-feedback';
import {ImpactSparks,warmImpactSparks} from './impact-sparks';
import {CANYON_BEND} from './canyon-identity';
import * as THREE from 'three';
import { createWorld } from './world';
import {hairWindPreset} from './cabin-wind';
import type {CarPaintController} from './car';
import {CAR_COLORS,CAR_PAINT_PRESETS,isCarColor,readCarColor,saveCarColor} from './car-appearance';
import {CarPaintPicker} from './car-paint-picker';
import { createState, angleDifference, type InputState } from './handling';
import { InputController, readSwapped, saveSwapped } from './input';
import { EngineSound } from './sound';
import {RivalRace,coastDuelEntries} from './rival-race';
import {RaceStartSignals} from './race-start-signals';
import {RivalView} from './rival-view';
import type {RaceHudBounds} from './rival-tag-layout';
import {RivalOvertakes} from './rival-overtakes';
import {layoutRearRivalTags} from './race-hud';
import {GamepadInput} from './gamepad';
import {CameraOrbit} from './camera-orbit';
import {RecentDrivingHistory} from './recent-history';
import {advancePowertrain} from './powertrain';
import { immersive, landscapeControl } from './immersive';
import { CHASE, CHASE_NEAR } from './chase';
import { SpeedAudit } from './speed-audit';
import {addFarmShoulderCues} from './pace-cues';
import { DEFAULT_PACE,effectivePace,worldSpeed } from './pace';
import {gearReadout} from './speedometer';
import {mountSpeedHud} from './arcade/speed-hud';

import {createArrival,stepArrival,previousTimesFor} from './arcade/arrival';
import {bindRaceResult,raceResultMarkup} from './arcade/race-result';
import './arcade/race-result.css';
import {COAST_GATES,coastClock,coastalGateMarkers} from './coast-arcade';
import {coastFinishSupporters} from './content/coast-finish';
import {coastArrivalGlance,coastFinishFestival,coastFinishFireworks} from './coast-finish-festival';
import {CoastSplits} from './coast-splits';
import {COURSE,challengeAt,requiredSteering} from './challenges';
import {ACTS,actWeights} from './acts';
import {quantizeSteering} from './steering';
import drivingCss from './style.css?inline';
import touchPedalCss from './touch-pedals.css?inline';
import {ROAD_START as BRICK_START} from './road-profile';
import {mountCoastReview} from './coast-review';
import {DriveTelemetry} from './drive-telemetry';
import {playStats} from './play-stats';
import {mountRacePhoto} from './race-photo';
import {PhotoCapture} from './photo-capture';
import {TireEffects,driftTrailIntensity,type TireContact,type WindSampler} from './tire-effects';
import {sampleCoastWind} from './coast-wind';
import {CoastDuskShadows} from './coast-dusk-shadows';
import {COAST_SUN} from './coast-sun-direction';
import {Traffic,trafficRecipe} from './traffic';
import {newTrafficSessionSeed} from './traffic-flow';
import {FinishStats} from './finish-stats';
import {planJourneyLandmarks,CLOCK_COMPANION_COLOR,CLOCK_DISTRICT_COMPANIONS} from './scenery';
import {SceneInspector,type InspectorStop} from './scene-inspector';
import {SECTION_LABELS} from './scenery-cross-section';
import {canyonArchInspectionDistance} from './canyon-arch-preview';
import {interchangeCenterOffset} from './road-interchange';
import {TripPauseDock} from './trip-pause-dock';
import {readStageMusicLevel,saveStageMusicLevel} from './stage-music-setting';
import {readStageSfxLevel,saveStageSfxLevel} from './stage-sfx-setting';
import './stage-segment-hud.css';
import {markCoastShadowCaster} from './coast-shadow-layers';
import {applyCoastShadowProfile,coastShadowTechniqueEnabled,coastShadowTechniqueSnapshot,setCoastShadowTechniqueEnabled,type CoastShadowTechnique} from './coast-shadow-techniques';
import {setCoastRoadDynamicShadowEnabled} from './coast-road-shadows';
import type {BrakeLightController} from './car';
import {ExhaustEffects,isHighRevUpshift} from './exhaust-effects';
import {StreamHealthHud} from './stream-health-hud';
import type {FeedbackAnchor} from './feedback-types';
export async function enterCoast(onExit: () => void,recovery?:RaceCheckpoint,station?:number) {
const lifetime=new AbortController();
const {signal}=lifetime;
const tiresReady=prepareTireRoll(peekStageAudio(),signal);
const drivingStyle=document.createElement('style');
drivingStyle.textContent=drivingCss+touchPedalCss;
document.head.prepend(drivingStyle);
const startupDiagnostics=getStartupDiagnostics();
startupDiagnostics.mark('main-module-evaluated');
const params=canonicalGameQuery(new URLSearchParams(location.search));
let developmentRace=isDevelopmentRace(params);
let segment=import.meta.env.DEV&&station!==undefined;
let practice=developmentRace||segment;
const forgetRace=()=>{if(!practice)clearRaceCheckpoint();};
// Cars and breakdowns reroll independently from the reproducible scenery seed.
// ?trafficSeed=1234 pins a specific traffic scenario for playtest reports.
let trafficSessionVariation=recovery?.trafficSessionVariation??newTrafficSessionSeed(params);
if(params.toString()!==location.search.replace(/^\?/,''))window.history.replaceState(window.history.state,'',location.pathname+(params.size?'?'+params:'')+location.hash);
document.documentElement.dataset.qa='false';
// The one playable stage is finite and authored. New multi-region content
// must not revive the retired procedural chapter handoff.
const coastStart=COAST_STAGE.road.startDistance;
const coastEnd=coastStart+COAST_STAGE.road.length;
const musicCues=['uplift-and-cut','swimming-cove','two-apex-gorge'].map(id=>coastStart+COAST_SCENIC_ACTS.find(chapter=>chapter.id===id)!.start);
const coastUltraMode=true;
// Keep geometry shadow infrastructure available for diagnostics. Only the two
// caster lights start disabled on touch devices, matching a manually selected B2.
const coastProfile=applyCoastShadowProfile(matchMedia('(pointer:coarse)').matches);
setCoastRoadDynamicShadowEnabled(coastShadowTechniqueEnabled('dynamicMap'));
const sunsetShadowsEnabled=true,geometryShadowRequested=true;
const coastGeometryShadows=()=>coastUltraMode&&sunsetShadowsEnabled&&geometryShadowRequested;
const coastUltraWater=true;
await loadingStep(12,'正在規劃路線','安排這趟旅程的道路、彎道與沿途風景。');
// Worker and live coast game share one authored road runtime contract.
configureKentingCoast();
const coastRuntime=coastWorkerRoad();
startupDiagnostics.mark('route-plan-ready');
// Narrow game/QA identity. The authored content and shared runtime supply
// everything used by the live coast; no TripCandidate is loaded here.
const trip={...COAST_RUNTIME_IDENTITY,seed:COAST_STAGE.manifest.seed,
 name:COAST_STAGE.manifest.name,length:COAST_STAGE.road.length,
 entrySpeed:COAST_STAGE.manifest.entrySpeed,
 scenerySections:coastRuntime.stage.scenerySections,
 scenicLandmarks:coastRuntime.stage.scenicLandmarks};
// The selected coast retains its diagnostic starting coordinate.
const playerUi=!!trip;
document.documentElement.dataset.playerUi=String(playerUi);
const stage=trip;
const pilot=stage;
const brick=pilot;
let l2UI:ReturnType<typeof mountCoastReview>|undefined,brickCompleted=false;


// Draw the same scale on each half of the absolute-position steering control.

document.querySelector('#app')!.innerHTML = `
<div id="view"></div>
<span id="drive-distance" hidden></span>
<div id="rear-rival-tags" aria-hidden="true" hidden></div>
${raceResultMarkup}
<aside id="race-director" hidden><div id="race-cameras"></div><output id="race-data"></output></aside><div class="vignette"></div>
<div id="drive-hud" hidden>0:00 · — FPS</div><div id="route-name" hidden><span id="route-title"></span><small id="release-version">${trip?.generatorVersion??GAME_VERSION}</small></div>

<header><span class="wordmark">FIRST DRIVE <small>ARCADE VELOCITY / 03</small></span><nav ${playerUi?'class="race-hud-actions"':''}>${playerUi?'<button id="coast-full-run" class="race-hud-action" type="button" aria-label="全螢幕">'+raceHudFullscreenIcon+'</button>':''}<button id="pause" ${playerUi?'class="race-hud-action"':''} aria-label="${playerUi?'暫停':'Pause / Menu'}">${playerUi?raceHudPauseIcon:'Ⅱ Menu'}</button></nav></header><aside class="stage-segment-hud" id="coast-segment-hud" aria-label="目前區段" hidden><strong id="race-segment"></strong></aside>
<div id="immersive-note" role="status" hidden></div><aside id="coast-timer" hidden></aside>
<aside id="speed" class="driver-dial" aria-label="Speedometer"><canvas class="coast-arcade-dial" id="coast-dial" aria-hidden="true"></canvas><div class="speed-reading"><strong>000</strong><small>km/h</small></div><b id="gear" class="dial-gear"></b></aside>
<div id="qa-tools" aria-label="測試工具列"><button id="photo-button" aria-label="截圖" data-key-hint="F8" data-pad-hint="TOUCHPAD" hidden>📷 截圖</button></div><button type="button" id="unlock-audio" hidden>點一下或按鍵開啟音效</button><div id="photo-status" role="status" hidden>Photo saved locally</div><div id="ready-countdown" role="status" hidden>READY</div>
<section id="menu" class="panel"><div class="eyebrow">A LITTLE SUN. A LONG WAY HOME.</div><h1>Take the<br>coast road.</h1><p>Steer through the bends. Lift or brake to find your line.</p><button id="drive" class="primary">Play <span>↗</span></button><p class="keys">A / D steer &nbsp; Space accelerate<br>Enter brake &nbsp; P / Esc pause &nbsp; R restart</p><small>SCENIC JOURNEY · LOCAL PLAYTEST · v0.8</small></section>
<section id="paused" class="panel" hidden><div class="eyebrow">TAKE A BREATHER</div><h1>Coast is clear.</h1><button id="resume" class="primary">Play / resume ↗</button><div class="menu-actions"><button id="restart">Restart</button><button id="sound" aria-pressed="true">Sound on</button><button id="settings">Settings</button><button id="fullscreen">Fullscreen</button><button id="free-export">Export feedback</button></div><p id="iphone-fullscreen-hint" role="status" hidden>On iPhone, open this site in Safari. Tap Share → Add to Home Screen, then launch the icon to hide Safari browser bars. Rotate the phone to landscape to drive.</p></section>
<section id="preferences" class="panel" hidden><div class="eyebrow">${playerUi?'遊戲設定':'MAKE YOURSELF AT HOME'}</div><h2>${playerUi?'操作設定':'Controls'}</h2><label class="setting"><input id="swap" type="checkbox"> ${playerUi?'左右操作對調':'Steering on the right'}</label><label id="car-paint-setting" for="car-paint"><span>車身顏色</span><select id="car-paint" aria-label="車身顏色">${CAR_COLORS.map(color=>`<option value="${color}">${CAR_PAINT_PRESETS[color].label}</option>`).join('')}</select></label><div id="car-paint-list" role="listbox" aria-label="車身顏色" hidden>${CAR_COLORS.map(color=>`<button type="button" role="option" data-paint="${color}" aria-selected="false">${CAR_PAINT_PRESETS[color].label}</button>`).join('')}</div><p>${playerUi?'傾斜時對調油門與煞車，觸控時對調方向條與踏板。':'Accelerator stays above brake on either side.'}</p><p>Gamepad button check: <span id="gamepad-diagnostic">No connected gamepad.</span></p><button id="close-settings" class="primary">${playerUi?'完成':'Done'}</button></section>
<div id="touch">
 <div id="steering-strip" class="steering" role="slider" tabindex="0" aria-label="${playerUi?'方向盤':'Steering position'}" aria-keyshortcuts="A D" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">
  ${steeringFace}
  <i class="steer-cursor" aria-hidden="true"></i>
 </div>
 <div class="pedals" data-touch-pedals>
  <button id="race-start" data-control="gas" aria-label="${playerUi?'油門':'Gas'}" data-pad-hint="R2" data-key-hint="${playerUi?'空白':'SPACE'}" aria-keyshortcuts="Space">
   ${pedalIcon}
  </button>
  <button data-control="brake" aria-label="${playerUi?'煞車':'Brake'}" data-pad-hint="L2" data-key-hint="ENTER" aria-keyshortcuts="Enter">
   ${pedalIcon}
  </button>
 </div>
</div>
<div id="rotate">
 ${playerUi?'<hgroup class="portrait-brand"><h1>極速漫遊</h1><p>海濱公路</p></hgroup>':'<span>↻</span>Turn toward the horizon'}
 <div id="rotate-launch-status"></div>
</div>
<section id="player-start" aria-label="Start driving" hidden>
  <div id="player-title" class="player-title">極速漫遊</div>
  <p id="player-subtitle">公路冒險</p>
  <dl id="player-finish-stats" aria-label="本次旅程數據" hidden>
   <div><dt>時間</dt><dd id="finish-time">—</dd></div>
   <div><dt>平均速度</dt><dd id="finish-average">—</dd></div>
   <div><dt>最高速度</dt><dd id="finish-max">—</dd></div>
   <div><dt>碰撞</dt><dd id="finish-collisions">—</dd></div>
  </dl>
  <button id="player-play" class="primary">開始駕駛</button>
  <p id="player-loading" role="status">道路準備中…</p><button id="player-retry" hidden>重試載入</button>
  <div class="player-secondary"><button id="player-restart" hidden>重新開始</button><button id="race-watch" hidden>觀看對手</button><button id="results-menu" hidden>回到主選單</button><button id="player-options">操作設定</button><button id="player-sound">音效開</button><button id="player-install-guide" hidden>更多畫面空間</button></div>
  <p id="player-install-help" role="status" hidden>iPhone Safari：分享 → 加入主畫面，再從主畫面開啟遊戲，即可減少瀏覽器工具列。</p>
</section>`;
document.getElementById('startup-fallback')!.hidden=true;
const $ = (id:string) => document.getElementById(id)!;
 // Developer-only lesson guide; not loaded into production UI.
 const r5LessonBadge=import.meta.env.DEV&&params.get('r5qa')==='1'
  ?document.createElement('output'):null;
 if(r5LessonBadge){
  r5LessonBadge.id='r5-lesson-qa';
  r5LessonBadge.style.cssText='position:fixed;z-index:40;left:16px;top:64px;padding:8px 12px;background:rgba(14,25,29,.82);border:1px solid #e7bb74;color:#ffe3ad;border-radius:6px;font:600 13px/1.45 system-ui;pointer-events:none;max-width:300px';
  document.getElementById('app')!.append(r5LessonBadge);
 }
$('route-title').textContent=brick?.name??'Coast Road';
for(const [id,key] of Object.entries({drive:'P',resume:'P',restart:'R',sound:'M',settings:'C',fullscreen:'F'})){const node=$(id);node.classList.add('shortcut');node.dataset.shortcut=key;node.setAttribute('aria-keyshortcuts',key);}
await loadingStep(25,'正在建立駕駛場景','準備公路、車輛與追尾視角。');
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer:coarse)').matches ? 1 : 1.75));
renderer.setSize(innerWidth,innerHeight); renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.1;
renderer.localClippingEnabled=true;
renderer.shadowMap.enabled=coastUltraMode?coastGeometryShadows():!matchMedia('(pointer:coarse)').matches;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.domElement.tabIndex=-1;renderer.domElement.setAttribute('aria-label','Driving surface');$('view').append(renderer.domElement);
startupDiagnostics.mark('renderer-created');
await loadingStep(38,'正在建立公路','準備道路與沿途景物。');
const world=createWorld({
 arcadePlayer:true,
 track:coastRuntime.track,
 streamStage:coastRuntime.stage,
 chunked:true,
 theme:coastRuntime.stage.sceneryAct,
 seed:coastRuntime.stage.seed,
 trafficVariation:trafficSessionVariation,
 stalledTraffic:COAST_STAGE.onboarding.stalledTraffic,
 breakdownStart:COAST_STAGE.onboarding.breakdownsAfter,
 breakdownProtectedView:BEACH2_INCIDENT_SIGHTLINE,
 accident:COAST_STAGE.onboarding.accident,
 roadWidth:coastRuntime.halfAt(COAST_STAGE.road.startDistance)*2,
 halfAt:coastRuntime.halfAt,
 weightsAt:coastRuntime.weightsAt,
 course:coastRuntime.course,
 narrowings:[],
}); world.car.rotation.order="YXZ";

await preparePlayerCarPresentation(world.car,signal,'coast');
// Authored GLBs are optional art, loaded once before the start gate.
// Preserve the approved road, traffic, physics and Ultra Water.
const authoredStaticProps=coastUltraMode?
 await mountCoastStaticProps(world.scene,world.sample,signal):[];
let selectedCarColor=readCarColor();
(world.car.userData.paintController as CarPaintController|undefined)?.set(selectedCarColor);
($('car-paint') as HTMLSelectElement).value=selectedCarColor;
if(touring){$('car-paint-setting').hidden=true;($('car-paint') as HTMLSelectElement).disabled=true;}
const carPaintPicker=new CarPaintPicker($('car-paint') as HTMLSelectElement,$('car-paint-list'),signal);
startupDiagnostics.mark('world-created'); const camera=new THREE.PerspectiveCamera(CHASE.fov,innerWidth/innerHeight,CHASE_NEAR,matchMedia('(pointer:coarse)').matches?1400:2200);
// Opt-in development marker follows the actual loaded GLB, not a guessed
// road-side object. No HUD cost or asset dependency in normal play.
const prefabQa=import.meta.env.DEV&&params.get('prefabdebug')==='1'
 ?(await import('./content/prefab-qa')).mountPrefabQa(world.scene,coastStaticStage,authoredStaticProps)
 :undefined;
const deferTrafficDraw=coastUltraMode&&coastProfile==='mobile-fast';
const handsetResolution=deferTrafficDraw?new CoastMobileResolution():undefined;
const mobileCarProjection=()=>coastUltraMode&&coastProfile==='mobile-fast'?new MobileCarShadow(world.scene):undefined;
let mobileCarShadow=mobileCarProjection();
let coastDuskShadows=coastUltraMode&&sunsetShadowsEnabled&&!coastGeometryShadows()
 ?new CoastDuskShadows(world.scene,world.sample,world.length,world.halfAt,trip?.seed??0):undefined;
// Load the FFT code only for the explicit coastal water trial. Everything
// else (main trip, canyon, city) stays on the regular Three.js render path.
await loadingStep(48,coastUltraWater?'正在準備海岸':'正在準備光影',coastUltraWater?'載入已準備好的海岸資料與海浪效果。':'準備場景光線與畫面效果。');
const coastBoatImport=coastUltraMode?import('./coast-boats'):null;
const coastBeachImport=import('./beach2-macro');
const coastHarbourImport=WORKING_HARBOUR_ACTIVE?import('./working-harbour-macro'):null;
startupDiagnostics.mark('coast-ocean-start');
let ultraOcean=coastUltraWater?await import('./coast-ocean')
 .then(({UltraCoastOcean})=>UltraCoastOcean.create(renderer,world.scene,world,p=>loadingProgress(48+p*30,'正在準備海岸','載入海岸資料，接著準備海浪與夕陽。'),COAST_STAGE.effects.ocean))
 .catch(error=>{console.error('Ultra-Water unavailable; using basic sea',error);return null;}):null;
startupDiagnostics.mark('coast-ocean-ready',{active:!!ultraOcean});
if(ultraOcean){
 world.streamer?.bindCoastOceanWater(ultraOcean.boatSurfaceUniforms);
 const originalSea=world.scene.getObjectByName('default-coast-water');
 if(originalSea)originalSea.visible=false;
 ultraOcean.boatShadow.enabled=sunsetShadowsEnabled&&coastShadowTechniqueEnabled('boatDepth');
 ultraOcean.setRockSunShadows(sunsetShadowsEnabled&&coastShadowTechniqueEnabled('rockShader'));
}
startupDiagnostics.mark('coast-boats-start');
let coastBoats=coastBoatImport?await (await coastBoatImport).addCoastBoats(world.scene,world.sample,ultraOcean?.boatSurfaceUniforms,ultraOcean?.boatShadow):null;
startupDiagnostics.mark('coast-boats-ready',{active:!!coastBoats});
const beachStudy=(await coastBeachImport).addBeach2Macro(world.scene,world.sample,ultraOcean?.boatSurfaceUniforms);
const workingHarbour=coastHarbourImport?(await coastHarbourImport).addWorkingHarbourMacro(world.scene,world.sample):undefined;
workingHarbour?.update(-1000,0);
const flightAnchor=beachStudy.userData.tower;
const harbourFlightAnchor=workingHarbour?.inspect.lighthouse;
const coastalFlights=flightAnchor||harbourFlightAnchor?(await import('./coast-gull-flights')).addCoastGullFlights(world.scene,world.sample,{
 lighthouse:flightAnchor?{station:flightAnchor.station,position:flightAnchor.world}:undefined,
 'harbour-lighthouse':harbourFlightAnchor?{station:harbourFlightAnchor.station,position:new THREE.Vector3().fromArray(harbourFlightAnchor.base)}:undefined,
}):undefined;
// Compile even the distance-hidden reflections before departure, not when the
// first nearby vessel enters their fade range. Replay uses chapter prewarming.
startupDiagnostics.mark('boat-shader-compile-start');
if(coastBoats)await renderer.compileAsync(coastBoats.root,camera,world.scene);
if(ultraOcean)await renderer.compileAsync(ultraOcean.boatShadow.scene,camera);
startupDiagnostics.mark('boat-shader-compile-done');
await loadingStep(82,'正在準備出發路段','載入前方公路與沿途景物，剩餘路段會隨旅程準備。');
if(import.meta.env.DEV)world.streamer?.instrumentUploads(renderer);
// ?at jumps to a real playable location, never freezes physics.
const raceGates=COAST_GATES;
const makeClock=(entry:number)=>coastClock(entry,coastStart);
const requestedAt=Number(params.get('at'));
let atDistance=segment?station??null:params.has('at')&&Number.isFinite(requestedAt)&&requestedAt>=350&&requestedAt<world.length-20?requestedAt:null;
const speedHud=mountSpeedHud({speed:$('speed').querySelector('strong')!,gear:$('gear'),canvas:$('coast-dial') as HTMLCanvasElement,bandRoot:$('speed'),formatGear:gearReadout});
const coastDriver=new CoastDriver();
const input=new InputController(document,()=>(mode==='playing'||mode==='countdown')&&!settingsOpen,signal); const sound=new EngineSound(syncAudioHint); let state=createState();if(brick){state.distance=coastStart;state.speed=0;}
function syncAudioHint() {
 if(signal.aborted)return;
 const driving = mode === 'countdown' || mode === 'playing';
 $('unlock-audio').hidden = !driving || muted || sound.contextState === 'running' || typeof AudioContext === 'undefined';
}
function unlockSoundOnGesture(event: Event) {
 if(document.documentElement.dataset.loading)return;
 if (!event.isTrusted || muted || sound.contextState === 'running') return;
 if (navigator.userActivation && !navigator.userActivation.isActive) return;
 if (event instanceof KeyboardEvent && event.repeat) return;
 // Touch and pen activate on release. Mouse activates on press.
 if (event instanceof PointerEvent && event.type !== 'click' && (event.type === 'pointerdown') !== (event.pointerType === 'mouse')) return;
 void sound.unlock(false, true).then(syncAudioHint, syncAudioHint);
}
for (const event of ['keydown','pointerdown','pointerup','click']) {
 document.addEventListener(event, unlockSoundOnGesture, {capture:true, passive:true, signal});
}
if(atDistance!==null){state.distance=atDistance;state.speed=0;}
advancePowertrain(state,state.speed,false,0);state.worldHeading=world.sample(state.distance).roadHeading;
world.streamer?.setDeparturePriority(true);
world.streamer?.update(state.distance);
startupDiagnostics.mark('road-streaming-active');
let tidalApron:Awaited<ReturnType<typeof import('./coast-tidal-apron')['prepareTidalApron']>>|undefined;
let apronRequested=false;
function updateTidalApron(distance:number){
 if(!apronRequested&&distance>4700&&distance<7200){
  apronRequested=true;
  void import('./coast-tidal-apron').then(module=>module.prepareTidalApron(world.scene,world.sample,signal))
   .then(ready=>{if(!signal.aborted){tidalApron=ready;ready.update(state.distance);}})
   .catch(error=>{if(!signal.aborted)console.warn('Tidal apron unavailable',error);});
 }
 tidalApron?.update(distance);
}
// The expensive diagnostic snapshot runs only once per second when ?fpsdiag=1.
const driveFpsDiagnostics=new DriveFpsDiagnostics(renderer,()=>{
 const stream=world.streamer?.stats,farms=world.streamer?.farmStats??[],warm=world.streamer?.startupDiagnosticState();
 return {
  streamer:{queue:stream?.queued??0,worker:stream?.pending?.kind??null,workerAgeMs:stream?.pending?.ageMs??null,retries:stream?.retries??0,
   chunks:stream?.chunks?.map(c=>({index:c.index,road:c.road,scenery:c.scenery}))??[],
   taskProfile:world.streamer?.sceneTaskProfile??null,
   farmWorker:world.streamer?.farmWorkerStats??null,
   lastSlowTasks:world.streamer?.sceneTaskSpikes.slice(-3)??[]},
  farms:{plots:farms.length,ricePlots:farms.filter(f=>f.kind==='rice').length,flowerPlots:farms.filter(f=>f.kind==='flowers').length,
   riceCanopyTriangles:farms.reduce((n,f)=>n+f.canopyTriangles,0),riceClumps:farms.reduce((n,f)=>n+f.crops.reduce((m,c)=>m+c,0),0),
   grassBlades:farms.reduce((n,f)=>n+f.blades,0),flowers:farms.reduce((n,f)=>n+f.flowers,0),
   backgroundWarmup:warm?.farmWarm??null,backgroundTasks:warm?.backgroundTasks??[],
   sharedFlowerAtlas:sharedFlowerMaskStats()},
  water:ultraOcean?.stats??null,
  lighting:{sunsetShadowsEnabled,geometrySunShadows:coastGeometryShadows(),shadowMapEnabled:renderer.shadowMap.enabled,staticCache:world.shadowCache?.stats??null,shadowTechniques:coastShadowTechniqueSnapshot(),projected:coastDuskShadows?.stats??null},
 };
},()=>{
 const shadows=world.shadowCache?.stats;
 return {
  at:atDistance,trafficSeed:trafficSessionVariation,routeSeed:trip?.seed??null,
  distanceM:state.distance,speedKmh:state.speed*3.6,routeTimeSeconds:elapsed,
  shadowTechniques:coastShadowTechniqueSnapshot(),
  coastShadowProfile:coastUltraMode?coastProfile:null,
  shadowResources:{programs:renderer.info.programs?.length,nearMap:!!world.shadowCache?.near.shadow.map,
   farMap:!!world.shadowCache?.far.shadow.map,legacyProjected:!!coastDuskShadows,lampPoleOcclusion:coastLampPoleShadowsActive(world.scene),
   playerDecal:!!mobileCarShadow?.mesh.visible,staticDecals:world.streamer?.essentialShadowBatches??0},
  effectiveShadows:{
   dynamicMap:renderer.shadowMap.enabled&&!!shadows?.nearShadowEnabled,
   staticMap:renderer.shadowMap.enabled&&!!shadows?.farShadowEnabled,
   boatDepth:!!ultraOcean?.boatShadow.enabled,rockShader:!!ultraOcean?.stats.rockSunShadows,
   contactDecals:coastShadowTechniqueEnabled('contactDecals'),
  },
 };
});
const mobile=()=>matchMedia("(pointer:coarse)").matches;
let inputMode:'keyboard'|'gamepad'|'touch'=mobile()?'touch':'keyboard';
let hintRefreshTicks=0;
document.documentElement.dataset.inputMode=inputMode;
function refreshHints(){
 if(document.documentElement.dataset.inputMode!==inputMode)document.documentElement.dataset.inputMode=inputMode;
 document.querySelectorAll<HTMLElement>('.shortcut').forEach(node=>{
  const key=node.dataset.shortcut;if(!key||node.dataset.keyHint||node.id==='l2-praise'||node.id==='l2-issue')return;
  const first=Array.from(node.childNodes).find(n=>n.nodeType===Node.TEXT_NODE);if(!first)return;
  const raw=(first.textContent??'').replace(/\[([^\]]+)\]/g,'$1');
  if(inputMode==='keyboard'){const i=raw.toUpperCase().indexOf(key);first.textContent=i<0?`[${key}] ${raw}`:raw.slice(0,i)+`[${raw[i]}]`+raw.slice(i+1);}else first.textContent=raw;
 });
 const praise=document.getElementById('l2-praise'),issue=document.getElementById('l2-issue');
 const photo=document.getElementById('photo-button');if(photo&&photo.textContent!=='📷 截圖')photo.textContent='📷 截圖';
 const praiseText=inputMode==='gamepad'?'L1 讚':inputMode==='keyboard'?'[G]讚':'✨ 讚';
 const issueText=inputMode==='gamepad'?'□ 問題':inputMode==='keyboard'?'[I]問題':'⚑ 問題';
 if(praise&&praise.textContent!==praiseText)praise.textContent=praiseText;
 if(issue&&issue.textContent!==issueText)issue.textContent=issueText;
}
function setInputMode(next:typeof inputMode){tripPauseDock?.setInput(next);if(inputMode!==next){inputMode=next;refreshHints();}}
addEventListener('keydown',e=>{if(!e.isComposing)setInputMode('keyboard');},{capture:true,signal});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')setInputMode('touch');else if(e.pointerType==='mouse'&&inputMode!=='gamepad')setInputMode('keyboard');},{capture:true,signal});
let mode:'menu'|'ready'|'playing'|'paused'|'countdown'='menu';
let readyEnabled=false;
let raceStartConfirmed=false; // Ordinary races require an explicit press. Valid dev URLs opt in after preparation.
// Restoring a checkpoint has no previously drawn scene or HUD to freeze.
let recoveryFramePending=false;
let pausedRacePhase:'ready'|'countdown'|'playing'|null=null;
const isFrozenCountdown=()=>mode==='paused'&&pausedRacePhase==='countdown';
const isPausedRace=()=>mode==='paused'&&pausedRacePhase!==null&&!brickCompleted;
const raceOverlayActive=()=>!brickCompleted&&
 (mode==='countdown'||mode==='playing'||isPausedRace()&&pausedRacePhase!=='ready');
function rememberRacePhase(){
 if(mode!=='ready'&&mode!=='countdown'&&mode!=='playing')return;
 pausedRacePhase=mode;
 freezeControls($('touch'),true);
 // Keep the actual last painted frame and HUD, including warning pulse phase.
 nextRaceHud=0;
}
let settingsOpen=false; let muted=false; let manual=false;
let sceneInspector:SceneInspector|undefined;
let tripPauseDock:TripPauseDock|undefined;
let streamStartRequested=false;
let replayPreparing=false;
let fpsTestRequested=false;
let preparationSince=performance.now();
const streamStallEvents:{start:number;end?:number;durationMs?:number;distance:number;reason:string}[]=[];
let streamHeld=false,streamHoldSince=0,streamStalls=0,streamWaitMs=0,contextLost=false;
const roadOverlay=document.createElement('div');roadOverlay.id='road-loading';roadOverlay.setAttribute('role','status');roadOverlay.style.cssText='position:fixed;inset:35% 12% auto;z-index:150;padding:22px;background:#102a35ee;color:white;text-align:center;border:2px solid #ffd46b;border-radius:12px;pointer-events:none;font:600 18px system-ui';roadOverlay.hidden=true;document.getElementById('app')!.append(roadOverlay);
function holdRoad(held:boolean){if(held===streamHeld)return;streamHeld=held;if(held){streamStalls++;streamHoldSince=performance.now();if(params.get('fpsdiag')==='1'){streamStallEvents.push({start:streamHoldSince,distance:state.distance,reason:contextLost?'context-lost':world.streamer?.error||'road-coverage'});if(streamStallEvents.length>128)streamStallEvents.shift();}}else{streamWaitMs+=performance.now()-streamHoldSince;const event=streamStallEvents.at(-1);if(event){event.end=performance.now();event.durationMs=event.end-event.start;}}}
renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();contextLost=true;driveFpsDiagnostics.cancelWindow('繪圖環境中斷');holdRoad(true);sound.silenceRoad();},{signal});
renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;},{signal});

let testControls:InputState|undefined;let hardDetents=false;let lastControls:InputState={gas:false,brake:false,steer:0};let usedExternalControls=false;
let cameraBrake=0;
const highSpeedPace=DEFAULT_PACE;
const phoneChase=mobile();
let cameraFov=62;
const targets={eye:new THREE.Vector3(),look:new THREE.Vector3()};
addFarmShoulderCues(world.scene,world.sample,world.halfAt);
const cameraOrbit=new CameraOrbit();
const views=playerUi?mountDrivingViews(camera,world.car,cameraOrbit,()=>mode==='ready'||mode==='playing'||mode==='paused',signal):undefined;
const coastCameraRoad:ChaseRoadPoint=(s,x,out)=>{const f=world.sample(Math.max(0,Math.min(world.length,s)));return out.copy(f.position).addScaledVector(f.right,x);};
const coastChaseFeel=new ArcadeChaseFeel(),chaseAnchor=new THREE.Vector3(),hazeSight=new THREE.Vector3();
const reducedChaseMotion=matchMedia('(prefers-reduced-motion: reduce)');
let bridgeInspection=false;const scenicWeight=0;let elapsed=0; let frames=0;
const history=new RecentDrivingHistory();
const finishStats=new FinishStats();
let gateClock=makeClock(state.distance),arrival:ReturnType<typeof createArrival>|null=null;
let previousTimes:number[]=[],recordEligible=!practice,ceremonyTime=0;
const splits=new CoastSplits(COAST_GATES,state.distance);
const updateSupporters=coastFinishSupporters(world.scene,coastEnd,world.sample,world.halfAt);
const updateFinishFestival=coastFinishFestival(world.scene,coastEnd,world.sample);
const updateFinishFireworks=coastFinishFireworks(world.scene,coastEnd,world.sample);
const updateGateMarkers=coastalGateMarkers(world.scene,world.sample,world.halfAt);
let lastCheckpointAt=-Infinity;
/** Persist on a relaxed interval and at the last reliable lifecycle signal. */
function persistRace(){
 if(gateClock.outcome!=='racing'||practice||manual||brickCompleted||replayPreparing||race.time<=.01||!traffic)return;
 saveRaceCheckpoint({stage:'coast',elapsed,trafficSessionVariation,
  player:{...state},race:race.snapshot(),traffic:traffic.snapshot(),
  cones:cones?.snapshot()??null,triangles:triangles?.snapshot()??null,
  arcadeClock:{next:gateClock.next,deadline:gateClock.deadline,won:Array.from(gateClock.won,String)},splits:splits.history,arcadeMotion:{...coastDriver.motion},flowMotion:{...coastDriver.flowMotion},stats:finishStats.snapshot(),rivalPassCount},GAME_VERSION);
}
const driveReportStore=()=>practice?'outrun-dev-drive-reports-v1':trip?'outrun-trip-drive-reports-v09':undefined;
let telemetry=stage?new DriveTelemetry(stage.stageCode,stage.seed,stage.generatorVersion,driveReportStore()):undefined;
let inspectionView:'front'|'side'|'cockpit'|'rear3q'|undefined;
let macroOverhead=false;
let optionBDaylight=false;
const optionBReviewLights=new Map<THREE.Light,{color:THREE.Color;intensity:number}>();
let wheelContacts:(TireContact & {point:number[];roadStation:number;roadLateral:number;water:number;side:number})[]=[];
let tireEffects=new TireEffects(world.scene),dustEffects=new TireEffects(world.scene,'dust'),impactSparks=new ImpactSparks(world.scene);
tireEffects.setGroundCling();
const farmSpray=new CoastFarmSpray(world.scene,world.sample);
const farmProbes=new CoastFarmProbes(world.sample);
const farmSuspension=new CoastFarmSuspension();
if(coastUltraMode)for(const o of world.scene.children){
 if(o instanceof THREE.HemisphereLight||o instanceof THREE.AmbientLight)
  o.layers.enable(COAST_FARM_REFLECTION_LAYER);
}
// Farm shaders read elapsed, so all particles sample the same paused/resumed
// world-space breeze. The tire module remains independent of stage content.
const coastWindSampler:WindSampler|undefined=coastUltraMode
 ?(x,z,_particleTime)=>sampleCoastWind(x,z,elapsed):undefined;
tireEffects.setWind(coastWindSampler);
dustEffects.setWind(coastWindSampler);
tireEffects.setDuskSmoke(coastUltraMode);
// Use the shell, not mirrors/cabin occupants, for vehicle-to-vehicle impact.

const coastAidPose=(actor:EmergencyTrafficActor)=>{
 const here=world.sample(state.distance),ahead=world.sample(actor.distance);
 const dx=ahead.position.x+ahead.right.x*actor.lateral-here.position.x-here.right.x*state.lateral;
 const dz=ahead.position.z+ahead.right.z*actor.lateral-here.position.z-here.right.z*state.lateral;
 const yaw=-here.roadHeading-state.heading-guardrail.yaw-trafficImpact.yaw-rockContact.yaw-coastStoneContact.yaw;
 return emergencyRelativePose(dx,dz,Math.sin(yaw),Math.cos(yaw));
};
let nextCoastRailSpark=0;
let guardrail=new GuardrailContact(playerHalf.x,playerHalf.z,world.boundaries),sparkOrigin=new THREE.Vector3(),trafficImpact=new TrafficImpact(),trafficSparks=new ImpactSparks(world.scene,true),trafficSparkOrigin=new THREE.Vector3();
let brakeLights=world.car.userData.brakeLights as BrakeLightController;
let exhaustEffects=new ExhaustEffects(world.car.userData.exhaustOutlets);
let pendingExhaustRpm=0;
let rockContact=new RockContact(world.rockSections,world.halfAt,playerHalf.x,playerHalf.z,actorRoadReady);
let coastStoneContact=new CoastStoneContact(world.halfAt,playerHalf.x,playerHalf.z,d=>world.streamer?.sceneryReady(d)??true);
function trafficRoadReady(d:number){return actorRoadReady(d);}
function actorRoadReady(d:number){return world.streamer?.roadReady(d)??true;}
let cones=new RoadCones(world.sample,world.halfAt,world.scene,coastRuntime.stage.seed,world.length,actorRoadReady,undefined,coastUltraMode&&sunsetShadowsEnabled,coastGeometryShadows(),coastUltraMode);
let triangles=new RoadCones(world.sample,world.halfAt,world.scene,coastRuntime.stage.seed,world.length,actorRoadReady,world.breakdowns,coastUltraMode&&sunsetShadowsEnabled,coastGeometryShadows());
let traffic=new Traffic(world.scene,world.sample,world.halfAt,world.length,coastRuntime.stage.seed,trafficRoadReady,world.breakdowns,world.junction,coastUltraMode,coastUltraMode&&sunsetShadowsEnabled,coastGeometryShadows(),trafficSessionVariation,COAST_STAGE.onboarding.traffic,false,true);
traffic.setWind(coastWindSampler);
traffic.surfaceRide=coastVehicleRide;
 traffic?.setContactShadowsEnabled(!coastUltraMode||coastShadowTechniqueEnabled('contactDecals'));
const race=new RivalRace(coastEnd,d=>{
 const p=world.sample(d);
 return {curvature:p.curvature,grade:p.tangent.y/Math.hypot(p.tangent.x,p.tangent.z),half:world.halfAt(d)};
},(d,time,radius)=>traffic.raceObstacles(d,time,radius),coastDuelEntries,true);
race.reset(state.distance);
const rivalOvertakes=new RivalOvertakes();rivalOvertakes.reset(state.distance,race.rivals);
let heroineFinishPresentation=0;
let rivalPassCount=0;
if(traffic){traffic.rivalLeaders=()=>race.rivals;traffic.enableRaceMode();}
race.yieldTraffic=(row,distance,speed,time)=>traffic?.yieldBehindRival(row,distance,speed,time);
race.impactTraffic=(row,severity,side)=>traffic?.impactByRival(row,severity,side);
const rivalView=new RivalView(race,world.scene,tireEffects,world.sample);
rivalView.surfaceRide=coastVehicleRide;
rivalView.updateRanks(race.standings(state));
await renderer.compileAsync(rivalView.group,camera,world.scene);
// Reuse a fixed set of lightweight DOM nodes; there is no per-frame HTML allocation.
const rearLayer=$('rear-rival-tags'),rearLabels=new Map<string,HTMLDivElement>();
for(const entry of race.entries){
 const label=document.createElement('div');label.className='rear-rival-tag';
 label.dataset.rival=entry.id;label.hidden=true;
 label.style.setProperty('--rival-accent','#'+entry.paint.toString(16).padStart(6,'0'));
 rearLayer.append(label);rearLabels.set(entry.id,label);
}
const raceResult=bindRaceResult(document),standingsPanel=raceResult.element;
function presentRaceResult(){
 const finished=gateClock.outcome==='finish';
 playStats.end(finished?'finish':'timeout');
 raceResult.show({stage:'暮潮線',finishTime:finished?race.playerFinish:null,previous:previousTimes,
  remaining:finished?0:raceGates[gateClock.next].at-state.distance});
 brickCompleted=true;mode='paused';pausedRacePhase=null;input.clear();testControls=undefined;sound.pause();if(finished)sound.celebrate();forgetRace();ui();
 pad.captureMenuEntry();
 if(!mobile())$('result-replay').focus({preventScroll:true});
}
let countdown=0,observed=-1,nextRaceHud=0;
const startSignals=new RaceStartSignals();
const playerCamera=new THREE.PerspectiveCamera();
const debugRace=params.get('rivaldebug')==='1';
const positionHud=$('coast-timer');
const segmentHud=$('race-segment');
const checkpointHud=mountCheckpointHud(positionHud),checkpointCue=(bonus:boolean)=>sound.checkpointCue(bonus);
function showSegmentAt(station:number){
 const name=coastSegmentNameAt(station,coastStart);
 if(segmentHud.textContent!==name)segmentHud.textContent=name;
}
let raceHudSafeRect:RaceHudBounds|null=null;
function refreshRaceHudSafeRect(){
 if(!mobile()||positionHud.hidden){raceHudSafeRect=null;return;}
 // Measure only on layout/state changes, never once per frame on Pixel 8.
 const rect=positionHud.getBoundingClientRect();
 raceHudSafeRect=rect.width>0?{left:rect.left,right:rect.right,bottom:rect.bottom}:null;
}
const director=$('race-director'),debugText=$('race-data'),raceWatch=$('race-watch');
function followRacer(index:number){
 if(index>=0&&(!race.rivals[index]||race.rivals[index].finishTime!==null))return;
 observed=index;nextRaceHud=0;
 if(index<0)traffic?.drawForObserver(null,race.time);
 if(world.streamer)world.streamer.spectatorDistance=race.rivals[index]?.distance??null;
 ui();
}
function cycleRacer(direction:-1|1){
 const racers=race.rivals.length+1;
 let cursor=observed+1;
 for(let i=0;i<racers;i++){
  cursor=(cursor+direction+racers)%racers;
  const index=cursor-1;
  if(index<0||race.rivals[index].finishTime===null){followRacer(index);return;}
 }
}
if(debugRace){
 const cameras=$('race-cameras');
 const prev=document.createElement('button');prev.type='button';
 prev.textContent='◀ L1';prev.setAttribute('aria-label','上一位參賽者');prev.onclick=()=>cycleRacer(-1);
 const name=document.createElement('strong');name.id='race-camera-name';name.textContent='玩家';
 const next=document.createElement('button');next.type='button';
 next.textContent='R1 ▶';next.setAttribute('aria-label','下一位參賽者');next.onclick=()=>cycleRacer(1);
 cameras.append(prev,name,next);
}
const backToResults=document.createElement('button');
backToResults.textContent='返回結算';backToResults.onclick=()=>followRacer(-1);director.append(backToResults);
raceWatch.onclick=()=>followRacer(race.rivals.findIndex(r=>r.finishTime===null));
function resetRace(grid=atDistance??BRICK_START){
 farmSpray.clear();farmSuspension.reset();
 coastDriver.reset();coastChaseFeel.reset();
 splits.reset(grid);gateClock=makeClock(grid);checkpointHud.reset();arrival=null;ceremonyTime=0;previousTimes=[];recordEligible=!practice&&grid===coastStart;
 cameraOrbit.reset();
 heroineFinishPresentation=0;
 race.reset(grid);rivalOvertakes.reset(grid,race.rivals);rivalPassCount=0;
 startSignals.reset();sound.resetRaceStartCues();
  rivalView.reset();rivalView.updateRanks(race.standings({distance:grid,lateral:0,speed:0}));
  observed=-1;countdown=0;nextRaceHud=0;
  rearLayer.hidden=true;for(const tag of rearLabels.values())tag.hidden=true;standingsPanel.hidden=true;
 traffic?.drawForObserver(null,0);
 if(world.streamer)world.streamer.spectatorDistance=null;
}
function raceHud(){
 if(observed>=0&&!race.rivals[observed])followRacer(-1);
 const watching=observed>=0;
 if(performance.now()<nextRaceHud)return;
 nextRaceHud=performance.now()+60;
 checkpointHud.update(gateClock,elapsed,state.distance,atDistance??coastStart);
 rivalView.updateRanks(race.standings(state));
 // Race progress belongs beside position and time, not the global version/FPS.
 const tracked=race.rivals[observed]?.distance??state.distance;
 showSegmentAt(tracked);
 const rearActive=!watching&&!settingsOpen&&raceOverlayActive();
 const markers=rearActive?layoutRearRivalTags(
  {distance:state.distance,lateral:state.lateral},
  race.rivals.map(r=>({id:r.entry.id,name:r.entry.name,distance:r.distance,lateral:r.lateral,finishTime:r.finishTime})),
  world.halfAt(state.distance)): [];
 const rearById=new Map(markers.map(m=>[m.id,m]));
 for(const [id,node] of rearLabels){
  const marker=rearById.get(id);
  node.hidden=!marker;
  if(!marker)continue;
  const title=marker.name+' · '+marker.distanceMeters+'m';
  if(node.textContent!==title)node.textContent=title;
  node.style.left=marker.leftPercent+'%';
  node.style.bottom=(17+marker.row*26)+'px';
 }
 rearLayer.hidden=markers.length===0;
 if((debugRace||watching)&&race.rivals.length){
  const r=race.rivals[observed]??race.rivals[0],rank=race.rank(r.distance,r.finishTime,r.entry.id,state);
  const nearestName=race.rivals.find(other=>other.entry.id===r.nearest)?.entry.name??(r.nearest==='PLAYER'?'玩家':r.nearest);
  const preparing=watching&&world.streamer&&!world.streamer.spectatorReady(r.distance);
  debugText.textContent=preparing?'正在準備觀戰路段':debugRace?
    r.entry.name+' · P'+rank+' · '+r.behavior+'\n'+Math.round(r.speed*3.6)+' → '+Math.round(r.targetSpeed*3.6)+' km/h · 車道 '+(r.lane+1)+' → '+(r.targetLane+1)+'\n前方 '+nearestName+(Number.isFinite(r.gap)?' · '+Math.round(r.gap)+' m':''):r.entry.name+' · P'+rank;
  const cameraName=document.getElementById('race-camera-name');if(cameraName)cameraName.textContent=race.rivals[observed]?.entry.name??'玩家';
 }
}
function applyShadowTechnique(technique:CoastShadowTechnique,enabled:boolean){
 if(!setCoastShadowTechniqueEnabled(technique,enabled))return;
 driveFpsDiagnostics.cancelWindow('陰影設定已變更');
 if(technique==='dynamicMap'||technique==='staticMap'){
  if(technique==='dynamicMap')setCoastRoadDynamicShadowEnabled(enabled);
  world.shadowCache?.refreshLightCasting();
  if(technique==='staticMap'&&enabled)world.shadowCache?.invalidate();
 }else if(technique==='boatDepth'&&ultraOcean){
  ultraOcean.boatShadow.enabled=sunsetShadowsEnabled&&enabled;
 }else if(technique==='rockShader'){
  ultraOcean?.setRockSunShadows(sunsetShadowsEnabled&&enabled);
 }else if(technique==='contactDecals'){
  traffic?.setContactShadowsEnabled(enabled);
 }
 world.streamer?.refreshEssentialShadows();
 // Keep the existing pause checkboxes accurate if the automatic trial is interrupted.
 const checkbox=tripPauseDock?.element.querySelector<HTMLInputElement>(
  `input[data-shadow-technique="${technique}"]`);
 if(checkbox)checkbox.checked=enabled;
}
const down=new THREE.Vector3(0,-1,0),contactRay=new THREE.Raycaster(new THREE.Vector3(),down,0,12),contactShadows=Array.from({length:4},()=>{const m=new THREE.Mesh(new THREE.CircleGeometry(.34,16),new THREE.MeshBasicMaterial({color:coastUltraMode?0x000000:0x172d28,transparent:true,opacity:.24,depthWrite:false}));m.visible=false;world.scene.add(m);return m;});
const wheelPatch=new WheelContactPatch(deferTrafficDraw);
const wheelGroups:THREE.Group[]=[];
const wheelBottom=new THREE.Vector3(),wheelAxis=new THREE.Vector3(),tireRadial=new THREE.Vector3();
const parentUp=new THREE.Vector3(),wheelDelta=new THREE.Vector3();
const shadowUp=new THREE.Vector3(0,1,0),shadowNormal=new THREE.Vector3();
const meshHits:THREE.Intersection[]=[];
let wheelSurfaces=world.scene.children.filter(o=>o.name==='driving-surface'||o.name==='shoulder');let surfacesReady=false;

const wheelRadius=touring?mandarin.wheelRadius:.46;
function updateWheelBottom(pivot:THREE.Group){
 pivot.updateWorldMatrix(false,false);
 wheelAxis.set(1,0,0).transformDirection(pivot.matrixWorld);
 tireRadial.set(0,1,0).addScaledVector(wheelAxis,-wheelAxis.y).normalize();
 wheelBottom.setFromMatrixPosition(pivot.matrixWorld)
  .addScaledVector(tireRadial,-wheelRadius).addScaledVector(wheelAxis,-Math.sign(wheelAxis.y)*(touring?.105:.135));
}

function probeWheel(usePatch:boolean){
 contactRay.ray.origin.copy(wheelBottom);contactRay.ray.origin.y+=4;
 if(usePatch)return wheelPatch.intersect(contactRay);
 const hit=world.streamer?world.streamer.raycastContacts(contactRay,state.distance)[0]:
  contactRay.intersectObjects(wheelSurfaces,true,meshHits)[0];
 meshHits.length=0;
 if(!hit)return false;
 wheelPatch.point.copy(hit.point);
 if(hit.face)wheelPatch.normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
 else wheelPatch.normal.copy(shadowUp);
 wheelPatch.onRoad=hit.object.name==='driving-surface';
 return true;
}

function groundWheels(){
 const pivots=world.car.userData.wheelPivots as THREE.Group[];
 if(!surfacesReady){world.scene.updateMatrixWorld(true);surfacesReady=true;}
 const usePatch=world.streamer?wheelPatch.prepare(world.streamer.contactSurfaces(state.distance,wheelGroups),state.distance):false;
 wheelGroups.length=0;
 const road=world.sample(state.distance),right=road.right,tangent=road.tangent;
 const alongInv=1/Math.hypot(tangent.x,tangent.z);
 wheelContacts=pivots.map((pivot,index)=>{
  pivot.position.y=wheelRadius;
  const parent=pivot.parent!;
  parent.updateWorldMatrix(true,false);
  parentUp.setFromMatrixColumn(parent.matrixWorld,1);
  updateWheelBottom(pivot);
  let hit=probeWheel(usePatch);
  for(let i=0;hit&&i<2;i++){
   const denominator=wheelPatch.normal.dot(parentUp);
   if(Math.abs(denominator)<.2)break;
   const offset=pivot.position.y-wheelRadius;
   const correction=THREE.MathUtils.clamp(wheelPatch.normal.dot(wheelDelta.subVectors(wheelPatch.point,wheelBottom))/denominator,-.4-offset,.4-offset);
   const oldY=pivot.position.y;
   pivot.position.y+=correction;
   // Only reuse a hit when this pivot did not move at all. A tilted suspension
   // can cross a triangle or material boundary even on its final small correction.
   if(pivot.position.y===oldY)break;
   updateWheelBottom(pivot);
   hit=probeWheel(usePatch);
   if(Math.abs(correction)<.001)break;
  }
  const shadow=contactShadows[index];
  shadow.visible=hit&&(!coastUltraMode||coastShadowTechniqueEnabled('contactDecals'));
  if(shadow.visible){
   shadowNormal.copy(wheelPatch.normal);
   if(shadowNormal.y<0)shadowNormal.negate();
   shadow.position.copy(wheelPatch.point).addScaledVector(shadowNormal,.025);
   shadow.quaternion.setFromUnitVectors(shadowUp,shadowNormal);
  }
  const foot=hit?wheelPatch.point:wheelBottom;
  const sx=foot.x-road.position.x,sz=foot.z-road.position.z;
  const roadStation=state.distance+(sx*tangent.x+sz*tangent.z)*alongInv;
  const roadLateral=sx*right.x+sz*right.z;
  const water=hit&&wheelPatch.onRoad?coastPuddleAt(roadStation,roadLateral):0;
  return {name:pivot.name,gap:hit?wheelBottom.y-wheelPatch.point.y:null,point:wheelBottom.toArray(),
   surface:hit?wheelPatch.point.toArray():null,normal:hit?wheelPatch.normal.toArray():undefined,onRoad:hit&&wheelPatch.onRoad,
   roadStation,roadLateral,water,side:Math.sign(roadLateral-state.lateral)||1,
   roadDust:mode==='playing'&&coastUltraMode&&hit&&wheelPatch.onRoad?(1-water)*coastSurfaceAt(roadStation,undefined,roadLateral).gravel:0};
 });
}

const speedAudit=import.meta.env.DEV?new SpeedAudit():undefined;
function refreshImmersiveUI(){
  const help=immersive.needsIPhoneHelp,installedIPhone=immersive.isIPhone&&immersive.installed;
  $('fullscreen').textContent=help?'Fullscreen help':immersive.active?'Exit fullscreen':installedIPhone?'App mode':'Fullscreen';
  $('fullscreen').hidden=installedIPhone;
  const labButton=document.getElementById('l2-fullscreen');
  if(labButton){labButton.textContent=help?'Fullscreen help':'Fullscreen';labButton.hidden=installedIPhone;}
  $('immersive-note').dataset.rotationHint=String(immersive.lockState==='denied'||immersive.lockState==='unsupported');
  $('immersive-note').textContent=immersive.message;
  $('immersive-note').hidden=!immersive.message||help;
}
immersive.changed=refreshImmersiveUI;
$('rotate-launch-status').append(landscapeControl());
let swapped=readSwapped();
let refreshPhotoFolder=()=>{};
function applyLayout(){ $('touch').classList.toggle('swapped',swapped); ($('swap') as HTMLInputElement).checked=swapped; }
applyLayout();
function landscapeReady(){return matchMedia('(orientation:landscape)').matches;}
function updatePlayerUi(){
  if(!playerUi)return;
  const panel=$('player-start'),show=!(brickCompleted&&observed>=0)&&mode!=='playing'&&mode!=='countdown'&&mode!=='ready'&&!settingsOpen&&!(mode==='paused'&&!brickCompleted);
   standingsPanel.hidden=!(brickCompleted&&show);

  document.documentElement.dataset.driveMode=mode;
  // Only completed journeys use the small lower-right credits HUD; regular
  // splash and pause menus retain their approved positioning.
  panel.dataset.finished=String(brickCompleted);
  panel.setAttribute('aria-label',brickCompleted?'旅程結算':'開始駕駛');
  panel.hidden=!show||brickCompleted; // Results have one dedicated compact panel.
  if(!show)return;
  const title=brickCompleted?'海岸完賽 · 超越 '+race.encounters.passed.length+' 位對手':elapsed>0?'暫停中':'極速漫遊';
  const subtitle=brickCompleted?'同一條海岸，再玩一次':elapsed>0?'準備好了就繼續出發':'公路冒險';
  if($('player-title').textContent!==title)$('player-title').textContent=title;
  if($('player-subtitle').textContent!==subtitle)$('player-subtitle').textContent=subtitle;
  const play=$('player-play'),label=streamStartRequested?'即將出發…':brickCompleted?'再玩一次':elapsed>0?'繼續駕駛':'開始駕駛';
  if(play.textContent!==label)play.textContent=label;
  $('player-restart').hidden=elapsed===0||brickCompleted;
  $('results-menu').hidden=!brickCompleted;raceWatch.hidden=true;
  const finishPanel=$('player-finish-stats');finishPanel.hidden=!brickCompleted;
  if(brickCompleted){
   const result=finishStats.summary(race.playerFinish??elapsed);
   for(const [id,value] of [
    ['finish-time',result.time],
    ['finish-average',result.averageKmh+' km/h'],
    ['finish-max',result.maximumKmh+' km/h'],
    ['finish-collisions',String(result.collisions)],
   ]){const node=$(id);if(node.textContent!==value)node.textContent=value;}
  }
  $('player-install-guide').hidden=true;
  const soundLabel=muted?'音效關':'音效開';
  if($('player-sound').textContent!==soundLabel)$('player-sound').textContent=soundLabel;
  const loading=$('player-loading');
  const preparing=!!world.streamer&&!world.streamer.ready;
  if(!preparing)preparationSince=performance.now();
  const slow=preparing&&performance.now()-preparationSince>45000;
  (play as HTMLButtonElement).disabled=preparing;
  $('player-retry').hidden=!slow&&!world.streamer?.error;
  loading.hidden=!preparing&&!world.streamer?.error;
  if(!loading.hidden){const message=world.streamer?.error?'道路載入失敗，請重試。':slow?'道路準備時間較長，請稍候或重新載入。':'道路準備中…';if(loading.textContent!==message)loading.textContent=message;}
}
function placeFpsExport(){
  if(driveFpsDiagnostics.enabled){
    driveFpsDiagnostics.placeExportIn(document.body);
  }
}
const showGrid=mountThrottleStart($('race-start'),{
 tilt:input.tilt,signal,audio:()=>sound.cueContext,muted:()=>muted,enabled:()=>!mobile()||landscapeReady(),
 launch:()=>{raceStartConfirmed=true;start();},
});
function ui(){
  syncAudioHint();
  const watching=observed>=0;
  // CSS animations and HUD remain at their paused countdown presentation.
  if(mode==='paused'&&pausedRacePhase)document.documentElement.dataset.racePausedPhase=pausedRacePhase;
  else delete document.documentElement.dataset.racePausedPhase;
  const readyVisible=mode==='ready'&&readyEnabled&&!settingsOpen;
  const phase:RacePhase=brickCompleted?gateClock.outcome==='finish'?'finish':'timeout':mode==='paused'&&isPausedRace()?'paused':mode==='playing'||mode==='countdown'?arrival?'arrival':'playing':readyVisible?'ready':'loading';
  const raceView=racePhasePresentation(phase,pausedRacePhase==='ready'?'ready':arrival?'arrival':'playing');
  $('app').dataset.racePhase=phase;
  positionHud.hidden=!raceView.checkpoint;
  if(readyVisible)checkpointHud.update(gateClock,elapsed,state.distance,atDistance??coastStart);
  positionHud.toggleAttribute('data-frozen',isPausedRace());
  refreshRaceHudSafeRect();
  director.hidden=!(debugRace||watching);
  backToResults.hidden=!(brickCompleted&&watching);
  if(mode!=='playing'||settingsOpen)driveFpsDiagnostics.cancelWindow('離開駕駛畫面');placeFpsExport(); tripPauseDock?.update(!!trip&&mode==='paused'&&!brickCompleted&&!settingsOpen,muted);$('preferences').classList.toggle('trip-settings-drawer',!!trip&&mode==='paused'&&settingsOpen); $('drive-hud').hidden=$('route-name').hidden=!raceOverlayActive(); const displayMode=mode==='countdown'?'playing':mode;l2UI?.update(displayMode,settingsOpen,brickCompleted,brick?(state.distance-BRICK_START)/brick.length:0,elapsed);$('menu').hidden=!!brick||mode!=='menu'||settingsOpen; $('paused').hidden=!!brick||mode!=='paused'||settingsOpen; $('preferences').hidden=!settingsOpen;

  const countdownVisible=mode==='countdown'||isFrozenCountdown();
  showGrid(readyVisible&&!developmentRace);
  const showDrivingHud=raceView.instruments;
  $('coast-segment-hud').hidden=!showDrivingHud;
  if(showDrivingHud)showSegmentAt(race.rivals[observed]?.distance??state.distance);
  if(playerUi)$('speed').hidden=!showDrivingHud;
  const touch=$('touch');
  touch.classList.toggle('active',raceView.controls);
  freezeControls(touch,raceView.frozen);
  touch.inert=!(readyVisible||raceView.controlsInteractive)||settingsOpen;
  $('photo-button').hidden=(!(mode==='playing'||isPausedRace()||trip&&params.has('at')&&mode==='paused'))||settingsOpen;
  $('ready-countdown').hidden=!(countdownVisible&&countdown>0);if(playerUi){const paused=isPausedRace();$('pause').setAttribute('aria-label',paused?'繼續':'暫停');const full=document.getElementById('coast-full-run');if(full){full.parentElement!.hidden=!raceView.actions;full.parentElement!.inert=paused;full.setAttribute('aria-pressed',String(immersive.active));full.setAttribute('aria-label',immersive.active?'離開全螢幕':'全螢幕');}}else $('pause').textContent=mode==='playing'||isPausedRace()?'Ⅱ Menu':'☰ Menu';if(mode!=='playing'&&mode!=='countdown'&&!settingsOpen)refreshPhotoFolder(); updatePlayerUi(); }
function start(){if(!raceStartConfirmed||replayPreparing||mode==='ready'&&!readyEnabled)return;if(mobile()&&!landscapeReady())return;if(sceneInspector?.isOpen)sceneInspector.close();l2UI?.setReviewExpanded(false);tripPauseDock?.collapse();if(world.streamer&&!world.streamer.ready){streamStartRequested=true;const status=document.getElementById('stream-status');if(status)status.textContent=world.streamer.error?`Scene preparation failed: ${world.streamer.error}`:'Preparing the road…';return;}streamStartRequested=false;const status=document.getElementById('stream-status');if(status)status.textContent='';state.appliedSteer=state.steerFrom=state.steerTo=state.steerTime=0;
 const freshStart=mode==='ready';
 sound.startMusic(freshStart);
 if(freshStart){countdown=0;readyEnabled=false;startSignals.reset();sound.resetRaceStartCues();}
 // The throttle gesture also unlocks the driving audio on mobile.
 void sound.unlock().then(()=>{
  if(mode==='countdown')startSignals.advance(countdown,cue=>sound.raceStartCue(cue));
 }).catch(()=>{});
 mode=countdown>0?'countdown':'playing';pausedRacePhase=null;settingsOpen=false;input.clear();ui();
 if(fpsTestRequested&&countdown===0){fpsTestRequested=false;driveFpsDiagnostics.startWindow();}
  renderer.domElement.focus({preventScroll:true});}
function resume(){
 if(mode!=='paused'||pausedRacePhase!=='ready'){start();return;}
 // Restore the grid without confirming a start, advancing traffic or starting music.
 mode='ready';pausedRacePhase=null;settingsOpen=false;
 input.clear();pad.neutralize();sound.pause();ui();
 renderer.domElement.focus({preventScroll:true});
}
function pause(){
 if(replayPreparing||brickCompleted||l2UI?.feedbackOpen)return;
 if(mode==='ready'&&(!readyEnabled||developmentRace||settingsOpen))return;
 if(sceneInspector?.isOpen){sceneInspector.close();ui();return;}
 if(mode==='paused'){resume();return;}
 l2UI?.setReviewExpanded(false);tripPauseDock?.collapse();rememberRacePhase();
 mode='paused';input.clear();pad.neutralize();sound.pauseMenu();persistRace();ui();
 if(!mobile())(trip?tripPauseDock?.resumeButton:document.getElementById(playerUi?'player-play':brick?'l2-play':'resume'))?.focus();
}
/** Player-facing restart gets fresh moving traffic; QA reset/jumps keep the
 * current traffic seed for reproducible bug reports. Broken-car geometry and
 * warning markers are world-owned and reroll on the next map load. */
function rerollTraffic(){if(!fpsTestRequested&&!params.has('trafficSeed'))trafficSessionVariation=newTrafficSessionSeed();traffic?.reset(trafficSessionVariation);}
function requestRestart(){
 if(!tripPauseDock||brickCompleted){restart();return;}
 if(mode==='playing'||mode==='countdown')pause();
 if(mode==='paused'&&!settingsOpen)tripPauseDock.requestRestart();
}
function restartFromGrid(){
 if(replayPreparing)return;
 restart();
}
function restart(){
 if(replayPreparing)return;
 departurePreparation.reset();
 playStats.end('restart');
 forgetRace();
 pad.neutralize();
 // A replay needs the FULL approved loading artwork, not a naked jump to a
 // road with missing scenery. It is displayed before we reset coordinates.
 const loadingReplay=!!world.streamer&&elapsed>0;
 if(loadingReplay){
  replayPreparing=true;
  streamStartRequested=false;
  loadingStarted('正在準備重新出發',developmentRace?'重新載入起點道路與附近風景，完成後自動出發。':'重新載入起點道路與附近風景，完成後踩油門出發。');
 }
 resetRace();finishStats.reset();raceStartConfirmed=developmentRace;pausedRacePhase=null;readyEnabled=false;tripPauseDock?.collapse();l2UI?.setReviewExpanded(false);preparationSince=performance.now();sound.pause();sound.resetPassBy();brakeLights.reset();exhaustEffects.reset();pendingExhaustRpm=0;rerollTraffic();cones?.reset();triangles?.reset();tireEffects.clear();dustEffects.clear();impactSparks.clear();trafficSparks.clear();trafficImpact.reset();guardrail.reset();nextCoastRailSpark=0;rockContact.reset();coastStoneContact.reset();history.clear();if(stage)reportArea.hidden=true;if(stage)telemetry=new DriveTelemetry(stage.stageCode,stage.seed,stage.generatorVersion,driveReportStore());usedExternalControls=false;lastControls={gas:false,brake:false,steer:0};l2UI?.reset();world.car.userData.motion.reset();state=createState();if(brick){state.distance=BRICK_START;state.speed=trip?0:brick.entrySpeed/3.6;testControls=undefined;brickCompleted=false;}if(atDistance!==null){state.distance=atDistance;state.speed=0;}advancePowertrain(state,state.speed,false,0);state.worldHeading=world.sample(state.distance).roadHeading; elapsed=0; mode='ready';input.clear();sound.pause();world.streamer?.update(state.distance);
 readyEnabled=!replayPreparing;ui();if(developmentRace&&readyEnabled)start();
}
$('player-retry').onclick=()=>$('stage-retry').click();
$('player-play').onclick=()=>document.getElementById('l2-play')?.click();
$('player-restart').onclick=()=>document.getElementById('l2-replay')?.click();
// Fullscreen and the orientation lock belong to the document, so retire only the stage.
function returnToMainMenu(){confirmExit(leaveRace);}
function leaveRace(){
 if(signal.aborted)return;
 forgetRace();
 lifetime.abort();
 cancelAnimationFrame(driveFrame);
 clearTimeout(photoStatusTimer);
 immersive.changed=()=>{};
 pad.dispose();
 carPaintPicker.dispose();
 sound.dispose();
 driveFpsDiagnostics.dispose();
 endStageDiagnostics();
 prefabQa?.dispose();
 if(sceneInspector?.isOpen)sceneInspector.close();
 rivalView.dispose();
 farmProbes.dispose();
 world.curveGuides?.dispose();world.streamer?.dispose();
 ultraOcean?.dispose();
 traffic?.dispose();
 cones?.dispose();
 triangles?.dispose();
 exhaustEffects.dispose();world.car.userData.motion.dispose();disposeScene(world.scene);
 renderer.dispose();
 renderer.forceContextLoss();
 $('app').replaceChildren();
 drivingStyle.remove();
 delete $('app').dataset.racePhase;
 for(const key of ['driveMode','playerUi','qa','inputMode','racePausedPhase'])delete document.documentElement.dataset[key];
 if(import.meta.env.DEV)delete (window as any).__drive;
 if(streamDiagnosticMode)delete (window as any).__streamDiagnostics;
 onExit();
}
$('results-menu').onclick=returnToMainMenu;
$('result-replay').onclick=restart;
$('result-menu').onclick=returnToMainMenu;
$('player-options').onclick=()=>document.getElementById('l2-settings')?.click();
$('player-sound').onclick=()=>document.getElementById('l2-sound')?.click();
$('player-install-guide').onclick=()=>{$('player-install-help').hidden=!$('player-install-help').hidden;};
$('drive').onclick=()=>{if(mobile()&&!immersive.isIPhone)void immersive.enter();start();};
$('resume').onclick=resume; $('pause').onclick=pause; $('restart').onclick=requestRestart;
const coastFullRun=document.getElementById('coast-full-run');
if(coastFullRun)coastFullRun.onclick=()=>{coastFullRun.blur();$('fullscreen').click();};
$('fullscreen').onclick=()=>{if(immersive.needsIPhoneHelp){const hint=$('iphone-fullscreen-hint'),labHint=document.getElementById('l2-iphone-fullscreen-hint'),show=hint.hidden&&(!labHint||labHint.hidden);hint.hidden=!show;if(labHint)labHint.hidden=!show;return;}void immersive.toggle();};
$('sound').onclick=()=>{muted=!muted;sound.setMuted(muted);if(!muted)void sound.unlock().catch(()=>{});$('sound').textContent=playerUi?(muted?'音效關':'音效開'):(muted?'Sound off':'Sound on');$('sound').setAttribute('aria-pressed',String(!muted));ui();};
$('settings').onclick=()=>{if(mode==='playing'||mode==='countdown'){rememberRacePhase();mode='paused';}l2UI?.setReviewExpanded(false);settingsOpen=true;input.clear();sound.pauseMenu();ui();if(!mobile())$('close-settings').focus();};
$('close-settings').onclick=()=>{carPaintPicker.close();settingsOpen=false;ui();if(!mobile())(trip&&mode==='paused'&&!brickCompleted?tripPauseDock?.controlsButton:document.getElementById(playerUi?'player-options':'l2-settings'))?.focus();};
const stageMusicLevel=readStageMusicLevel('outrun.coast.musicLevel',.59);
sound.configureMusic(stageMusicLevel);
const stageSfxLevel=readStageSfxLevel();
sound.configureSfx(stageSfxLevel);
if(playerUi){
 await tiresReady;
 if(signal.aborted)return;
 // unlock constructs the graph synchronously, then may wait for a gesture.
 void sound.unlock(false,false).catch(()=>{});
 sound.preloadRaceMusic();
}
$('swap').onchange=()=>{swapped=($('swap') as HTMLInputElement).checked;saveSwapped(swapped);applyLayout();};
$('car-paint').onchange=()=>{
 const requested=($('car-paint') as HTMLSelectElement).value;
 if(!isCarColor(requested))return;
 selectedCarColor=requested;saveCarColor(requested);
 (world.car.userData.paintController as CarPaintController|undefined)?.set(requested);
};
function toggleSceneQa(){
 if(!sceneInspector||l2UI?.feedbackOpen)return;
 if(sceneInspector.isOpen)sceneInspector.close();
 else{tripPauseDock?.collapse();l2UI?.setReviewExpanded(false);settingsOpen=false;sceneInspector.open();}
 ui();
}
addEventListener('keydown',e=>{
  if(!$('game-loading').hidden||e.isComposing||e.repeat||l2UI?.feedbackOpen)return;
  if(mode==='ready'&&e.code!=='KeyP')return;
  if(settingsOpen&&e.code==='Escape'){e.preventDefault();$('close-settings').click();return;}
  if(e.code==='Escape'&&mode==='paused'&&tripPauseDock?.back()){e.preventDefault();return;}
  if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable]'))return;
  if(e.code==='KeyQ'&&sceneInspector){e.preventDefault();toggleSceneQa();return;}
  if(e.code==='Escape'&&sceneInspector?.isOpen){e.preventDefault();toggleSceneQa();return;}
  if(e.code==='Escape'&&brickCompleted&&observed>=0){e.preventDefault();followRacer(-1);return;}
  if(!playerUi&&e.code==='F8'&&(mode==='playing'||(trip&&params.has('at')&&mode==='paused'))&&!settingsOpen){e.preventDefault();capturePhoto();return;}
  if(e.code==='Escape'){e.preventDefault();if(settingsOpen){$('close-settings').click();return;}pause();return;}
  if(settingsOpen)return;
  if(debugRace&&e.code==='KeyV'&&(mode==='playing'||mode==='countdown'||mode==='paused'||brickCompleted)){
   e.preventDefault();cycleRacer(1);return;
  }
  if(mode==='playing'||mode==='ready'){if(e.code==='KeyP'){e.preventDefault();pause();}else if(e.code==='KeyR'){e.preventDefault();requestRestart();}return;}
  if(trip&&mode==='paused'){
   const direct:Record<string,()=>void>={KeyP:brickCompleted?restart:resume,KeyR:requestRestart,KeyN:()=>{if(!playerUi)$('l2-next').click();},KeyC:()=>tripPauseDock?.focusControls(),KeyM:()=>{$('sound').click();},KeyF:()=>{$('fullscreen').click();},KeyE:()=>{telemetry?.save();}};
   if(direct[e.code]){e.preventDefault();direct[e.code]();return;}
  }
  const prefix='l2';
  const action:Record<string,string>={KeyP:playerUi?(brickCompleted?'result-replay':'player-play'):prefix?`${prefix}-play`:mode==='menu'?'drive':'resume',KeyR:playerUi?(brickCompleted?'result-replay':'player-restart'):prefix?`${prefix}-replay`:'restart',KeyN:playerUi?'':`${prefix}-next`,KeyB:`${prefix}-prev`,KeyC:playerUi?(brickCompleted?'':'player-options'):prefix?`${prefix}-settings`:'settings',KeyM:playerUi?(brickCompleted?'':'player-sound'):prefix?`${prefix}-sound`:'sound',KeyF:prefix?`${prefix}-fullscreen`:'fullscreen',KeyE:`${prefix}-export`};
  const vote:Record<string,string>={KeyK:'KEEP',KeyW:'REWORK',KeyX:'REJECT'};
  const button=vote[e.code]?document.querySelector<HTMLButtonElement>(prefix==='l2'?`[data-l2-vote="${vote[e.code]}"]`:`[data-vote="${vote[e.code]}"]`):document.getElementById(action[e.code]);
  if(button&&button.offsetParent!==null){e.preventDefault();button.click();return;}
  if(prefix==='l2'&&/^Digit[1-5]$/.test(e.code)){const difficulty=$('l2-difficulty') as HTMLSelectElement;difficulty.value=e.code.slice(-1);difficulty.dispatchEvent(new Event('change',{bubbles:true}));e.preventDefault();}
},{signal});
input.onFocusLoss=()=>{
 if((mode==='playing'||mode==='countdown')&&(document.hidden||!immersive.changingDisplay))freezeControls($('touch'),true);
};
sound.mix.watch(signal,()=>immersive.changingDisplay,()=>{
 if(mode==='playing'||mode==='countdown'){rememberRacePhase();mode='paused';input.clear();pad.neutralize();sound.pauseMenu();ui();}
 persistRace();
});
addEventListener('pagehide',persistRace,{signal});
addEventListener('outrun:back-attempt',()=>{
 if(mode==='playing'||mode==='countdown')pause();
 else persistRace();
},{signal});
function resize(){
  placeFpsExport();
  const width=$('app').clientWidth, height=$('app').clientHeight;
  if(driveFpsDiagnostics.enabled && (renderer.domElement.width!==Math.floor(width*renderer.getPixelRatio())||
   renderer.domElement.height!==Math.floor(height*renderer.getPixelRatio())))driveFpsDiagnostics.cancelWindow('畫面尺寸已變更');
  camera.aspect=width/height;camera.fov=cameraFov;camera.updateProjectionMatrix();renderer.setSize(width,height);
  refreshRaceHudSafeRect();input.clear();
  if(mobile()&&height>width&&(mode==='playing'||mode==='countdown')){rememberRacePhase();mode='paused';sound.pauseMenu();ui();}
}
addEventListener('resize',resize,{signal});addEventListener('orientationchange',resize,{signal});
visualViewport?.addEventListener('resize',resize,{signal});
document.addEventListener('fullscreenchange',()=>{resize();},{signal});
let physicsTrafficMs=0;
let sceneDrawCalls=0,sceneTriangles=0;
const cabinInput={airX:0,airZ:0,velocityX:0,velocityZ:0,yaw:0,time:0,preset:hairWindPreset(import.meta.env.DEV?(params.get('hairWind')??'wild'):null)};
function advance(dt:number,override?:InputState){
  const stream=world.streamer;
  if(observed>=0&&race.rivals[observed].finishTime!==null)followRacer(-1);
  if(observed>=0&&stream){
    stream.spectatorDistance=race.rivals[observed].distance;
    if(!stream.spectatorReady(stream.spectatorDistance)){holdRoad(true);return false;}
  }
  if(mode==='countdown'){
    if(!raceStartConfirmed)return false;
    if(document.hidden||document.documentElement.dataset.loading||(mobile()&&!landscapeReady())||contextLost||(stream&&!stream.ready))return false;
    input.update(dt);
    const throttle=(override??input.snapshot()).gas;
    state.rpm+=((throttle?4900:1000)-state.rpm)*(1-Math.exp(-dt*6));state.launchSlip=throttle?1:0;
    world.car.userData.motion.advance(0,0,dt,0,state.launchSlip,0);
    sound.update(0,0,throttle,dt,state);
    countdown-=dt;
    if(countdown<=1e-6)countdown=0;
    startSignals.advance(countdown,cue=>sound.raceStartCue(cue));
    if(countdown===0){mode='playing';if(fpsTestRequested){fpsTestRequested=false;driveFpsDiagnostics.startWindow();}ui();}
    return;
  }
  if(brickCompleted){if(gateClock.outcome==='finish')ceremonyTime+=dt;return;}
  if(arrival){
   if(mode!=='playing'||settingsOpen)return;
   const previous=state.distance,travel=stepArrival(arrival,dt);
   state.distance=coastEnd+travel.offset;state.speed=travel.speed;state.brakeSlip=brakeSkid(travel.speed,1);ceremonyTime+=dt;
   state.heading*=Math.exp(-4*dt);state.slip*=Math.exp(-4*dt);state.lateralRate=0;
   state.worldHeading=world.sample(state.distance).roadHeading+state.heading;
   lastControls={gas:false,brake:true,steer:0};world.streamer?.update(state.distance);
   world.car.userData.motion.advance(state.distance-previous,0,dt,0,0,0,cabinInput);
   sound.update(state.speed,0,false,dt,state);
   if(travel.stopped){previousTimes=touring||segment?[]:previousTimesFor('coast',recordEligible?elapsed:null);presentRaceResult();}
   return;
  }
  if(mode==='playing'&&!settingsOpen){world.streamer?.update(state.distance);if(contextLost||(world.streamer&&!world.streamer.canDrive(state.distance,worldSpeed(Math.max(0,state.speed))+5,dt))){holdRoad(true);sound.silenceRoad();return false;}holdRoad(false);}

  if(mode==='playing'&&!settingsOpen)input.update(dt,state.speed,state.lateral);
  else input.update(dt);
  if(mode==='playing'&&!settingsOpen){if(!touring)dt=Math.min(dt,Math.max(0,gateClock.deadline-elapsed));const beforeDistance=state.distance,beforeLateral=state.lateral,beforeLateralRate=state.lateralRate;const external=override??(import.meta.env.DEV?testControls:undefined),controls=external??{...input.snapshot(),rawSteer:input.arcadeAxis};lastControls={...controls};usedExternalControls=!!external;if(import.meta.env.DEV&&hardDetents){const q=quantizeSteering(controls.steer,state.effectiveSteer);state.appliedSteer=q;state.steerFrom=q;state.steerTo=q;state.steerTime=1;}const road=world.sample(state.distance),previousGear=state.gear,previousRpm=state.rpm;const gas=external?Number(controls.gas):input.pedal('gas',pad.throttle);
 cameraBrake=external?Number(controls.brake):input.pedal('brake',pad.braking);
 coastDriver.advance(state,controls,dt,road.curvature,world.sample(state.distance+state.speed*.22).curvature,world.halfAt(state.distance),
 road.tangent.y/Math.hypot(road.tangent.x,road.tangent.z),-Math.atan(road.right.y),!external&&inputMode==='touch',
 gas,cameraBrake);
 // The selected five-lane merge moves the road frame right; moving the car
 // left by the exact delta keeps the four old lanes physically stationary.
 if(world.junction)state.lateral-=interchangeCenterOffset(world.junction,state.distance)-interchangeCenterOffset(world.junction,beforeDistance);
 if(isHighRevUpshift(previousGear,state.gear,controls.gas,controls.brake,previousRpm))pendingExhaustRpm=Math.max(pendingExhaustRpm,previousRpm);trafficImpact.update(state,dt,world.halfAt(state.distance));const coneCollisions=cones?.stepContacts(elapsed+dt,state.distance,state.lateral,state.speed,{distance:beforeDistance,lateral:beforeLateral},playerHalf.x)??0;if(coneCollisions){finishStats.addCollisions(coneCollisions);state.speed*=.995;sound.coneHit(state.speed);}const triangleCollisions=triangles?.stepContacts(elapsed+dt,state.distance,state.lateral,state.speed,{distance:beforeDistance,lateral:beforeLateral},playerHalf.x)??0;if(triangleCollisions){finishStats.addCollisions(triangleCollisions);state.speed*=.995;sound.coneHit(state.speed);}
 const trafficStepStart=driveFpsDiagnostics.enabled?performance.now():0;
 traffic?.update(elapsed+dt,state.distance,state.lateral,worldSpeed(state.speed),undefined,undefined,!deferTrafficDraw);
 traffic?.playHorns(sound,state.distance,state.lateral);
 if(driveFpsDiagnostics.enabled)physicsTrafficMs+=performance.now()-trafficStepStart;
 const collision=traffic?.hit(elapsed+dt,state,{distance:beforeDistance,lateral:beforeLateral},dt,playerHalf.x,playerHalf.z,state.heading+trafficImpact.yaw+guardrail.yaw+rockContact.yaw+coastStoneContact.yaw,Number(controls.gas));if(collision){
  if(collision.civilian)sound.warnTraffic(elapsed+dt,elapsed+dt,collision.distance-state.distance,collision.lateral-state.lateral,collision.type===1||collision.type===2,true);
  coastDriver.contact(collision.severity);finishStats.addCollisions();trafficImpact.kick(state,collision);sound.impact(collision.severity,'vehicle');const contact=world.sample(collision.distance);trafficSparkOrigin.copy(contact.position).addScaledVector(contact.right,collision.lateral);trafficSparkOrigin.y+=.65;trafficSparks.burst(elapsed+dt,trafficSparkOrigin,contact.right,contact.tangent,collision.severity,'metal',worldSpeed(state.speed),collision.kind==='side'?-collision.side:0);}const stoneHit=coastUltraMode?coastStoneContact.update(state,{distance:beforeDistance,lateral:beforeLateral},dt,elapsed+dt):undefined;
 // Visible concrete blocks are tested first, so an invisible fallback does
 // not steal their impact. The fallback still closes real visual gaps.
 const impact=guardrail.update(state,beforeDistance,beforeLateral,dt,!!trip&&trip.seed===1);
 if(impact){
  coastDriver.contact(impact);finishStats.addCollisions();
  const material=coastUltraMode?coastContactSurface(guardrail.contactDistance,guardrail.contactSide):'metal';
  sound.impact(impact,material==='metal'?'guardrail':material==='concrete'?'concrete':'soft');
 }
 if(impact||(guardrail.touching&&state.speed>8&&elapsed+dt>=nextCoastRailSpark)){
   const material=coastUltraMode?coastContactSurface(guardrail.contactDistance,guardrail.contactSide):'metal';
   // Use the actual edge collision; a soft boundary remains a dust puff.
   if(impact||material!=='soft'){
   const surfaceFrame=world.sample(guardrail.contactDistance);
   const side=guardrail.contactSide;
   sparkOrigin.copy(surfaceFrame.position).addScaledVector(surfaceFrame.right,guardrail.contactEdge);
   sparkOrigin.y+=material==='metal'?.51:material==='concrete'?.42:.14;
   impactSparks.burst(elapsed+dt,sparkOrigin,surfaceFrame.right.clone().multiplyScalar(side),surfaceFrame.tangent,
    impact||.29,material==='concrete'?'stone':material,worldSpeed(state.speed),material==='soft'?0:-.5);
    nextCoastRailSpark=elapsed+dt+.095;
   }
 }
 const rockHit=rockContact.update(state,{distance:beforeDistance,lateral:beforeLateral},dt);
 if(rockHit){
  finishStats.addCollisions();sound.impact(rockHit.severity,'concrete');
  const rockFrame=world.sample(rockHit.distance);
  sparkOrigin.copy(rockFrame.position).addScaledVector(rockFrame.right,rockHit.lateral);
  sparkOrigin.y+=.72;
  impactSparks.burst(elapsed+dt,sparkOrigin,rockFrame.right,rockFrame.tangent,rockHit.severity,'concrete');
 }
 if(stoneHit){
  finishStats.addCollisions();sound.impact(stoneHit.severity,'concrete');
  const stoneFrame=world.sample(stoneHit.distance);
  sparkOrigin.copy(stoneFrame.position).addScaledVector(stoneFrame.right,stoneHit.lateral);
  sparkOrigin.y+=.47;
  impactSparks.burst(elapsed+dt,sparkOrigin,stoneFrame.right,stoneFrame.tangent,stoneHit.severity,'stone',worldSpeed(state.speed),-Math.sign(stoneHit.lateral)*.45);
 }

 const rivalHit=race.step(dt,state,{distance:beforeDistance,lateral:beforeLateral});
 const next=raceGates[gateClock.next];
 const gateEvent=stepPresentedCheckpoint(checkpointHud,checkpointCue,gateClock,beforeDistance,state.distance,elapsed,elapsed+dt,
  state.distance>=next.at?race.rivals.map(r=>({id:r.entry.id,from:r.previousDistance,to:r.distance})):[]);
 if(gateEvent?.kind==='timeout'){elapsed=gateEvent.time;state.distance=gateEvent.at;state.speed=0;race.playerFinish=null;presentRaceResult();return;}
 if(gateEvent?.kind==='gate')nextRaceHud=0;
 splits.advance(beforeDistance,state.distance,elapsed,dt);
 // A4 warning reflectors fly when hit by real rivals or civilian traffic,
 // not only by the player. Everyone uses the same single-flight pool.
 if(triangles){
  const rivals=race.rivals.filter(r=>r.finishTime===null).map((r,i)=>({
   id:-1000-i,previousDistance:r.previousDistance,previousLateral:r.previousLateral,
   distance:r.distance,lateral:r.lateral,
   speed:worldSpeed(r.speed),halfWidth:r.width*.5,
  }));
  triangles.hitByVehicles(elapsed+dt,[...(traffic?.hazardSweeps()??[]),...rivals]);
 }
 const rivalPasses=rivalOvertakes.update(state.distance,race.rivals);
 rivalPassCount+=rivalPasses.length;
 if(rivalHit){
  coastDriver.contact(rivalHit.severity);finishStats.addCollisions();trafficImpact.kick(state,rivalHit);sound.impact(rivalHit.severity,'vehicle');
  const p=world.sample(rivalHit.distance);
  trafficSparkOrigin.copy(p.position).addScaledVector(p.right,rivalHit.lateral);trafficSparkOrigin.y+=.55;
  trafficSparks.burst(elapsed+dt,trafficSparkOrigin,p.right,p.tangent,rivalHit.severity,'metal',worldSpeed(state.speed),rivalHit.kind==='side'?-rivalHit.side:0);
 }
 const cameraForce=Math.max(collision?.severity??0,rivalHit?.severity??0,impact??0,rockHit?.severity??0,stoneHit?.severity??0);
 if(cameraForce)coastChaseFeel.kick(cameraForce,collision?.side??rivalHit?.side??(impact?-guardrail.contactSide:-Math.sign(state.lateral)));
 updateCoastFootprint(state,world.halfAt(state.distance));
 const travel=state.distance-beforeDistance,roadSpeed=dt>0?travel/dt:0;
 // Lane-relative acceleration plus the turn of the road's own reference frame.
 const rightAcceleration=dt>0?(state.lateralRate-beforeLateralRate)/dt+road.curvature*roadSpeed*roadSpeed:0;
 const motion=world.car.userData.motion;
 if(rivalPasses.length){const gesture=motion.onRivalPass();if(gesture)sound.passengerCue(gesture);}
 const afterRoad=world.sample(state.distance);
 const worldX=afterRoad.position.x+afterRoad.right.x*state.lateral,worldZ=afterRoad.position.z+afterRoad.right.z*state.lateral;
 const breeze=sampleCoastWind(worldX,worldZ,elapsed);
 cabinInput.airX=breeze.x;cabinInput.airZ=breeze.z;
 cabinInput.velocityX=dt>0?(worldX-road.position.x-road.right.x*beforeLateral)/dt:0;
 cabinInput.velocityZ=dt>0?(worldZ-road.position.z-road.right.z*beforeLateral)/dt:0;
 cabinInput.yaw=-afterRoad.roadHeading-state.heading;cabinInput.time=elapsed;
 if(motion.advance(travel,rivieraWheelInput(-state.lateralRate),dt,rightAcceleration,state.launchSlip,state.brakeSlip,cabinInput))sound.passengerCue('clap');
 elapsed+=dt;finishStats.addFrame(dt,state.speed);if(stage&&telemetry)telemetry.observe({t:elapsed,s:state.distance-BRICK_START,brake:controls.brake,gas:controls.gas,offRoad:state.offRoad,steer:state.appliedSteer,gear:state.gear});if(l2UI&&history.due(elapsed))history.record(feedbackAnchor());if(telemetry?.due(elapsed)){const sceneSample=coastGameplayAt(state.distance);telemetry.record({t:elapsed,s:state.distance-BRICK_START,speed:state.speed*3.6,gear:state.gear,rpm:state.rpm,gas:controls.gas,brake:controls.brake,steer:state.appliedSteer,rawSteer:controls.rawSteer??controls.steer,curvature:road.curvature,requiredSteer:state.requiredSteer,grade:state.grade,halfWidth:world.halfAt(state.distance),lanes:sceneSample.lanes,active:sceneSample.active,roadX:state.lateral,offRoad:state.offRoad,world:sceneSample.world,beat:sceneSample.beat,input:external?'scripted':inputMode});}sound.musicScene(state.distance<musicCues[0]?0:state.distance<musicCues[1]?1:state.distance<musicCues[2]?2:3);sound.update(state.speed,state.slip,gas,dt,state,trafficImpact.slide,traffic?.skidIntensity??0);sound.passBy(elapsed,state.distance,state.lateral,playerProjectedHalfWidth(state.heading),traffic?.audioActors()??[],collision?.actorId??rivalHit?.actorId,race.rivals,coastAidPose);if(gateEvent?.kind==='finish'){
   elapsed=gateEvent.time;race.playerFinish=elapsed;
   state.distance=coastEnd;
   playStats.end('finish');
   arrival=createArrival(state.speed,world.length-coastEnd);input.clear();testControls=undefined;
   world.car.userData.motion.heroineAction('victory');forgetRace();ui();
  }}else if(!sound.mix.inMenu)sound.pause();
}
function groundHeight(height:number,lateral:number,rightY:number){
  if(lateral<-11&&coastRunoffWidth(state.distance)>0){
   return coastBeachHeight(lateral,height,rightY,state.distance)-rightY*lateral;
  }
  if(brick)return height+(Math.abs(lateral)>world.halfAt(state.distance)?-.1:0);
  if(lateral < -13)return THREE.MathUtils.lerp(height-.1,-5.05,Math.min(1,(-lateral-13)/14));
  if(lateral>13)return height-.12-Math.min(1,(lateral-13)/62)*2.88;
  return height+(Math.abs(lateral)>world.half?-.1:0);
}
function render(dt:number,draw=true){
  if(isPausedRace()&&!recoveryFramePending&&observed<0&&!inspectionView&&!bridgeInspection&&!macroOverhead){
   // Render the last posed scene without advancing camera, particles or either HUD.
   if(draw&&!contextLost)renderer.render(world.scene,camera);
   return;
  }
  if(draw){updateTidalApron(state.distance);updateGateMarkers(state.distance);updateSupporters(state.distance,elapsed+ceremonyTime);updateFinishFestival(state.distance);updateFinishFireworks(gateClock.outcome==='finish'?ceremonyTime:0);}
  views?.prepare();
  const rig=arcadeChase(state.speed,state.lateral,state.velocityHeading,state.slipAngle,phoneChase);
  const glance=gateClock.outcome==='finish'&&!reducedChaseMotion.matches&&observed<0&&
    !inspectionView&&!bridgeInspection&&!macroOverhead&&Math.abs(cameraOrbit.angle)<.025
   ?coastArrivalGlance(ceremonyTime,state.speed):0;
  cameraFov=phoneChase&&mode==='ready'?rig.fov:followArcadeFov(cameraFov,rig.fov+4.2*glance,dt);
  if(Math.abs(camera.fov-cameraFov)>.012){camera.fov=cameraFov;camera.updateProjectionMatrix();}
  const fpsProfiling=driveFpsDiagnostics.enabled&&mode==='playing';
  const prepStart=fpsProfiling?performance.now():0;
  coastBoats?.update(elapsed,camera);
  beachStudy.userData.update(elapsed);
  workingHarbour?.update(state.distance,elapsed);
  coastalFlights?.update(elapsed,state.distance);
  const p=world.sample(state.distance);
  world.car.position.copy(p.position).addScaledVector(p.right,state.lateral);
  world.car.position.y=groundHeight(p.position.y,state.lateral,p.right.y)+p.right.y*state.lateral+.04;
  world.car.rotation.set(-Math.atan2(p.tangent.y*Math.cos(state.heading),Math.hypot(p.tangent.x,p.tangent.z)),-p.roadHeading-state.heading-guardrail.yaw-trafficImpact.yaw-rockContact.yaw-coastStoneContact.yaw,guardrail.roll+trafficImpact.roll+rockContact.roll+coastStoneContact.roll+state.weightRoll);
  if(p.right.y!==0){
    // Grade remains a handling input from the unchanged centerline. Only pose uses cross-slope.
    const grade=p.tangent.y/Math.hypot(p.tangent.x,p.tangent.z),cross=p.right.y;
    const slopeChange=(world.sample(state.distance+.5).right.y-world.sample(state.distance-.5).right.y)*state.lateral;
    world.car.rotation.x=-Math.atan((grade+slopeChange)*Math.cos(state.heading)+cross*Math.sin(state.heading));
    world.car.rotation.z+=Math.atan(-cross*Math.cos(state.heading));
  }
  if(mobileCarShadow){
   mobileCarShadow.mesh.visible=!coastShadowTechniqueEnabled('dynamicMap')&&coastShadowTechniqueEnabled('contactDecals');
   mobileCarShadow.update(world.sample,world.halfAt,world.length,state.distance,state.lateral);
  }
  if(coastDuskShadows)coastDuskShadows.update(
   world.car.position,groundHeight(p.position.y,state.lateral,p.right.y)+p.right.y*state.lateral,state.distance);
  const chaseActive=mode==='playing'&&!brickCompleted&&!settingsOpen&&observed<0&&!inspectionView&&!bridgeInspection&&!macroOverhead&&!reducedChaseMotion.matches;
  coastChaseFeel.begin(state.distance,state.lateral);
  if(chaseActive&&state.speed>39&&Math.abs(cameraOrbit.angle)<.025){
   for(const a of traffic?.audioActors()??[])if(a.visible&&!a.stationary)coastChaseFeel.consider(a.id,a.distance,a.lateral);
   for(const r of race.rivals)if(r.finishTime===null)coastChaseFeel.consider(r.entry.id,r.distance,r.lateral);
  }
  const chaseMotion=coastChaseFeel.step(state.speed,arrival?0:state.rawSteer,dt,chaseActive);
  const surface=coastSurfaceAt(state.distance,undefined,state.lateral);
  const axleJoint=surface.concrete?Math.max(coastSurfaceAt(state.distance+1.32).joint,coastSurfaceAt(state.distance-1.32).joint*.62):0;
  const roadRide=mode==='playing'&&coastUltraMode&&!reducedChaseMotion.matches?
   coastSurfaceRide(state.distance,state.speed,surface.gravel,axleJoint):null;
  if(coastUltraMode&&mode==='playing')farmSuspension.update(state.distance,state.lateral,state.speed,draw?dt:0);
  world.car.userData.applyChassisMotion(
   chaseMotion.bodyY+(roadRide?.heave??0)*(1+farmSuspension.heave*4)+farmSuspension.heave,
   chaseMotion.bodyPitch+(roadRide?.pitch??0)+farmSuspension.pitch);
  const eyeFrame=world.sample(Math.max(0,state.distance-rig.behind-1.22*glance)),aimFrame=world.sample(Math.min(world.length,state.distance+rig.ahead));
  poseArcadeChase(rig,state.distance,coastCameraRoad,targets.eye,targets.look,world.car.position,camera.fov,camera.aspect);
  views?.adapt(dt,state.distance,state.speed,mode==='playing'?cameraBrake:0,
   coastCameraRoad,targets.eye,targets.look,phoneChase,observed<0&&!arrival&&!brickCompleted&&!inspectionView&&!bridgeInspection&&!macroOverhead);
  if(glance>0){
   targets.eye.addScaledVector(p.tangent,-1.22*glance);targets.eye.y+=.37*glance;
   targets.look.addScaledVector(aimFrame.right,-10.4*glance);
   targets.look.y+=.18*glance;
  }
  if(observed<0&&!inspectionView&&!bridgeInspection)cameraOrbit.apply(targets,world.car.position);
  camera.up.set(0,1,0);camera.position.copy(targets.eye);camera.lookAt(targets.look);
  if(chaseActive&&Math.abs(cameraOrbit.angle)<.025){
   const focus=coastChaseFeel.target;
   if(focus.active){const a=world.sample(focus.distance);chaseAnchor.copy(a.position).addScaledVector(a.right,focus.lateral);chaseAnchor.y+=.77;}
   coastChaseFeel.apply(camera,targets.look,focus.active?chaseAnchor:null,eyeFrame.right);
  }
  if(import.meta.env.DEV&&inspectionView){
    world.car.updateMatrixWorld(true);
    const offset=inspectionView==='rear3q'?new THREE.Vector3(4,2.7,-6):inspectionView==='front'?new THREE.Vector3(3,2.7,6):inspectionView==='side'?new THREE.Vector3(6,2.8,0):new THREE.Vector3(0,5.8,-2.3);
    camera.position.copy(world.car.localToWorld(offset));camera.lookAt(world.car.localToWorld(new THREE.Vector3(0,.8,0)));
  }
  if(import.meta.env.DEV&&bridgeInspection){const q=world.sample(state.distance);camera.position.copy(q.position).addScaledVector(q.right,140).addScaledVector(q.tangent,-100).add(new THREE.Vector3(0,18,0));camera.lookAt(q.position.clone().add(new THREE.Vector3(0,-7,0)));}
  if(import.meta.env.DEV&&macroOverhead){const q=world.sample(kentingPlaced(5920));camera.position.copy(q.position).add(new THREE.Vector3(0,1700,0));camera.up.copy(world.sample(kentingPlaced(7000)).tangent);camera.lookAt(q.position);}
  const followed=race.rivals[observed];
  const cameraOnRival=!!followed&&(!world.streamer||world.streamer.spectatorReady(followed.distance));
  if(cameraOnRival){playerCamera.copy(camera);rivalView.chase(observed,camera);}
  views?.frame(dt,state.speed,chaseMotion,phoneChase,observed<0&&!arrival&&!brickCompleted&&!inspectionView&&!bridgeInspection&&!macroOverhead);
  levelChaseCamera(camera,world.car,mode==='playing'&&observed<0&&!arrival&&!brickCompleted?input.cameraRoll:0,views?.protectTail);
  const worldStart=perfEnabled||fpsProfiling?performance.now():0;
  if(fpsProfiling)driveFpsDiagnostics.cpu('otherRender',worldStart-prepStart);
  world.update(elapsed,state.speed,state.slip,state.distance,
   coastUltraMode?hazeSight.set(0,0,-1).applyQuaternion(camera.quaternion):undefined);
  if(perfEnabled)worldTotal+=performance.now()-worldStart;
  if(fpsProfiling)driveFpsDiagnostics.cpu('world',performance.now()-worldStart);
  if(!draw)return;
  prefabQa?.update(camera,state.distance);
  if(r5LessonBadge){
   const lesson=coastLessonAt(state.distance);
   const approaching=COAST_STAGE.onboarding.driftLessons.find(
    d=>state.distance>=d.start-240&&state.distance<d.start);
   const chapter=coastScenicActAt(state.distance-coastStart),hero=coastHeroNear(state.distance);
   const caption=lesson
    ?`R5 · ${lesson.id} ${lesson.label} · ${Math.floor(state.distance)} / ${lesson.end}m`
    :approaching
     ?`R5 · ${approaching.id} 甩尾彎將至 · ${Math.ceil(approaching.start-state.distance)}m · 建議 ${approaching.suggestedEntryKmh}km/h`
     :hero
      ?`R5c · ${hero.label} · ${Math.round(hero.distance-state.distance)}m · ${chapter.label}`
      :`R5c · ${chapter.label} · ${Math.floor(state.distance)}m`;
   if(r5LessonBadge.textContent!==caption)r5LessonBadge.textContent=caption;
  }
  const raceEffectTime=3-countdown+race.time;
  rivalView.update(cameraOnRival?followed.distance:state.distance,raceEffectTime,mode==='countdown'||isFrozenCountdown(),observed,actorRoadReady,camera,renderer.domElement.clientHeight,mobile(),raceHudSafeRect);
  sound.rivals(race.rivals,{distance:state.distance,lateral:state.lateral,speed:state.speed},mode==='countdown',mode==='playing'||mode==='countdown');
  raceHud();
  const light=$('ready-countdown');
  const showLight=countdown>0&&!document.documentElement.dataset.loading&&
   (mode==='countdown'||isFrozenCountdown()||mode==='playing'&&race.time<.85||
    mode==='paused'&&pausedRacePhase==='playing'&&race.time<.85);
  light.hidden=!showLight;
  if(showLight){const label=countdown>0?String(Math.ceil(countdown)):'GO!';if(light.textContent!==label)light.textContent=label;}
  const remainingRenderStart=fpsProfiling?performance.now():0;
  const activeSmokeBiome=world.weightsAt(state.distance);
  tireEffects.setSceneSmoke(activeSmokeBiome,coastUltraMode);
  traffic?.setSmokeScene(activeSmokeBiome);
  const sceneryCenter=cameraOnRival?followed.distance:state.distance;
  cones?.update(elapsed,sceneryCenter,state.lateral,state.speed);triangles?.update(elapsed,sceneryCenter,state.lateral,state.speed);
  const trafficStart=fpsProfiling?performance.now():0;
  traffic?.update(race.time,state.distance,state.lateral,worldSpeed(state.speed),cameraOnRival?playerCamera:camera,renderer.domElement.height,true,mode==='playing'&&!arrival&&observed<0);
  if(observed>=0)traffic?.drawForObserver(cameraOnRival?followed.distance:null,race.time);
  const trafficEnd=fpsProfiling?performance.now():0;
  const displayMode=mode==='countdown'?'playing':mode;l2UI?.update(displayMode,settingsOpen,brickCompleted,brick?(state.distance-BRICK_START)/brick.length:0,elapsed);// The input-mode change handler already refreshes hints immediately.
   // Check newly-mounted QA controls only once every ~60 rendered frames;
   // avoid querying and mutating DOM every game frame on Pixel 8.
  if((hintRefreshTicks++%60)===0)refreshHints();
  world.car.userData.motion.render();
  const rayStart=perfEnabled||fpsProfiling?performance.now():0;
  groundWheels();
  const rayEnd=perfEnabled||fpsProfiling?performance.now():0;
  let shoulderContacts=0,roadContacts=0;
  if(mode==='playing')for(const c of wheelContacts){
   if(!c.surface||c.gap===null||Math.abs(c.gap)>=.12)continue;
   if(c.onRoad)roadContacts++;else shoulderContacts++;
  }
  sound.surface(state.speed,shoulderContacts,dt,coastUltraMode?surface.gravel:0,coastUltraMode?surface.concrete:0,axleJoint,roadContacts/4);
  const effectsStart=fpsProfiling?performance.now():0;
  const driving=mode==='playing';
  const playerTrail=driving&&!arrival?driftTrailIntensity(state.slipAngle):0;
  // The official race clock stops at the finish, but the tires still move on the runout.
  tireEffects.update(raceEffectTime+ceremonyTime,state.speed,Math.max(sound.skidFeedback.intensity,driving?state.brakeSlip:0),
    wheelContacts,renderer.domElement.height*camera.projectionMatrix.elements[5]/2,(driving||mode==='countdown')?state.launchSlip:0,playerTrail,driving?state.brakeSlip:0);
  if(wheelContacts.some(c=>c.onRoad===false&&!!c.surface))dustEffects.setDustTint(world.weightsAt(state.distance));
  dustEffects.update(elapsed,state.speed,0,wheelContacts,1);
  const splashTime=elapsed+ceremonyTime;
  for(const c of wheelContacts)farmSpray.wheel(c.name,splashTime,driving&&c.surface&&c.onRoad&&Math.abs(c.gap??1)<.12?
    {distance:c.roadStation,x:c.roadLateral,surface:c.surface,side:c.side,speed:state.speed}:null);
  farmSpray.update(splashTime,renderer.domElement.height);
  impactSparks.update(elapsed,sparkOrigin,p.right,p.tangent,0,worldSpeed(state.speed));
  trafficSparks.update(elapsed,trafficSparkOrigin,p.right,p.tangent,trafficImpact.flash>0?(trafficImpact.event?.severity??0):0,worldSpeed(state.speed));
  brakeLights.set(mode==='playing'&&lastControls.brake);
  if(pendingExhaustRpm>0&&mode==='playing')exhaustEffects.burst(elapsed,pendingExhaustRpm);
  pendingExhaustRpm=0;
  exhaustEffects.update(elapsed,mode==='playing');
  const renderStart=perfEnabled?performance.now():0;
  if(perfEnabled)raycastTotal+=rayEnd-rayStart;
  if(fpsProfiling){
   driveFpsDiagnostics.cpu('effects',performance.now()-effectsStart);
   driveFpsDiagnostics.cpu('trafficUpdate',trafficEnd-trafficStart);
   driveFpsDiagnostics.cpu('wheelGroundRaycasts',rayEnd-rayStart);
   driveFpsDiagnostics.cpu('otherRender',(trafficStart-remainingRenderStart)+(rayStart-trafficEnd)+(effectsStart-rayEnd));
   driveFpsDiagnostics.beginGpu(state.distance);
  }
  const oceanBegin=fpsProfiling?performance.now():0;
  if(ultraOcean?.mesh.visible)ultraOcean.update(camera,dt);
  if(fpsProfiling)driveFpsDiagnostics.cpu('ocean',performance.now()-oceanBegin);
  const boatShadowBegin=fpsProfiling?performance.now():0;
  if(ultraOcean?.mesh.visible)ultraOcean.boatShadow.update(renderer,camera,dt);
  if(fpsProfiling)driveFpsDiagnostics.cpu('boatShadow',performance.now()-boatShadowBegin);
  const sceneDrawBegin=fpsProfiling?performance.now():0;
  if(import.meta.env.DEV&&optionBDaylight){world.scene.background=new THREE.Color('#b8d4e9');world.scene.fog?.color.set('#b8d4e9');}
  const savedFog=world.scene.fog;
  if(import.meta.env.DEV&&macroOverhead)world.scene.fog=null; // labelled geometry-only QA overview
  if(deferTrafficDraw)world.streamer?.updateNatureView(camera,coastShadowTechniqueEnabled('staticMap')||coastShadowTechniqueEnabled('dynamicMap'));
  farmProbeTime.value=elapsed+ceremonyTime;
  renderer.render(world.scene,camera);
  if(!contextLost)recoveryFramePending=false;
  world.scene.fog=savedFog;
  if(fpsProfiling){
   driveFpsDiagnostics.cpu('mainScene',performance.now()-sceneDrawBegin);
   driveFpsDiagnostics.endGpu();
   // Background streaming can render again before the end of the rAF callback.
   sceneDrawCalls=renderer.info.render.calls;
   sceneTriangles=renderer.info.render.triangles;
  }
  if(perfEnabled)renderTotal+=performance.now()-renderStart;frames++;
  const displaySpeed=(cameraOnRival?followed.speed:state.speed)*3.6;
  speedHud.update(displaySpeed,cameraOnRival?followed.gearbox:state);
}
let photoStatusTimer=0;
const photos=new PhotoCapture(renderer.domElement,()=>render(0),()=>{const p=world.sample(state.distance);return {buildVersion:GAME_VERSION,fps:perf.fps,stageCode:stage?.stageCode??'FREE',seed:stage?.seed??0,capturedAt:new Date().toISOString(),time:elapsed,distance:state.distance,speed:state.speed*3.6,steer:state.appliedSteer,grade:state.grade,roadX:state.lateral,halfWidth:world.halfAt(state.distance),carPosition:world.car.position.toArray(),carRotation:[world.car.rotation.x,world.car.rotation.y,world.car.rotation.z],roadPosition:p.position.toArray(),surfaceGap:surfaceError(),wheels:wheelContacts};},message=>{if(signal.aborted)return;$('photo-status').textContent=message;$('photo-status').hidden=false;clearTimeout(photoStatusTimer);photoStatusTimer=window.setTimeout(()=>{$('photo-status').hidden=true;},message==='📸 Saved'?2000:7000);});
function capturePhoto(){if(settingsOpen||l2UI?.feedbackOpen||mode==='countdown')return;const meta=photos.capture();if(meta){telemetry?.mark('photo',elapsed,state.distance-BRICK_START,meta);}}
$('photo-button').onclick=capturePhoto;
// Keep the developer-only QA archive separate from local player screenshots.
const photograph=playerUi?mountRacePhoto({stage:'海濱公路',signal,distance:()=>state.distance-coastStart,
 render:()=>{renderer.render(world.scene,camera);return renderer.domElement;}}):capturePhoto;
const pad=new GamepadInput(input,action=>{
 if(action==='photo'){void photograph();return;}
 if(exitAction(action))return;
 if(brickCompleted&&!standingsPanel.hidden){
  const actions=[$('result-replay'),$('result-menu')];
  const selected=actions.indexOf(document.activeElement as HTMLElement);
  if(action==='confirm'){actions[Math.max(0,selected)].click();return;}
  if(action==='back'){actions[1].click();return;}
  if(action==='left'||action==='right'||action==='up'||action==='down'){
   const delta=action==='left'||action==='up'?-1:1;
   // On touch there may be no focused button until the controller moves.
   actions[((selected<0?0:selected)+delta+actions.length)%actions.length].focus({preventScroll:true});
  }
  return;
 }
 if(action==='camera-reset'){if(!settingsOpen&&observed<0&&!sceneInspector?.isOpen)cameraOrbit.reset();return;}
 if(action==='qa'){toggleSceneQa();return;}
 if(brickCompleted&&observed>=0&&(action==='back'||action==='confirm')){followRacer(-1);return;}
 if(!settingsOpen&&trip&&mode==='paused'&&action==='back'&&tripPauseDock?.back())return;
 if(sceneInspector?.isOpen&&['confirm','back','pause','up','down','left','right'].includes(action)&&sceneInspector.control(action as 'confirm'|'back'|'pause'|'up'|'down'|'left'|'right'))return;
 if(action==='fullscreen'){void immersive.toggle();return;}
 if(action==='camera-prev'||action==='camera-next'){
  if(debugRace&&!settingsOpen&&(mode==='playing'||mode==='countdown'||mode==='paused'||brickCompleted))
   cycleRacer(action==='camera-prev'?-1:1);
  return;
 }
 if(action==='pause'){if(settingsOpen||l2UI?.feedbackOpen)return;if(mode==='menu'||brickCompleted)restart();else pause();return;}
 if(mode==='ready')return;
 if(settingsOpen&&['confirm','back','up','down','left','right'].includes(action)
  &&carPaintPicker.handle(action as 'confirm'|'back'|'up'|'down'|'left'|'right'))return;
 if(action==='back'){if(settingsOpen)$('close-settings').click();else if(mode==='playing'||isPausedRace())pause();return;}
 if(mode==='playing')return;
 const scope=(settingsOpen?$('preferences'):trip&&mode==='paused'&&!brickCompleted?tripPauseDock?.element:playerUi?(brickCompleted?$('race-standings'):$('player-start')):document.getElementById('l2-lab'));
 if(!scope)return;
 const active=document.activeElement;
 if((action==='left'||action==='right')&&active instanceof HTMLInputElement&&active.type==='range'&&scope.contains(active)){
  if(action==='right')active.stepUp();else active.stepDown();active.dispatchEvent(new Event('input',{bubbles:true}));return;
 }
 const items=Array.from(scope.querySelectorAll<HTMLElement>('button,a,input,select')).filter(x=>x.offsetParent!==null&&!x.hasAttribute('disabled'));
 // Scene QA remains available via its explicit button/Y shortcut, outside menu navigation.
 if(action==='confirm'){const active=document.activeElement as HTMLElement;if(items.includes(active))active.click();else items[0]?.click();return;}
 const index=items.indexOf(document.activeElement as HTMLElement),delta=action==='up'||action==='left'?-1:1;items[(index<0?0:(index+delta+items.length)%items.length)]?.focus();
},()=>setInputMode('gamepad'),()=>{if(inputMode==='gamepad')setInputMode(mobile()?'touch':'keyboard');});
pad.analogDrive=true;
const perfEnabled=false; // retired URL profiler
const perf={fps:0,startupMs:0,raycastMs:0,renderMs:0,worldMs:0,pixelRatio:renderer.getPixelRatio(),shadows:renderer.shadowMap.enabled};
let perfFrames=0,perfSince=performance.now(),raycastTotal=0,renderTotal=0,worldTotal=0;
const perfPanel=perfEnabled?document.createElement('pre'):undefined;
if(perfPanel){perfPanel.id='perf';perfPanel.style.cssText='position:fixed;left:8px;top:50px;z-index:100;pointer-events:none;background:#102a35dd;color:white;padding:8px;font:12px monospace';document.getElementById('app')!.append(perfPanel);}
const streamHudEnabled=false; // retired URL stream HUD
const streamDiagnosticMode=false; // FPS JSON still available
const streamLog:unknown[]=[];
let streamSampleAt=0,streamSampleDistance=state.distance;let observedWorldTravelSpeedMps:number|null=null;
const diagnosticSnapshot=()=>{const started=performance.now(),stream=world.streamer?.stats;const row={build:'S1-stream-diagnostics',schemaVersion:2,observedWorldTravelSpeedMps,travelSampleAt:streamSampleAt,unheldTravelSpeedMps:worldSpeed(state.speed),trip:trip?.tripCode,wall:performance.now(),elapsed,distance:state.distance,speed:state.speed,fps:perf.fps,held:streamHeld,stalls:streamStalls,waitMs:streamWaitMs+(streamHeld?performance.now()-streamHoldSince:0),contextLost,stallEvents:streamStallEvents.map(e=>({...e,durationMs:e.durationMs??performance.now()-e.start})),lifecycle:world.streamer?.diagnosticsSnapshot(worldSpeed(state.speed)),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,programs:renderer.info.programs?.length??null,gpuMemoryBytes:null,memory:{...renderer.info.memory,heap:(performance as any).memory?.usedJSHeapSize??null,heapLimit:(performance as any).memory?.jsHeapSizeLimit??null},stream:stream?{...stream,history:[...stream.history.filter(h=>h.kind.endsWith('-cpu')||h.kind==='worker-wall').slice(-12),...stream.history.filter(h=>!h.kind.endsWith('-cpu')&&h.kind!=='worker-wall').slice(-18)]}:null};return {...row,snapshotCpuMs:performance.now()-started};};
const exportStreamLog=()=>{
  const payload={samples:streamLog,latest:diagnosticSnapshot(),workerHistory:world.streamer?.stats.history};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='outrun-stream-diagnostics.json';
  link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
const streamPanel=streamDiagnosticMode&&!streamHudEnabled?document.createElement('div'):undefined;
if(streamPanel){
  streamPanel.id='stream-diagnostics';
  streamPanel.style.cssText='position:fixed;top:48px;left:8px;z-index:151;background:#102a35dd;color:white;padding:6px;font:11px monospace;max-width:70vw';
  const text=document.createElement('pre'),button=document.createElement('button');
  text.id='stream-diagnostic-text';button.textContent='Export stream log';button.onclick=exportStreamLog;
  streamPanel.append(text,button);document.getElementById('app')!.append(streamPanel);
}
const streamHud=streamHudEnabled?new StreamHealthHud($('app'),exportStreamLog):undefined;
if(streamDiagnosticMode)(window as any).__streamDiagnostics={snapshot:diagnosticSnapshot,exportJson:exportStreamLog};
function recordStreamDiagnostics(now:number){if(!streamDiagnosticMode||now-streamSampleAt<1000)return;observedWorldTravelSpeedMps=streamSampleAt&&state.distance>=streamSampleDistance?(state.distance-streamSampleDistance)*1000/(now-streamSampleAt):null;streamSampleAt=now;streamSampleDistance=state.distance;const row=diagnosticSnapshot();const {records:omittedRecords,...sampleLifecycle}=row.lifecycle??{};streamLog.push({...row,lifecycle:sampleLifecycle});if(streamLog.length>900)streamLog.shift();const c=row.stream;
  if(streamPanel)$('stream-diagnostic-text').textContent='S1 · '+Math.round(row.distance)+'m · '+Math.round(row.elapsed)+'s\nRoad '+c?.currentRoad+' / next '+c?.nextRoad+' · stalls '+row.stalls+'\nqueue '+c?.queued+' / retire '+c?.retiring+' · retries '+c?.retries+'\n'+(c?.fatal||c?.pending?.kind||'ready');
  if(streamHud){
    const lifecycle=row.lifecycle,desired=new Set(c?.desired??[]),near=lifecycle?.nearby??[];
    streamHud.update({
      roadReady:c?.chunks.filter(chunk=>desired.has(chunk.index)&&chunk.road==='ready').length??0,
      roadDesired:desired.size,
      sceneryReady:near.filter(chunk=>chunk.scenery==='ready').length,
      sceneryNearby:near.length,
      roadAheadM:lifecycle?.roadAheadM??0,
      roadHeadroomSeconds:lifecycle?.roadHeadroomSeconds??null,
      atRouteEnd:world.length-row.distance<=(lifecycle?.roadAheadM??0)+1,
      roadP95Ms:lifecycle?.distributions?.road?.workerCpuMs?.p95??null,
      roadSampleCount:lifecycle?.distributions?.road?.workerCpuMs?.count??0,
      workerPending:c?.pending?.kind??null,
      workerAgeMs:c?.pending?.ageMs??null,
      roadsUnrequested:lifecycle?.queues?.roadUnrequested??0,
      sceneryUnrequested:lifecycle?.queues?.sceneryUnrequested??0,
      commitQueue:(lifecycle?.queues?.road??0)+(lifecycle?.queues?.scenery??0),
      retireQueue:lifecycle?.queues?.retirement??0,
      heapUsedBytes:row.memory.heap,heapLimitBytes:row.memory.heapLimit,
      geometries:row.memory.geometries,textures:row.memory.textures,
      fps:row.fps,stalls:row.stalls,
    });
  }
}

// Prepare only after entering the highway; rebase on a straight after readiness.
// Retired chapter prefetch/handoff removed. A future region transition
// belongs to authored stage content, not this former journey generator.
let driveFrame=0;
let startupPending=true;
const departurePreparation=new DeparturePreparation();
// After the road is ready, the playable coast launches without a second
// Play/Resume click. On portrait phones, begin as soon as landscape is ready.
let revealReadyWhenLoaded=playerUi&&!recovery;
let startupDiagnosticSampleAt=0;
let last=performance.now();
function loop(now:number){
  const fpsCallbackStart=driveFpsDiagnostics.enabled?performance.now():0;
  if(startupDiagnostics.enabled&&startupPending){
    startupDiagnostics.frame(now);
    if(now-startupDiagnosticSampleAt>=250){
      startupDiagnosticSampleAt=now;
      const snapshot=world.streamer?.startupDiagnosticState();
      if(snapshot)startupDiagnostics.sample(snapshot);
    }
  }
  if(streamStartRequested&&world.streamer){if(world.streamer.ready)start();else if(world.streamer.error){const status=document.getElementById('stream-status');if(status)status.textContent=`Scene preparation failed: ${world.streamer.error}`;streamStartRequested=false;}}
  if(!startupPending&&!replayPreparing&&!document.documentElement.dataset.loading)pad.poll(brickCompleted&&!standingsPanel.hidden?'result-menu':(mode==='playing'||mode==='countdown')&&!settingsOpen,!!sceneInspector);
  // A gamepad confirm can leave the stage from inside this frame.
  if(signal.aborted)return;
  const frameMs=now-last,dt=Math.min(frameMs/1000,.25);last=now;
  if(mode==='playing'&&!practice&&!arrival&&!settingsOpen&&!replayPreparing&&!brickCompleted)
   playStats.frame(now,state.distance-coastStart,inputMode,input.usingTilt);
  else playStats.pause();
  cameraOrbit.advance(pad.orbitAxis,dt,!startupPending&&!replayPreparing&&document.hasFocus()&&!document.hidden&&!settingsOpen&&!sceneInspector?.isOpen&&observed<0&&!inspectionView&&!bridgeInspection&&(mode==='ready'||mode==='countdown'||mode==='playing'));
  // Integrate elapsed time in bounded physics steps; slow rendering must not
  // turn a 65m/s drive into slow motion by discarding every frame above 50ms.
  if(mode==='playing'&&!settingsOpen&&!manual&&handsetResolution){
   const next=handsetResolution.sample(frameMs);
   if(next!==undefined)renderer.setPixelRatio(Math.min(devicePixelRatio,next));
  }
  const fpsPhysicsStart=driveFpsDiagnostics.enabled&&mode==='playing'?performance.now():0;
  if(fpsPhysicsStart)physicsTrafficMs=0;
  if(!manual)for(let remaining=dt;remaining>1e-8;){const tick=Math.min(remaining,1/120);if(advance(tick)===false)break;remaining-=tick;}
  if(fpsPhysicsStart){
   driveFpsDiagnostics.cpu('physics',performance.now()-fpsPhysicsStart-physicsTrafficMs);
   driveFpsDiagnostics.cpu('trafficUpdate',physicsTrafficMs);
  }
  // The opaque loading artwork already covers the canvas. Commit the near
  // chunks first; render the complete departure view before the warmup gate.
  if((startupPending||replayPreparing)&&document.documentElement.dataset.loading&&world.streamer&&!world.streamer.ready){
    world.streamer.update(state.distance);
    world.streamer.pump(8);
  }else{
    render(recoveryFramePending?0:dt);
  }
  if(mode==='playing'&&!manual&&now-lastCheckpointAt>5000){
   lastCheckpointAt=now;persistRace();
  }
  if(startupDiagnostics.enabled)startupDiagnostics.drivingFrame(now,mode==='playing',state.distance,renderer.info.render.calls);
  void world.streamer?.warmFarm(renderer,camera);
  const canLoadFarmProbes=coastUltraMode&&!(import.meta.env.DEV&&params.has('bakeFarmProbes'));
  if(canLoadFarmProbes&&!startupPending&&!replayPreparing&&state.distance>=farmProbePrefetchAt)void farmProbes.prepare(renderer,signal);
  // Finish the first loaded-neighbourhood shader pass behind loading artwork.
  // This is bounded CPU/driver preparation, not a claim of GPU completion or reboot-cold immunity.
  if((startupPending||replayPreparing)&&(!world.streamer||world.streamer.ready)&&departurePreparation.state==='idle'){
   world.streamer?.setDeparturePriority(false);
   startupDiagnostics.mark('departure-warmup-start');
   void departurePreparation.begin(async()=>{
    await world.streamer?.warmFarm(renderer,camera);
    if(signal.aborted)return;
    await renderer.compileAsync(world.scene,camera);
    if(signal.aborted)return;
    warmImpactSparks(renderer,world.scene,camera,impactSparks,trafficSparks);
    if(!signal.aborted&&canLoadFarmProbes&&state.distance>=farmProbeDepartureAt)await farmProbes.prepare(renderer,signal);
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
   }).then(()=>{startupDiagnostics.mark('departure-warmup-done',{warning:departurePreparation.warning});if(departurePreparation.warning)console.warn(departurePreparation.warning);});
  }
  if(replayPreparing&&world.streamer){
   const stream=world.streamer;
   if(stream.error){
    replayPreparing=false;fpsTestRequested=false;
    loadingFailed('重新出發的道路準備失敗，請重新載入再試一次。');
    sound.dispose();
    return;
   }else{
    const nearby=stream.nearby,visible=stream.stats.chunks;
    const completed=visible.filter(c=>nearby.includes(c.index))
     .reduce((total,c)=>total+Number(c.road==='ready')+Number(c.scenery==='ready'),0);
    const total=nearby.length*2;
    const warm=stream.startupDiagnosticState().farmWarm;
    const prepared=stream.ready&&departurePreparation.state==='ready';
    if(prepared){
     loadingProgress(100,'風景已準備好','道路、樹木與海岸已就緒，準備重新出發。');
     replayPreparing=false;
     loadingFinished();
     mode='ready';readyEnabled=true;ui();
     if(raceStartConfirmed)start();
    }else{
     const title=stream.ready?'正在預熱出發場景':'正在重新準備沿途風景';
     const detail=stream.ready?'風景已載入，正在完成場景預熱。':
      `起點道路與景物已完成 ${completed}／${total} 項，${developmentRace?'完成後自動出發':'完成後即可出發'}。`;
     loadingProgress(15+78*completed/Math.max(1,total),title,detail);
    }
   }
  }
  if(startupPending){
    const stream=world.streamer;
    if(stream?.error){
     if(startupDiagnostics.enabled)startupDiagnostics.sample(stream.startupDiagnosticState());
     revealReadyWhenLoaded=false;startupPending=false;
     loadingFailed('前方道路載入失敗，請檢查連線後重新載入。');
     sound.dispose();
     return;
    }
    else if((!stream||stream.ready)&&departurePreparation.state==='ready'&&!recoveryFramePending){if(startupDiagnostics.enabled&&stream)startupDiagnostics.sample(stream.startupDiagnosticState());loadingFinished();startupPending=false;}
    else if(stream){
      const {nearby,chunks}=stream.stats;
      const done=chunks.filter(c=>nearby.includes(c.index)).reduce((n,c)=>n+Number(c.road==='ready')+Number(c.scenery==='ready'),0),total=nearby.length*2;
      loadingProgress(82+16*done/Math.max(1,total),departurePreparation.state==='warming'?'正在預熱出發畫面':'正在準備出發路段',`道路與景物已完成 ${done}／${total} 項。準備好就能出發。`);
    }
  }
  // After preparation, ordinary races wait for throttle. Dev races may resume after rotation.
  // Rotation assistance and loading errors still take priority.
  if(developmentRace&&raceStartConfirmed&&mode==='ready'&&readyEnabled&&!startupPending&&!replayPreparing&&(!mobile()||landscapeReady()))start();
  if(revealReadyWhenLoaded&&!startupPending&&mode==='menu'&&!settingsOpen&&!brickCompleted){
   revealReadyWhenLoaded=false;mode='ready';readyEnabled=true;ui();
   if(developmentRace){raceStartConfirmed=true;start();}
  }
  sceneInspector?.refresh();
  updatePlayerUi();
  roadOverlay.hidden=(playerUi&&mode!=='playing')||!(streamHeld&&mode==='playing')&&!world.streamer?.error&&!contextLost;
  roadOverlay.textContent=playerUi?(contextLost?'畫面暫時中斷，正在恢復…':world.streamer?.error?'道路載入失敗，請重新載入。':'道路載入中…'):(contextLost?'Graphics interrupted — restoring…':world.streamer?.error?'Road loading failed. Reload to retry. '+world.streamer.error:'Preparing road…');
  recordStreamDiagnostics(now);

  // Local render diagnostics and photo metadata. The shell owns the HUD.
  perfFrames++;const span=now-perfSince;
  if(perfEnabled&&!perf.startupMs&&(!world.streamer||world.streamer.ready))perf.startupMs=performance.now();
  if(span>=1000){perf.fps=perfFrames*1000/span;
   if(perfEnabled){Object.assign(perf,{raycastMs:raycastTotal/perfFrames,renderMs:renderTotal/perfFrames,worldMs:worldTotal/perfFrames});
   const stream=world.streamer?.stats,chunks=stream?.chunks.filter(c=>stream.nearby.includes(c.index))??[];perfPanel!.textContent=`FPS ${perf.fps.toFixed(1)} · ready ${(perf.startupMs/1000).toFixed(2)}s
Near road/scenery ${chunks.map(c=>c.index+':'+(c.road==='ready'?'R':'-')+(c.scenery==='ready'?'S':'-')).join(' ')}
Draws ${renderer.info.render.calls} · ray ${perf.raycastMs.toFixed(1)}ms · render CPU ${perf.renderMs.toFixed(1)}ms`;}
   perfFrames=0;perfSince=now;raycastTotal=renderTotal=worldTotal=0;
  }
  const distanceLabel=Math.max(0,Math.round(race.rivals[observed]?.distance??state.distance)).toLocaleString('en-US')+' m';
  if($('drive-distance').textContent!==distanceLabel)$('drive-distance').textContent=distanceLabel;
  const hudText=`${Math.floor(elapsed/60)}:${String(Math.floor(elapsed%60)).padStart(2,'0')}`;
  if($('drive-hud').textContent!==hudText)$('drive-hud').textContent=hudText;

  if(!manual&&mode==='playing'&&!settingsOpen)speedAudit?.record({wall:now,simulated:elapsed,progress:state.distance,speed:state.speed,position:world.car.position.toArray(),camera:camera.position.toArray(),trackLength:world.length,heading:state.worldHeading,lateral:state.lateral,pace:effectivePace(state.speed,highSpeedPace)});
  else speedAudit?.reset();
  if(driveFpsDiagnostics.enabled){
   driveFpsDiagnostics.cpu('callback',performance.now()-fpsCallbackStart);
   driveFpsDiagnostics.frame(now,mode==='playing'&&!settingsOpen,state.distance,
    sceneDrawCalls,sceneTriangles,state.speed*3.6);
  }
  driveFrame=requestAnimationFrame(loop);
}
ui();resize();driveFrame=requestAnimationFrame(loop);
function surfaceError(){const ray=new THREE.Raycaster(world.car.position.clone().add(new THREE.Vector3(0,10,0)),new THREE.Vector3(0,-1,0));const road=world.scene.getObjectByName('driving-surface');const hit=road?ray.intersectObject(road)[0]:undefined;return hit?world.car.position.y-.04-hit.point.y:null;}
if(import.meta.env.PROD && 'serviceWorker' in navigator){
  const registerOffline=()=>{void navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline mode unavailable',error));};
  if(document.readyState==='complete')registerOffline();else addEventListener('load',registerOffline,{once:true,signal});
}

function feedbackAnchor():FeedbackAnchor{
 const controls=usedExternalControls?lastControls:input.snapshot();
 const rawSteer=usedExternalControls?(lastControls.rawSteer??lastControls.steer):input.steeringTarget;
 const sample=coastGameplayAt(state.distance),road=world.sample(state.distance);
 const grade=road.tangent.y/Math.hypot(road.tangent.x,road.tangent.z);
 return {
  id:trip.id,revision:trip.revision,seed:COAST_STAGE.manifest.seed,
  contentFingerprint:trip.contentFingerprint,generatorVersion:trip.generatorVersion,
  handlingVersion:'ALB2',stageCode:trip.stageCode,tripCode:trip.tripCode,
  l2InstanceId:sample.l2InstanceId,
  ...(sample.bufferRole?{bufferRole:sample.bufferRole}:{}),
  world:sample.world,
  profiles:structuredClone({placements:[],activePlacements:sample.activePlacements,worldPhases:coastFeedbackPhases()}),
  s:state.distance-COAST_STAGE.road.startDistance,trackDistance:state.distance,
  elapsedSeconds:elapsed,timestampMs:Date.now(),source:'drive',
  drive:{speedKmh:state.speed*3.6,steerRaw:rawSteer,steerApplied:state.appliedSteer,
   roadX:state.lateral,height:road.position.y,grade,halfWidth:world.halfAt(state.distance),
   laneCount:sample.lanes,offRoad:state.offRoad,gas:controls.gas,brake:controls.brake},
 };
}
l2UI=mountCoastReview({play:()=>{if(mobile()&&!immersive.isIPhone)void immersive.enter();if(mode==='menu'||brickCompleted)restart();else start();},replay:()=>{if(mobile()&&!immersive.isIPhone)void immersive.enter();requestRestart();},settings:()=>$('settings').click(),sound:()=>$('sound').click(),fullscreen:()=>$('fullscreen').click(),capture:feedbackAnchor,history,freeze:()=>{rememberRacePhase();mode='paused';input.clear();testControls=undefined;sound.pause();ui();},resume:start,onFeedback:data=>{telemetry?.mark('feedback',elapsed,state.distance-BRICK_START,data);if(brickCompleted&&telemetry){telemetry.save();showDriveReport();}}});
// Results own the public replay and return actions. Keep legacy lab controls internal.
if(playerUi)for(const id of ['l2-replay','l2-next']){
 const button=document.getElementById(id);
 if(button)button.hidden=true;
}
if(trip)tripPauseDock=new TripPauseDock($('app'),{
 tilt:input.tilt,
 startFpsTest:driveFpsDiagnostics.enabled?()=>{
  if(replayPreparing)return;
  fpsTestRequested=true;
  restart();
 }:undefined,
 practice:{route:'coast',current:()=>atDistance??coastStart,jump:(at,full)=>{
  if(replayPreparing)return;
  developmentRace=false;
  practice=segment=!full;
  atDistance=at;
  restartFromGrid();
 }},
 input:()=>inputMode,resume,restart:restartFromGrid,exitToMenu:returnToMainMenu,
 swap:$('swap') as HTMLInputElement,sound:()=>{$('sound').click();},
 music:{mix:sound.mix,level:stageMusicLevel,change:level=>{saveStageMusicLevel(level);sound.configureMusic(level);}},
 sfx:{level:stageSfxLevel,change:level=>{saveStageSfxLevel(level);sound.configureSfx(level);}},
},coastUltraMode&&coastGeometryShadows()&&params.get('fpsdiag')==='1'?{onChange:applyShadowTechnique}:undefined);
// A tab discarded during a phone call must reopen at the same place, paused.
// Never simulate the missing background time or resume the gas pedal.
if(recovery){
 try{
  if(!traffic||!recovery.traffic||recovery.player.distance<BRICK_START
   ||recovery.player.distance>=world.length-5
   ||Math.abs(recovery.elapsed-recovery.race.time)>.1
   ||Math.abs(recovery.traffic.time-recovery.race.time)>.1)
   throw Error('Incomplete race checkpoint or inconsistent simulation clocks');
  race.restore(recovery.race);Object.assign(coastDriver.motion,recovery.arcadeMotion??{});Object.assign(coastDriver.flowMotion,recovery.flowMotion??{});
  traffic.restore(recovery.traffic);
  if(recovery.cones)cones?.restore(recovery.cones);
  if(recovery.triangles)triangles?.restore(recovery.triangles);
  finishStats.restore(recovery.stats);
  state={...createState(),...recovery.player};
  updateCoastFootprint(state,world.halfAt(state.distance));
  elapsed=recovery.elapsed;gateClock=coastClock(state.distance,coastStart,elapsed,recovery.arcadeClock);splits.reset(state.distance,elapsed,recovery.splits);rivalPassCount=recovery.rivalPassCount;

  rivalOvertakes.reset(state.distance,race.rivals);
  rivalView.reset();rivalView.updateRanks(race.standings(state));
  countdown=0;mode='paused';pausedRacePhase='playing';raceStartConfirmed=true;settingsOpen=false;recoveryFramePending=true;nextRaceHud=0;
  input.clear();pad.neutralize();sound.pause();world.streamer?.update(state.distance);
  ui();resize();
 }catch(error){
  console.warn('Discarding invalid race checkpoint',error);
  forgetRace();resetRace();traffic?.reset(trafficSessionVariation);
  cones?.reset();triangles?.reset();finishStats.reset();
  state=createState();state.distance=BRICK_START;
  state.worldHeading=world.sample(state.distance).roadHeading;elapsed=0;
  mode='menu';pausedRacePhase=null;raceStartConfirmed=false;readyEnabled=false;revealReadyWhenLoaded=playerUi;ui();
 }
}
// Render a legible keycap on the action itself, following the last active input mode.
// Existing L2 shortcut text is replaced by the same badge rather than doubled.
for(const [id,key,pad] of [
 ['player-play','P','OPTIONS'],
 ['player-restart','R','✕'],
 ['player-options','C','✕'],['player-sound','M','✕'],
 ['l2-play','P','OPTIONS'],['l2-replay','R','✕'],
 ['l2-next','N','✕'],['l2-settings','C','✕'],
 ['l2-sound','M','✕'],['l2-fullscreen','F','SHARE'],
 ['l2-export','E','✕'],['close-settings','Esc','○'],
]){
 const node=document.getElementById(id);
 if(node){node.dataset.keyHint=key;node.dataset.padHint=pad;}
}
for(const vote of Array.from(document.querySelectorAll<HTMLButtonElement>('#l2-lab [data-l2-vote]'))){
 vote.dataset.keyHint=({KEEP:'K',REWORK:'W',REJECT:'X'} as Record<string,string>)[vote.dataset.l2Vote!]??'';
 vote.dataset.padHint='✕';
}
const labFullscreen=document.getElementById('l2-fullscreen');
if(labFullscreen){const hint=document.createElement('p');hint.id='l2-iphone-fullscreen-hint';hint.setAttribute('role','status');hint.textContent=$('iphone-fullscreen-hint').textContent;hint.hidden=true;labFullscreen.closest('.l2-actions')?.after(hint);}
refreshImmersiveUI();
if(world.streamer){const status=document.createElement('p');status.id='stream-status';status.setAttribute('role','status');document.getElementById('l2-play')!.after(status);}
const reportArea=document.createElement('section');reportArea.id='drive-report';reportArea.hidden=true;
if(stage){document.getElementById('l2-events')!.after(reportArea);const recent=document.createElement('button');recent.id='drive-recent';recent.textContent='Last drive report';recent.onclick=()=>{const saved=DriveTelemetry.recent(trip?'outrun-trip-drive-reports-v09':undefined)[0];if(saved)renderDriveReport(saved);};document.getElementById('l2-export')!.after(recent);}
if(import.meta.env.DEV){
 const row=document.createElement('p');row.id='photo-folder';row.hidden=true;const path=document.createElement('span'),open=document.createElement('button');open.textContent='Open Folder';open.hidden=true;row.append(path,open);document.getElementById('l2-export')!.after(row);
 const refreshFolder=async()=>{try{const response=await fetch('/__outrun_photo_info',{cache:'no-store'});if(!response.ok)return;const info=await response.json();if(!info.folder)return;path.textContent=`Screenshots on PC: ${info.folder} `;open.hidden=!info.openAllowed;row.hidden=false;}catch{row.hidden=true;}};
 open.onclick=async()=>{open.disabled=true;try{const response=await fetch('/__outrun_open_photos',{method:'POST'});if(!response.ok)throw Error();}catch{path.textContent+=' (Could not open folder.)';}finally{open.disabled=false;}};
 refreshPhotoFolder=()=>{void refreshFolder();};refreshPhotoFolder();
}
function renderDriveReport(report:ReturnType<DriveTelemetry['report']>){const m=report.metrics;reportArea.hidden=false;reportArea.replaceChildren();const heading=document.createElement('h3');heading.textContent='Drive summary · '+report.stageCode;const summary=document.createElement('p');const pct=(x:number,total:number)=>total?(100*x/total).toFixed(1):'0.0';summary.textContent=`${m.time.toFixed(1)} s · peak ${m.peakSpeed.toFixed(0)} km/h · gas ${pct(m.gasSeconds,m.time)}% · braking ${m.brakePresses} / ${m.brakeSeconds.toFixed(1)} s · off road ${m.offroadEpisodes} / ${m.offroadSeconds.toFixed(1)} s · high steer ${pct(m.highSteerSeconds,m.time)}%`;const thresholds=document.createElement('p');thresholds.textContent=m.thresholds.map(x=>`≥${x.speed}: ${pct(x.time,m.time)}% time, ${pct(x.distance,m.distance)}% distance`).join(' · ')+` · fast unbraked bends ${pct(m.fastUnbrakedBend,m.bendDistance)}%`;const detail=document.createElement('pre');detail.textContent=Object.entries(report.beats).map(([id,b])=>`${id}: avg ${b.averageSpeed.toFixed(0)}, min ${b.minSpeed.toFixed(0)}, max ${b.maxSpeed.toFixed(0)} km/h · curve avg ${b.curveAverageSpeed?.toFixed(0)??"—"} · brakes ${b.brakes} · offroad ${b.offroad.toFixed(1)}s`).join('\n');const button=document.createElement('button');button.textContent='Export Drive Report JSON';button.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`outrun-drive-${report.runId}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};reportArea.append(heading,summary,thresholds,button,detail);}
function showDriveReport(){if(telemetry)renderDriveReport(telemetry.report());}
$('free-export').onclick=()=>l2UI?.exportCurrent();$('free-export').hidden=!!brick;
if(!mobile())requestAnimationFrame(()=>!signal.aborted&&document.getElementById(playerUi?'player-play':'l2-play')?.focus());

if(import.meta.env.DEV){(window as any).__drive={
  ...(params.has('bakeFarmProbes')?{bakeFarmProbe:async(id:string)=>{
   const {bakeFarmProbe}=await import('./coast-farm-probe-bake');
   return bakeFarmProbe(renderer,world.scene,world.sample,id);
  }}:{}),
  heroinePose:(action:import('./heroine-performance').HeroineAction,time:number)=>{world.car.userData.motion.previewHeroine(action,time);render(0);},
  // Deterministic visual QA fixture; the ordinary race never calls this hook.
  heroineTarget:(side:'left'|'right',lead=1,speed=state.speed)=>{
    const r=race.rivals[0],sample=world.sample(state.distance+lead);
    world.car.updateWorldMatrix(true,false);
    const point=world.car.localToWorld(new THREE.Vector3(side==='left'?5:-5,0,lead));
    r.distance=state.distance+lead;r.lateral=point.sub(sample.position).dot(sample.right);
    r.speed=speed;r.finishTime=null;
    render(0);
    const target=sample.position.clone().addScaledVector(sample.right,r.lateral);target.y+=1;
    const screen=target.clone().project(camera);
    return {id:r.entry.id,side,lead,localX:world.car.worldToLocal(target).x,screen:[screen.x,screen.y]};
  },
  optionBHeadlights:(enabled:boolean)=>world.car.userData.brakeLights.setHeadlights?.(enabled),
  // Explicit QA lighting override, not a new stage/day-night gameplay mode.
  optionBReviewDaylight:(enabled:boolean)=>{
    if(world.car.userData.optionB?.state!=='ready')return;
    optionBDaylight=enabled;
    const sky=world.scene.getObjectByName('coast-dusk-sky');if(sky)sky.visible=!enabled;
    world.scene.traverse(o=>{if(o instanceof THREE.HemisphereLight||o instanceof THREE.DirectionalLight){
      if(!optionBReviewLights.has(o))optionBReviewLights.set(o,{color:o.color.clone(),intensity:o.intensity});
      const old=optionBReviewLights.get(o)!;
      o.color.copy(enabled?new THREE.Color('#f4f8ff'):old.color);o.intensity=enabled?(o instanceof THREE.HemisphereLight?2.2:old.intensity*1.25):old.intensity;
    }});
  },
  optionB:()=>world.car.userData.optionB??{state:'default'},
  cameraOrbit:()=>({angle:cameraOrbit.angle,eye:camera.position.toArray(),rotation:camera.quaternion.toArray()}),
  chaseFeel:()=>({motion:{...coastChaseFeel.motion},target:coastChaseFeel.target}),
  rivalEffects:()=>rivalView.inspectEffects(),
  rivalPassCount:()=>rivalPassCount,
  rivalTags:()=>rivalView.inspectTags(),
  race:()=>({time:race.time,countdown,observed,playerFinish:race.playerFinish,rank:race.rank(state.distance,race.playerFinish,'PLAYER',state),rivals:race.rivals.map(({entry,obstacles,gearbox,...r})=>({...r,id:entry.id}))}),
  journey:()=>({enabled:false,totalElapsed:elapsed}),
  r5Lesson:()=>({distance:state.distance,lesson:coastLessonAt(state.distance),chapter:coastScenicActAt(state.distance-coastStart),hero:coastHeroNear(state.distance),traffic:COAST_STAGE.onboarding.traffic}),
  bendGuides:()=>world.curveGuides?.inspect(),
  handling:()=>({variant:EASY_HANDLING_PROFILE,load:coastDriver.flowMotion.load,rotation:coastDriver.flowMotion.rotation,powerCut:coastDriver.flowMotion.powerCut,slideBlend:coastDriver.flowMotion.slideBlend}),
  arcadeCheckpoints:()=>({deadline:gateClock.deadline,outcome:gateClock.outcome,events:gateClock.events,arrival,previousTimes,duels:race.encounters,next:splits.next,history:splits.history.map(s=>({...s}))}),
  driveState:()=>({...state,elapsed,mode,trackLength:world.length}),
  streamFrame:()=>({elapsed,distance:state.distance,held:streamHeld,road:world.streamer?.roadReady(state.distance)??true,cameraRoad:world.streamer?.roadReady(Math.max(0,state.distance-40))??true,safe:world.streamer?.canDrive(state.distance,worldSpeed(state.speed))??true,contextLost}),
  centerRoad:()=>{const p=world.sample(state.distance),ray=new THREE.Raycaster(p.position.clone().add(new THREE.Vector3(0,10,0)),down,0,20);return world.streamer?.raycastContacts(ray,state.distance).some(h=>Math.abs(h.point.y-p.position.y)<.08)??true;},
  carView:(view:'front'|'side'|'cockpit'|'rear3q')=>{
    manual=true;inspectionView=view;render(1/60);
  },
  perf:()=>({...perf}),
  departurePreparation:()=>({state:departurePreparation.state,warning:departurePreparation.warning}),
  coastFarm:()=>world.streamer?.farmStats??[],
  authoredProps:()=>authoredStaticProps.map(item=>({...item})),
  macroInspect:()=>({beach2:beach2(),variant:beachMacro(),sunsetRoute:sunsetRoute(),sunSide:sunSide(),beachVista:beachVista(),beachFlow:beachFlow(),coastClose:coastClose(),beachPlan:beachPlan(),beachLife:beachLife(),samples:[5200,5500,5800,6000,6175,6570,7000].map(kentingPlaced).map(d=>({d,p:world.sample(d).position.toArray(),k:world.sample(d).curvature}))}),
  macroOverhead:(enabled:boolean)=>{macroOverhead=enabled;manual=true;render(1/60);},
  beachInspect:()=>({anchor:beachStudy.userData.anchor,activity:beachStudy.userData.shoreActivity,flights:coastalFlights?.inspect(),walk:beachStudy.userData.walk,beacon:beachStudy.userData.beacon,poses:beachStudy.userData.poses,swimmers:beachStudy.userData.waterActors}),
  coastBoats:()=>coastBoats?.inspect(elapsed)??[],
  workingHarbour:()=>workingHarbour?{...workingHarbour.inspect,visible:workingHarbour.root.visible}:null,
  coastBoatShadow:(enabled?:boolean)=>{if(enabled!==undefined&&ultraOcean){ultraOcean.boatShadow.enabled=enabled;render(0);}return ultraOcean?.boatShadow.stats;},
  coastWater:()=>({mode:ultraOcean?'ultra':coastUltraMode?'basic':'disabled',...ultraOcean?.stats}),
  coastNature:()=>{let batches=0,visible=0,instances=0,triangles=0;const materials=new Set(),textures=new Set();world.scene.traverse(o=>{if(!(o instanceof THREE.InstancedMesh)||!o.userData.nature)return;batches++;const m=o.material as THREE.MeshStandardMaterial;materials.add(m);if(m.map)textures.add(m.map);if(o.visible){visible++;instances+=o.count;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*o.count;}});return {batches,visible,instances,triangles,materials:materials.size,textures:textures.size};},
  tireEffects:()=>tireEffects.inspect(),
  railClearance:()=>{const p=world.sample(state.distance),v=new THREE.Vector3();let edge=-Infinity;world.car.updateMatrixWorld(true);world.car.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).sub(p.position);edge=Math.max(edge,v.dot(p.right));}});return CANYON_BEND.railOffset-CANYON_BEND.railHalfThickness-edge;},
  surfaceFeedback:()=>({road:coastSurfaceAt(state.distance,undefined,state.lateral),water:wheelContacts.map(c=>c.water),spray:farmSpray.inspect(),mirror:farmProbes.inspect(),sink:farmSuspension.heave,dust:dustEffects.inspect(),guard:guardrail.inspect(state.heading),sparks:impactSparks.inspect()}),
  boundaryClearance:()=>{const p=world.sample(state.distance),right=new THREE.Vector3(p.right.x,0,p.right.z),v=new THREE.Vector3();let lo=Infinity,hi=-Infinity;world.car.updateMatrixWorld(true);world.car.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).sub(p.position);const x=v.dot(right);lo=Math.min(lo,x);hi=Math.max(hi,x);}});const b=world.boundaries?.(state.distance);return {left:b?.left===undefined?null:lo-b.left,right:b?.right===undefined?null:b.right-hi};},
  bridgeAudit:()=>{const p=world.sample(state.distance),ray=new THREE.Raycaster(),targets=['terrain','road-detail','road-support','shoulder'].flatMap(n=>world.scene.getObjectByName(n)?.children??[]);world.scene.updateMatrixWorld(true);return [0,25,-25].map(x=>{const origin=p.position.clone().addScaledVector(p.right,x);origin.y-=x===0?2:-5;ray.set(origin,new THREE.Vector3(0,-1,0));return {x,origin:origin.toArray(),hits:ray.intersectObjects(targets,true).slice(0,3).map(h=>({kind:h.object.userData.roadKind,y:h.point.y}))};});},
  bridge:()=>world.bridge,bridgeView:(enabled:boolean)=>{bridgeInspection=enabled;render(1/60);},
  shoulders:()=>world.shoulders?.(state.distance),
  rocks:()=>({sections:world.rockSections,contact:rockContact.inspect()}),
  coastStones:()=>coastStoneContact.inspect(),
  breakdowns:()=>world.breakdowns,
  triangles:()=>triangles?.inspect(),
  cones:()=>cones?.inspect(),
  traffic:()=>traffic?.inspect(),
  trafficWorld:()=>traffic?.inspectWorld(),
  trafficClearance:()=>traffic?.clearance(state.distance,state.lateral,playerHalf.x,playerHalf.z,state.heading+trafficImpact.yaw+guardrail.yaw),
  trafficImpact:()=>({velocity:trafficImpact.velocity,slide:trafficImpact.slide,yaw:trafficImpact.yaw,roll:trafficImpact.roll,event:trafficImpact.event,sparks:trafficSparks.inspect()}),
  trafficSchedule:()=>trafficRecipe(((trip?.seed??1)^trafficSessionVariation)>>>0,world.length,COAST_STAGE.onboarding.traffic),
  trafficContacts:()=>traffic?.contactPoints().map(c=>{const ray=new THREE.Raycaster(new THREE.Vector3().fromArray(c.point).add(new THREE.Vector3(0,4,0)),down,0,8),hit=world.streamer?.raycastContacts(ray,c.distance)[0];return {...c,gap:hit?c.point[1]-hit.point.y:null};}),
  acts:()=>ACTS,
  streamFaults:(faults:{delayMs:number;fromIndex:number;fail:boolean})=>world.streamer?.debugFaults(faults),
  streamSafety:()=>({held:streamHeld,stalls:streamStalls,waitMs:streamWaitMs+(streamHeld?performance.now()-streamHoldSince:0),safe:!world.streamer||world.streamer.canDrive(state.distance,worldSpeed(state.speed)),contextLost}),
  streaming:()=>world.streamer?{ready:world.streamer.ready,error:world.streamer.error,...world.streamer.stats}:null,
  scenery:()=>({...world.scenery,weights:world.weightsAt(state.distance),render:structuredClone(renderer.info.render),memory:structuredClone(renderer.info.memory)}),
  wheels:()=>world.car.userData.motion.inspect(),wheelContacts:()=>wheelContacts,
  occupants:()=>world.car.userData.motion.occupants(),
  brakeLights:()=>brakeLights.inspect(),
  exhaust:()=>exhaustEffects.inspect(),
  challenges:()=>coastRuntime.course,
  supportAudit:()=>{const group=world.scene.getObjectByName('road-support')!,children=(world.streamer?group.children.flatMap(c=>c.children):group.children).filter((o):o is THREE.Mesh=>o instanceof THREE.Mesh).sort((a,b)=>(a.userData.chunkIndex??0)-(b.userData.chunkIndex??0));let maxSeam=0,nonFinite=0,maxTopError=0;for(let i=0;i<children.length;i++){const pos=children[i].geometry.getAttribute('position'),index=children[i].userData.chunkIndex??i,span=world.streamer?.chunkLength??1200,start=index*span,end=Math.min(world.length,start+span),n=pos.count/4-1;for(let row=0;row<=n;row++){const d=start+(end-start)*row/n,p=world.sample(d),width=world.halfAt(d);for(let side=0;side<2;side++){const expected=p.position.clone().addScaledVector(p.right,(side?1:-1)*(width+(world.shoulders?(side?world.shoulders(d).right:world.shoulders(d).left):6)));expected.y-=.1;maxTopError=Math.max(maxTopError,expected.distanceTo(new THREE.Vector3().fromBufferAttribute(pos,row*4+side*2)));}} for(let j=0;j<pos.count;j++)if(!Number.isFinite(pos.getX(j)+pos.getY(j)+pos.getZ(j)))nonFinite++;if(i&&(!world.streamer||index===children[i-1].userData.chunkIndex+1)){const prev=children[i-1].geometry.getAttribute('position');for(let j=0;j<4;j++){const a=new THREE.Vector3().fromBufferAttribute(prev,prev.count-4+j),b=new THREE.Vector3().fromBufferAttribute(pos,j);maxSeam=Math.max(maxSeam,a.distanceTo(b));}}}return{chunks:children.length,maxSeam,maxTopError,nonFinite};},
  roadChunks:()=>{const road=world.scene.getObjectByName('driving-surface')!;return {count:road.children.length,cullable:road.children.every(o=>o.frustumCulled)};},
  telemetry:()=>telemetry?.report(),
  brick:()=>brick??null,
  sceneFingerprint:()=>{const values:number[]=[];world.scene.getObjectByName('scenery')!.traverse(o=>{if(o instanceof THREE.InstancedMesh)values.push(...o.instanceMatrix.array);});for(const name of ['driving-surface','lane-markings']){const mesh=world.scene.getObjectByName(name)!;mesh.traverse(o=>{const geometry=(o as THREE.Mesh).geometry;if(geometry?.attributes.position)for(const n of geometry.attributes.position.array)values.push(n);});}let hash=2166136261;for(const n of values){hash^=Math.round(n*1000);hash=Math.imul(hash,16777619);}return {hash:hash>>>0,count:values.length};},
  steering:()=>({rawSteer:input.steeringTarget,effectiveSteer:input.effectiveSteer,appliedSteer:state.appliedSteer,requiredSteer:requiredSteering(world.sample(state.distance).curvature,state.speed),roadRelativeX:state.lateral,challenge:world.sample(state.distance).challenge}),
  lookahead:(seconds=2)=>{
    const p=world.sample(state.distance),travel=worldSpeed(state.speed),rows=[];
    for(let t=0;t<=seconds+.001;t+=.1){const q=world.sample(state.distance+travel*t),projected=q.position.clone().project(camera);rows.push({seconds:t,position:q.position.toArray(),screenX:projected.x,screenY:projected.y,headingChange:angleDifference(q.roadHeading-p.roadHeading)});}
    return {curvature:p.curvature,requiredSteer:requiredSteering(p.curvature,state.speed),renderedBodyYaw:state.heading,skidState:state.drifting,rows};
  },
  roadSight:(offsets:number[])=>{
    // Static sight preview for a moved connector, sampled only on request.
    // Traffic can further reduce visibility during the actual drive.
    const eye=camera.position;
    world.scene.updateMatrixWorld(true);
    const objects=world.scene.children.filter(o=>['driving-surface','terrain','shoulder','inland-ridge','distant-ridge'].includes(o.name));
    return offsets.filter(m=>Number.isFinite(m)&&m>0&&m<=300).map(m=>{
      const d=state.distance+m,point=world.sample(d).position.clone();
      point.y+=.6; // Centre of a low obstacle on the road.
      const delta=point.clone().sub(eye),range=delta.length();
      const ndc=point.clone().project(camera);
      const ray=new THREE.Raycaster(eye,delta.normalize(),.1,Math.max(.1,range-.1));
      const obstruction=ray.intersectObjects(objects,true).find(hit=>{
        for(let node:THREE.Object3D|null=hit.object;node;node=node.parent)if(!node.visible)return false;
        return true;
      });
      return {station:d,ahead:m,range,loaded:world.streamer?.roadReady(d)??true,
        inFrame:Math.abs(ndc.x)<=1&&Math.abs(ndc.y)<=1&&ndc.z>=-1&&ndc.z<=1,
        hitM:obstruction?.distance??null};
    });
  },
  sunSight:(azimuths:number[])=>{
    // Read-only DEV diagnostic against the actual loaded terrain/prop meshes.
    // Rendering remains the visual authority (alpha materials/clipping differ).
    world.scene.updateMatrixWorld(true);
    const objects=world.scene.children.filter(o=>o.name.startsWith('coast-mountains-')||['terrain','shoulder','distant-ridge','inland-ridge','inland-ledge','scenery','authored-static-props'].includes(o.name));
    const elevation=Math.asin(COAST_SUN.y),horizontal=Math.cos(elevation);
    return azimuths.map(degrees=>{const a=degrees*Math.PI/180,direction=new THREE.Vector3(Math.sin(a)*horizontal,COAST_SUN.y,Math.cos(a)*horizontal),ray=new THREE.Raycaster(camera.position,direction,0,12000);
      const hits=ray.intersectObjects(objects,true).filter(h=>{let o:THREE.Object3D|null=h.object;while(o){if(!o.visible)return false;o=o.parent;}return true;});
      return {degrees,eye:camera.position.toArray(),direction:direction.toArray(),hits:hits.slice(0,3).map(h=>({name:h.object.name,range:h.distance,point:h.point.toArray()}))};});
  },
  surfaceProbe:(distance:number,lateral=0)=>{
    world.scene.updateMatrixWorld(true);const p=world.sample(distance).position.addScaledVector(world.sample(distance).right,lateral);
    const ray=new THREE.Raycaster(p.clone().add(new THREE.Vector3(0,200,0)),new THREE.Vector3(0,-1,0));
    const hits=ray.intersectObjects(world.scene.children.filter(o=>['driving-surface','terrain','shoulder','distant-ridge','inland-ridge','inland-ledge'].includes(o.name)),true);
    return {distance,lateral,expected:p.y,hits:hits.slice(0,5).map(h=>({name:h.object.name,y:h.point.y,error:h.point.y-p.y}))};
  },
  paintProbe:(distance:number,lateral:number)=>{world.scene.updateMatrixWorld(true);const p=world.sample(distance).position.addScaledVector(world.sample(distance).right,lateral);const ray=new THREE.Raycaster(p.clone().add(new THREE.Vector3(0,200,0)),new THREE.Vector3(0,-1,0));return ray.intersectObject(world.scene.getObjectByName('lane-markings')!).map(h=>h.point.y-p.y);},
  visibility:()=>{world.scene.updateMatrixWorld(true);const objects=world.scene.children.filter(o=>['driving-surface','terrain','shoulder','distant-ridge','scenery'].includes(o.name));let visible=0;for(let d=10;d<=500;d+=10){const p=world.sample(state.distance+d).position.add(new THREE.Vector3(0,.15,0)),delta=p.clone().sub(camera.position),range=delta.length(),screen=p.clone().project(camera);const ray=new THREE.Raycaster(camera.position,delta.normalize(),0,range-1);if(Math.abs(screen.x)>1||Math.abs(screen.y)>1||ray.intersectObjects(objects,true).length)break;visible=d;}return visible;},
  sceneryProbe:(distance:number,lateral=0)=>{world.scene.updateMatrixWorld(true);const p=world.sample(distance).position.addScaledVector(world.sample(distance).right,lateral);const ray=new THREE.Raycaster(p.clone().add(new THREE.Vector3(0,250,0)),new THREE.Vector3(0,-1,0));return ray.intersectObject(world.scene.getObjectByName('scenery')!,true).filter(h=>h.point.y>=p.y-.05).map(h=>({y:h.point.y,name:h.object.name}));},
  audit:()=>structuredClone(speedAudit!.rows),
  controls:(value?:InputState)=>{testControls=value;},
  hardDetents:(enabled:boolean)=>{hardDetents=enabled;},
  framing:()=>{
    world.car.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const points:THREE.Vector3[]=[];
    world.car.traverse(object=>{const mesh=object as THREE.Mesh;if(!mesh.isMesh||(mesh.material as THREE.Material).transparent)return;const a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++)points.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).project(camera));});
    const xs=points.map(p=>(p.x+1)/2),ys=points.map(p=>(1-p.y)/2);
    return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys),width:Math.max(...xs)-Math.min(...xs)};
  },
  snapshot:()=>({...state,bankDegrees:(-Math.atan(world.sample(state.distance).right.y)*180/Math.PI)||0,roadHalfWidth:world.halfAt(state.distance),laneCount:COAST_STAGE.road.lanes,highSpeedPace,effectivePace:effectivePace(state.speed,highSpeedPace),travelSpeed:worldSpeed(state.speed),mode,elapsed,frames,inputs:input.snapshot(),audio:sound.inspect(),trackLength:world.length,position:world.car.position.toArray(),swapped,surfaceError:surfaceError(),camera:{...arcadeChase(state.speed,state.lateral,state.velocityHeading,state.slipAngle,phoneChase),horizontalFov:2*THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect)),fov:camera.fov,position:camera.position.toArray(),direction:camera.getWorldDirection(new THREE.Vector3()).toArray(),scenicEnabled:false,scenicWeight},immersive:immersive.snapshot(),rightScreenDelta:world.car.position.clone().add(world.sample(state.distance).right).project(camera).x-world.car.position.clone().project(camera).x}),
  manual:(value:boolean)=>{manual=value;},
  advance:(seconds:number,override?:InputState,draw=true)=>{for(let i=0;i<Math.ceil(seconds*120);i++){advance(1/120,override);render(1/120,false);}render(1/120,draw);},
  reset:(initial:{distance?:number;speed?:number;lateral?:number;heading?:number})=>{
    inspectionView=undefined;macroOverhead=false;sound.pause();sound.resetPassBy();traffic?.reset();cones?.reset();triangles?.reset();tireEffects.clear();dustEffects.clear();impactSparks.clear();trafficSparks.clear();trafficImpact.reset();guardrail.reset();nextCoastRailSpark=0;rockContact.reset();coastStoneContact.reset();history.clear();usedExternalControls=false;lastControls={gas:false,brake:false,steer:0};brakeLights.reset();exhaustEffects.reset();pendingExhaustRpm=0;world.car.userData.motion.reset();
    speedAudit?.reset();
    resetRace(initial.distance??coastStart);recordEligible=false;countdown=0;raceStartConfirmed=true;pausedRacePhase=null;state={...createState(),...initial};advancePowertrain(state,state.speed,false,0);state.velocityHeading=state.heading;state.worldHeading=world.sample(state.distance).roadHeading+state.heading;updateCoastFootprint(state,world.halfAt(state.distance));brickCompleted=false;elapsed=0;mode='playing';testControls=undefined;
    // A seek starts the encounter for this stretch without crediting an overtake.
    rivalOvertakes.reset(state.distance,race.rivals);rivalPassCount=0;
    input.clear();ui();render(1/60);
  },
  recentHistory:()=>history.snapshot(),
  sample:(d:number)=>{const p=world.sample(d);return {bankDegrees:(-Math.atan(p.right.y)*180/Math.PI)||0,halfWidth:world.halfAt(d),lanes:COAST_STAGE.road.lanes,grade:p.tangent.y/Math.hypot(p.tangent.x,p.tangent.z),position:p.position.toArray(),curvature:p.curvature,roadHeading:p.roadHeading,tangent:p.tangent.toArray(),challenge:p.challenge};}
};}
// Retired challenge / pace / velocity / stage URL overlays.
/* Opt-in QA Scene Inspector: exact route/biome sites, not a second world generator. */
if(params.has('at')&&trip){
 const stops:InspectorStop[]=[];
 for(const section of trip.scenerySections??[]){
  stops.push({id:section.id,kind:'scenery-section',
   label:SECTION_LABELS[section.kind]+' · '+Math.round(section.start)+'–'+Math.round(section.end)+'m',
   distance:Math.max(350,section.start-120),landmarkDistance:section.start,scenerySection:section});
 }
 const landmarks=trip.scenicLandmarks??planJourneyLandmarks(world.length,d=>world.weightsAt(d),world.bridge);
 for(const site of landmarks){
  const name=site.kind==='clock'?'鐘塔街區':site.kind==='lighthouse'?'海岸燈塔':'右側巨型砂岩拱門';
  // The route may crest or turn sharply. Choose an actual chase-camera view
  // for each giant arch rather than blindly stopping a fixed distance away.
  const inspectionDistance=site.kind==='canyon-arch'?
   canyonArchInspectionDistance(world.sample,site.distance):Math.max(350,site.distance-140);
  stops.push({id:`${site.kind}-${site.distance}`,kind:site.kind,label:`${name} · ${site.distance}m`,
   distance:inspectionDistance,landmarkDistance:site.distance,companions:site.companions});
 }
 if(world.junction){
  const j=world.junction;
  stops.push({id:'junction-entry',kind:'junction',label:'右側匯入道路 · 4→5 車道',distance:Math.max(350,j.entry.start-220),landmarkDistance:j.entry.start});
  stops.push({id:'junction-exit',kind:'junction',label:'右側出口分岔 · 5→4 車道',distance:Math.max(350,j.exit.start-220),landmarkDistance:j.exit.start});
 }
 if(world.bridge){
  const b=world.bridge;
  for(const [name,d] of [['橋頭',b.start-180],['橋尾',b.end-160],['橋後 300m',b.end+300],['橋後 750m',b.end+750]] as [string,number][])
   stops.push({id:`bridge-${name}`,kind:'bridge',label:name,distance:Math.min(world.length-30,Math.max(350,d))});
 }
 for(const vehicle of world.breakdowns){
  stops.push({id:`broken-${vehicle.id}`,kind:'breakdown',label:`故障車 · ${Math.round(vehicle.distance)}m`,
   distance:Math.max(350,vehicle.distance-120)});
 }
 const pauseForQa=()=>{
  rememberRacePhase();mode='paused';settingsOpen=false;tripPauseDock?.collapse();l2UI?.setReviewExpanded(false);input.clear();pad.neutralize();sound.pause();ui();
 };
 const jumpForQa=(distance:number)=>{
  pauseForQa();
  inspectionView=undefined;macroOverhead=false;bridgeInspection=false;streamStartRequested=false;
  sound.resetPassBy();traffic?.reset();cones?.reset();triangles?.reset();tireEffects.clear();dustEffects.clear();
  impactSparks.clear();trafficSparks.clear();trafficImpact.reset();guardrail.reset();nextCoastRailSpark=0;rockContact.reset();coastStoneContact.reset();
  history.clear();brakeLights.reset();exhaustEffects.reset();pendingExhaustRpm=0;world.car.userData.motion.reset();
  state={...createState(),distance,speed:0,lateral:0};
  state.worldHeading=world.sample(distance).roadHeading;state.velocityHeading=state.worldHeading;
  advancePowertrain(state,0,false,0);updateCoastFootprint(state,world.halfAt(distance));
  resetRace(distance);recordEligible=false;elapsed=0;brickCompleted=false;testControls=undefined;manual=false;
  world.streamer?.update(distance);ui();
 };
 const auditClock=(stop:InspectorStop)=>{
  const target=world.sample(stop.landmarkDistance??stop.distance).position;
  let faces=0,companions=0;
  world.scene.getObjectByName('scenery')?.traverse(object=>{
   if(!(object instanceof THREE.InstancedMesh))return;
   const color=(object.material as THREE.MeshStandardMaterial).color?.getHexString();
   if(color!=='eee6ce'&&color!==CLOCK_COMPANION_COLOR.slice(1))return;
   const matrices=object.instanceMatrix.array;
   for(let i=0;i<object.count;i++){
    const start=i*16,dx=matrices[start+12]-target.x,dz=matrices[start+14]-target.z;
    if(dx*dx+dz*dz>160*160)continue;
    if(color==='eee6ce')faces++;else companions++;
   }
  });
  return {faces,companions,expected:stop.companions??CLOCK_DISTRICT_COMPANIONS};
 };
 sceneInspector=new SceneInspector($('app'),stops,world.length,{
  pause:pauseForQa,jump:jumpForQa,
  current:()=>state.distance,
  roadExists:actorRoadReady,
  ready:()=>!world.streamer||world.streamer.ready,
  clockAudit:auditClock,
  view:view=>{inspectionView=view==='side'?'side':undefined;bridgeInspection=false;},
  drive:()=>{state.speed=170/3.6;advancePowertrain(state,state.speed,false,0);manual=false;raceStartConfirmed=true;start();},
 },trip.seed);
 $('qa-tools').prepend(sceneInspector.toggle);
 // Shareable QA coordinates, including when a particular building is missed.
 // The initial position came from ?at. Do not auto-open a QA overlay.
 
}
}
