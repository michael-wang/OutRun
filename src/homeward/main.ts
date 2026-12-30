import * as T from 'three';
import {createArcadePlayerCar} from '../car';
import {preparePlayerCarPresentation,badge} from './d12/entry.js';
import {rainfront as liveSky} from './day';
import {mountRacePhoto} from '../race-photo';
import {BUILD_COMMIT,GAME_VERSION} from '../build-info';
const heroSession=new AbortController();window.addEventListener('pagehide',e=>{if(!e.persisted)heroSession.abort()});
import {InputController} from '../input';
import {freezeControls} from '../arcade/race-phase';
import {playStats} from '../play-stats';
import {GamepadInput} from '../gamepad';
import {mountSpeedHud} from '../arcade/speed-hud';
import {awardMandarin,selectTouring,touring} from '../touring';
import {bindShell,display,progress,ready,touringEntry,initialStation,trial} from './boot';
import {exitAction} from '../arcade/exit-confirm';
import {mountCheckpointHud} from '../arcade/checkpoint-hud';
import {homewardSound} from './sound';
import {prepareMotor} from './motor';
import {resumeStageAudio} from '../stage-audio';
import {prepareTireRoll} from '../arcade/prepare-tire-roll';
import {advanceHomeward,homewardRace,overtakeSeconds,raceStep} from './race';
import '../arcade/driver-dial.css';
import '../arcade/race-ready.css';
import {mountThrottleStart} from '../arcade/race-ready';
import '../arcade/checkpoint-hud.css';
import '../arcade/race-hud-actions.css';
import '../stage-segment-hud.css';
import '../touch-pedals.css';
import '../driving-control-ink.css';
import {levelChaseCamera} from '../arcade/tilt-camera';
import {mountDrivingViews} from '../arcade/driving-views';
import {arcadeChase,followArcadeFov,poseArcadeChase} from '../arcade/chase-rig';
import {contactAt} from './shoulder';
import {shoulderFX} from './shoulder-fx';
import {setup} from './shoulder-settings';
import {roadStance} from './stance';
import {tireWake} from './tire-wake';
import {brakeSkid} from '../arcade/motion';
import {TireEffects,driftTrailIntensity} from '../tire-effects';
import {bendGuides} from '../arcade/bend-guides';
import {ArcadeChaseFeel} from '../arcade/chase-feel';
import {HomewardOrbit} from './orbit';
import {readSight,compareSight,mountSight} from './sight-trial';
import {trafficSight} from './traffic-sight';
import {mountPauseMenu} from './pause-menu';
import {homewardMusic} from './music';
import {RIDER_YELL_SECONDS} from '../arcade/bicycle-impact-voice';
import {flocks} from './flocks';
import {camphorWake} from './camphor-wake';
import {arcadeGates} from './checkpoints';
import {headlamps} from './headlamps';
import {shower} from './shower';
import {afterglow} from './afterglow';
import {environment} from './environment';
import {loadAtlas,loadWorldData,world} from './world';
import {point,road,sample,finish,sections,turns} from './route';
import {ImpactSparks} from '../impact-sparks';
import {newDrive,tick,type Impact} from './drive';
import {lanes,dirt,guideOffset} from './network';
import {celebration,finaleDuration} from './celebration';
import {actors} from './traffic';
import {HomewardPursuit} from './rival';
import {pursuitView} from './rival-view';

const el=(id:string)=>document.getElementById(id)!;
const menu=el('menu'),summary=el('summary'),pick=el('startAt') as HTMLSelectElement;
function time(n:number){
 const cs=Math.round(n*100);
 return Math.floor(cs/6000)+':'+(cs%6000/100).toFixed(2).padStart(5,'0');
}
const km=(n:number)=>(n/1000).toFixed(2);
function impactLabel({kind,face,glance}:Impact){
 if(face==='rear')return '追撞';
 if(face==='behind')return '遭追撞';
 if(face==='side')return glance>.63?'擦車':'側撞';
 const surface=kind==='concrete'?'水泥墩':kind==='rail'?'護欄':'路緣';
 return (glance>.63?'擦過':'撞上')+surface;
}
const bootError=(e:unknown)=>{summary.textContent='載入失敗　'+String(e);console.error(e)};
// A compiled program doesn't upload the geometry of a hidden LOD. Three
// updates the shared vertex buffers before testing material visibility.
// Use the grid's one real render, without drawing or moving any actor.
function primeVehicleBuffers(scene:T.Scene,models:(T.Object3D|undefined)[],draw:()=>void){
 const hidden=new T.MeshBasicMaterial({visible:false}),group=new T.Group();
 const seen=new Set<T.BufferGeometry>();
 for(const model of models)model?.traverse(node=>{
  if(!(node instanceof T.Mesh)||seen.has(node.geometry))return;
  seen.add(node.geometry);
  const mesh=new T.Mesh(node.geometry,hidden);
  mesh.frustumCulled=false;group.add(mesh);
 });
 scene.add(group);
 try{draw()}finally{group.removeFromParent();hidden.dispose()}
}
export async function main(){
 try{await enterSession();}
 catch(error){
  // The host keeps a failed iframe around until retry.
  heroSession.abort();
  throw error;
 }
}
async function enterSession(){
 selectTouring(trial?.touring??touringEntry);
 const branch=trial?.branch;
 await progress(14,'正在準備海灣與光線');
 document.documentElement.dataset.buildCommit=BUILD_COMMIT??'';
 document.documentElement.dataset.gameVersion=GAME_VERSION;
 const compact=matchMedia('(pointer: coarse)').matches;
 const sight=readSight(compact);
 const gridFov=()=>arcadeChase(0,0,0,0,sight.camera).fov;
 // A failed download leaves its frame mounted for the retry screen. Don't
 // reserve a WebGL context until these prerequisites are available.
 await progress(23,'正在讀取路線與天空');
 const [look,atlas]=await Promise.all([afterglow(heroSession.signal),loadAtlas(heroSession.signal)]);
 const data=await loadWorldData(atlas,look.journey,heroSession.signal);
 if(heroSession.signal.aborted)return;
 trial?.prepare?.(data);
 const renderer=new T.WebGLRenderer({canvas:el('drive'),antialias:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(gridFov(),1,.12,10500);
 const sparks=new ImpactSparks(scene,true,true);
 const sparkOrigin=new T.Vector3(),sparkRight=new T.Vector3(),sparkAlong=new T.Vector3();
 let nextScrape=0;
 function scatter(side:number,strength:number,face?:Impact['face'],scrape=false){
  const {s,m,elapsed}=drive;
  if(m.speed<3)return;
  const at=s+(face==='rear'?1.96:face==='behind'?-1.96:.35);
  const street=trial?.bus&&branch?.streetCar;
  const h=street?sample(s).h+m.heading+m.rotation:sample(at).h;
  sparkRight.set(Math.cos(h),0,Math.sin(h));sparkAlong.set(Math.sin(h),0,-Math.cos(h));
  const offset=face==='rear'||face==='behind'?side*.88:Math.sign(side)*.97;
  if(street){
   sparkOrigin.copy(car.position).addScaledVector(sparkRight,offset).addScaledVector(sparkAlong,at-s);
   sparkOrigin.y+=.5;
  }else point(at,m.lateral+offset,.5,sparkOrigin);
  sparks.burst(elapsed,sparkOrigin,sparkRight,sparkAlong,strength,'metal',m.speed,side*.45,scrape);
  nextScrape=elapsed+.065;
 }
 const aim=new T.Vector3(),chase=new ArcadeChaseFeel(),orbit=new HomewardOrbit();
 function fit(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,(compact?1280:1920)/innerWidth));
  renderer.setSize(innerWidth,innerHeight,false);
 }
 let phase:'ready'|'playing'|'paused'|'finished'|'celebrating'|'loading'='ready';
 fit();window.addEventListener('resize',()=>{fit();if(phase==='finished'||phase==='paused')renderer.render(scene,camera)});
 const car=trial?.bus?.coach??createArcadePlayerCar();
 const atTeamStop=()=>branch?.trip?.filming??false;
 const views=mountDrivingViews(camera,car,orbit,()=>!atTeamStop()&&(phase==='ready'||phase==='playing'),heroSession.signal);
 document.title=trial?.bus?'回帆線 ｜ 少棒接送':'回帆線 ｜ 朝潮・暮燈';
 el('hud').classList.add('sunset');
 const ocean=environment(scene,renderer,look),celebrate=celebration(scene,true);
 let audio:AudioContext|undefined,finale=-1;
 let sound:ReturnType<typeof homewardSound>|undefined;
 let motor:ReturnType<typeof prepareMotor>|undefined=prepareMotor(touring);
 heroSession.signal.addEventListener('abort',()=>{
  sound?.dispose();
  void audio?.close().catch(()=>{});
  renderer.dispose();renderer.forceContextLoss();
 },{once:true});
 const weather=shower(scene,renderer,look),rain=true;
 const lamps=headlamps();
 const skyLife=flocks(scene);
 const flags=arcadeGates(scene);
 lamps.receive(weather.mat,'pavement');
 await progress(36,'正在載入地形與車輛');
 // Weighted preparation milestones, independent of which concurrent task finishes first.
 let loaded=36;
 function advance(weight:number,title:string){
  loaded+=weight;
  return progress(loaded,title);
 }
 const map=world(scene,weather.mat,lamps,data,look,trial?.opening);
 const passengers=trial?.install?.(scene,weather.mat,map.farmModel);
 await Promise.all([advance(24,'正在準備沿途風景'),
  (trial?.bus?trial.bus.prepareDriver(heroSession.signal):preparePlayerCarPresentation(car,heroSession.signal,weather.mat,look)).then(()=>advance(12,'正在準備海岸公路'))]);
 look.enamel(car);map.shadeCar(car);weather.attachCar(car);
 const leaves=camphorWake(scene,map.shadeFoliage,heroSession.signal);
 const traffic=actors(scene,look,branch?.contact),tires=tireWake(scene),dust=new TireEffects(scene,'dust');
 const localVehicles=trial?.vehicles(traffic);
 const episode=trial?.episode(scene,heroSession.signal,trialAudio);
 const pursuit=new HomewardPursuit(traffic.pool,touring||trial?'off':'auto');
 pursuit.reset(initialStation);
 const rival=touring||trial?undefined:pursuitView(scene);
 if(rival)map.shadeCar(rival.body);
 const panels=bendGuides(scene,turns.filter(([,l,d])=>Math.abs(d)/l>.14).map(([s,l,d])=>({entry:s-l/2,right:d>0,length:l})),(s,side)=>point(s,guideOffset(s,side)));
 for(const panel of scene.getObjectByName('approach-bend-guides')!.children)lamps.receive((panel as T.Mesh).material as T.Material,'panel');
 const shadow=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshBasicMaterial({color:0x1a1821,transparent:true,opacity:.52,depthWrite:false}));
 shadow.scale.set(touring?1.03:1.25,touring?2.14:2.63,1);scene.add(shadow);
 if(trial?.bus)shadow.scale.set(1.08,2.79,1);
 const stance=roadStance(car,shadow,branch?.ground);
 const debris=shoulderFX(scene,compact,heroSession.signal);
 let wasLegacy=false;
 const axles=stance.wheels.map(({rest})=>({x:-rest.x,z:rest.z}));
 const hud=mountSpeedHud({speed:el('speed'),gear:el('gear'),canvas:document.querySelector<HTMLCanvasElement>('#dial canvas')!});
 const places=[...sections].reverse();
 const hudRoot=el('hud'),place=el('place'),watch=el('watch'),notice=el('notice');
 const timerRoot=el('homeward-timer'),timer=mountCheckpointHud(timerRoot);
 let clock=homewardRace(initialStation);
 let drive=newDrive(initialStation),lastFrame=performance.now(),selectedStart=initialStation;
 branch?.reset(drive);
 drive.verge.axles=axles;
 const playing=()=>phase==='playing';
 const input=new InputController(document.body,playing,heroSession.signal,true);
 let pausedAtGrid=false;
 const music=episode?.music??homewardMusic(touring,heroSession.signal,trialAudio);
 const harbor='prepareFinish' in music?music:undefined;
 const pauseMenu=mountPauseMenu(pick,resume,restart,s=>start(s,true),()=>drive.checkpoint===drive.start?null:drive.checkpoint,input.tilt,()=>drive.s,music.setting);
 const paintTraffic=compact?trafficSight(traffic.pool,rival?.body,sight):undefined;
 if(paintTraffic)scene.add(paintTraffic.lamps);
 if(paintTraffic&&compareSight)mountSight(el('trip-pause-dock'),sight);
 let phoneChase=sight.camera;
 const photograph=mountRacePhoto({stage:'回帆線',signal:heroSession.signal,distance:()=>drive.s,
  render:()=>{renderer.render(scene,camera);return renderer.domElement;}});
 const pad=new GamepadInput(input,a=>{
  if(a==='photo'){void photograph();return;}
  if(exitAction(a))return;
  if(a==='fullscreen'){void fullscreen();return}
  if(a==='pause'){pause();return}
  if(phase==='paused'){pauseMenu.handle(a);return;}
  if(phase!=='ready'&&phase!=='finished')return;
  if(a==='back'){
   if(phase==='ready'&&grid.hidden&&!menu.hidden)showGrid(true);
   else el('home-return').click();
   return;
  }
  if(menu.hidden)return;
  if(!grid.hidden){
   if(a==='down'||a==='up'||a==='right'||a==='left')openSettings();
   return;
  }
  const items=Array.from(menu.querySelectorAll<HTMLElement>('select:enabled,input:enabled,button:enabled'))
   .filter(item=>item.getClientRects().length>0);
  const current=items.find(item=>item===document.activeElement)??go;
  if(a==='confirm'){
   if(current instanceof HTMLSelectElement)go.click();
   else current.click();
  }else if(a==='down'||a==='up'||a==='right'||a==='left'){
   const delta=a==='down'||a==='right'?1:-1;
   if(current instanceof HTMLSelectElement&&(a==='left'||a==='right')){
    current.selectedIndex=T.MathUtils.clamp(current.selectedIndex+delta,0,current.length-1);
   }else items[(items.indexOf(current)+delta+items.length)%items.length]?.focus();
  }
 },pauseMenu.pad,()=>{orbit.reset();pauseMenu.disconnect();});
 pad.analogDrive=true;
 if(pauseMenu.volume()||music.setting.level){
  try{audio??=new AudioContext();}catch{/* Retry on a user gesture. */}
 }
 const tiresReady=prepareTireRoll(audio,heroSession.signal);
 const grid=el('home-grid'),go=el('go'),touch=el('touch');
 pick.hidden=pick.disabled=false;
 document.querySelector<HTMLElement>('label[for=startAt]')!.hidden=pick.hidden;
 if(trial)trial.mount(pick);
 else{
  pick.add(new Option('全程　潮汐街口　0.00 km','0'));
  const {homewardPoints}=await import('./practice-points');
  for(const {at,name} of homewardPoints.slice(1))pick.add(new Option(name+'　'+km(Math.round(at/10)*10)+' km',String(at)));
 }
 function openSettings(){
  if(trial)sheet(trial.title,'回帆線　／　'+trial.carName);
  else sheet('回帆線',touring?'小橘觀光　·　不限時間':'過檢查點最多保留 6 秒\n乾淨超越 RIVAL 加 '+overtakeSeconds+' 秒');
  (pick.getClientRects().length?pick:go).focus();
 }
 function trialAudio(activated?:boolean){
  try{
   audio??=new AudioContext();
   if(audio.state!=='running')void resumeStageAudio(audio,activated).catch(()=>{});
   sound??=homewardSound(audio,pauseMenu.volume(),touring,motor,music.mix.attach(audio,audio.destination).drive);
   episode?.attach(audio,sound.bus);
   motor=undefined;
   return audio;
  }catch(error){console.warn('Homeward audio unavailable',error);return undefined;}
 }
 const showLaunch=mountThrottleStart(touch.querySelector<HTMLElement>('[data-control=gas]')!,{tilt:input.tilt,launch:run,audio:()=>trialAudio(false),volume:pauseMenu.volume,signal:heroSession.signal});
 function showGrid(visible:boolean){
  grid.hidden=!visible;
  el('sheet').hidden=visible;hudRoot.hidden=!visible;
  if(visible&&trial&&document.activeElement instanceof HTMLElement)document.activeElement.blur();
  if(visible&&(pauseMenu.volume()||music.setting.level))trialAudio(false);
  showLaunch(visible);
  if(visible){
   pick.value=String(selectedStart);
   // A restart can expose the grid before the next animation frame.
   // Update the stop cue and flag with the new trip before accepting gas.
   if(trial?.bus)trial.hud(drive,'','',camera);
  }
  const fallback=document.getElementById('hero-fallback');
  if(fallback)el(visible?'grid-start':'content').append(fallback);
 }
 el('trial-toggle').onclick=openSettings;
 function sheet(title:string,info:string){
  showGrid(false);
  el('sheet').classList.toggle('result',phase==='finished');
  input.clear();pad.neutralize();
  el('title').textContent=title;summary.textContent=info;
  go.textContent=phase==='finished'?'再跑一次':'確認起點';
  pauseMenu.show(false);
 }
 function run(){
  showLaunch(false);grid.hidden=true;
  const level=pauseMenu.volume();
  if(level||music.setting.level)trialAudio();
  sound?.start(level);
  music.start(audio);
  timerRoot.removeAttribute('data-frozen');
  pauseMenu.show(false);phase='playing';input.clear();pad.neutralize();lastFrame=performance.now();
  el('sheet').hidden=true;el('hud').hidden=false;(document.activeElement as HTMLElement)?.blur();
 }
 function resume(){
  timerRoot.removeAttribute('data-frozen');
  if(!pausedAtGrid){run();return;}
  music.mix.reset();
  // Release menu focus before the grid can receive the first throttle key.
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  phase='ready';pauseMenu.show(false);showGrid(true);pad.neutralize();
 }
 function pause(){
  if(phase==='finished'){restart();return}
  if(phase==='paused'){resume();return}
  pausedAtGrid=phase==='ready'&&!grid.hidden;
  if(!playing()&&!pausedAtGrid)return;
  if(pausedAtGrid){grid.hidden=true;showLaunch(false);}
  orbit.suspend();
  episode?.pause();
  music.mix.menu(()=>sound?.pause());
  timerRoot.setAttribute('data-frozen','');
  phase='paused';pauseMenu.show(true);input.clear();pad.neutralize();
  playStats.pause();
 }
 let rewardMessage='';
 function result(){
  phase='finished';
  episode?.cut();
  sound?.pause();
  if(trial){
   music.stop();
   const [title,summary]=trial.result(drive);
   sheet(title,summary);
   go.focus();return;
  }
  const duels='乾淨超車 '+clock.won.size+' 次　+'+clock.awards+' 秒';
  if(clock.outcome==='timeout'){
   music.stop();
   const target=clock.next===clock.gates.length-1?'終點':'CP '+(clock.next+1);
   sheet('時間到','距離 '+target+' 還有 '+Math.ceil(clock.gates[clock.next].at-drive.s)+' m\n'+time(drive.elapsed)+'　·　'+km(drive.s-drive.start)+' km\n'+duels);
  }else{
   const stats=touring?'滑移 '+drive.slide.toFixed(1)+' 秒　·　觸及路肩 '+drive.shoulder.toFixed(1)+' 秒':
    '剩餘 '+Math.max(0,clock.deadline-drive.elapsed).toFixed(1)+' 秒　·　'+duels;
   sheet(drive.start?'分段完成':'抵達白燈港',(rewardMessage?rewardMessage+'\n':'')+time(drive.elapsed)+'　·　'+km(finish-drive.start)+' km\n最高 '+Math.round(drive.max*3.6)+' km/h　·　碰撞 '+drive.impacts+' 次\n'+stats);
  }
  go.focus();
 }
 function resetRace(s:number){
  stance.reset();sparks.clear();nextScrape=0;
  sound?.reset();
  drive=newDrive(s);drive.verge.axles=axles;debris.clear();clock=homewardRace(s);rewardMessage='';
  branch?.reset(drive);
  leaves.reset(drive);
  timer.reset();timerRoot.removeAttribute('data-frozen');
  pursuit.reset(s);orbit.reset();
 }
 // A checkpoint retry changes this drive's origin, never the selected restart point.
 function restart(){void start(Number(pick.value));}
 async function start(s:number,fromCheckpoint=false){
  if(phase==='loading'||phase==='celebrating')return;
  playStats.end('restart');
  episode?.cut();
  finale=-1;
  music.reset();
  phase='loading';menu.hidden=true;sheet('回帆線','正在準備起跑區…');
  try{
   await map.ready(s,trial?.required);
   if(!fromCheckpoint)selectedStart=s;
   resetRace(s);
   weather.reset();tires.clear();dust.clear();traffic.reset(rain);chase.reset();car.userData.motion.reset();camera.fov=gridFov();camera.updateProjectionMatrix();
   phase='ready';menu.hidden=false;showGrid(true);
  }catch(e){playStats.fault('load');phase='ready';menu.hidden=false;bootError(e)}
 }
 async function fullscreen(){
  await display.toggle();
  el('full').blur();el('home-full').blur();
 }
 bindShell(()=>{
  if(exitAction('back'))return;
  if(phase==='paused')pauseMenu.handle('back');
  else if(phase==='finished')el('home-return').click();
  else if(phase==='ready'&&grid.hidden)showGrid(true);
  else pause();
 });
 go.onclick=restart;el('pause').onclick=pause;
 el('home-full').onclick=el('full').onclick=fullscreen;
 window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='KeyR'&&phase==='finished'){e.preventDefault();restart();return;}
  if(e.code==='KeyF')void fullscreen();
  if(e.code==='Escape'&&phase==='ready'&&grid.hidden&&!menu.hidden){showGrid(true);return;}
  if(e.code==='KeyR'&&(playing()||phase==='paused')){
   e.preventDefault();if(playing())pause();pauseMenu.restart();return;
  }
  if(e.code==='Escape'&&phase==='paused'){e.preventDefault();pauseMenu.handle('back');return;}
  if(e.code==='KeyP'||e.code==='Escape'&&!display.active&&playing()){e.preventDefault();pause()}
  if(e.code==='Enter'&&!playing()&&e.target===document.body){e.preventDefault();pause()}
 });
 let interruptedFinale=false;
 function muteFinale(){
  if(phase==='celebrating'){interruptedFinale=true;sound?.pause();}
 }
 function resumeFinale(){
  if(!interruptedFinale||document.hidden||!document.hasFocus())return;
  interruptedFinale=false;
  if(phase==='celebrating')sound?.resumeFinale(pauseMenu.volume());
 }
 input.onFocusLoss=()=>{
  if(playing()&&(document.hidden||!display.changingDisplay))freezeControls(touch,true);
 };
 music.mix.watch(heroSession.signal,()=>display.changingDisplay,()=>{
  if(playing())pause();else muteFinale();
 },{pause(){harbor?.pause();},play(){harbor?.play();resumeFinale();}});
 function render(dt:number,ds:number){
  const {m,elapsed,split}=drive;
  sparks.update(elapsed,sparkOrigin,sparkRight,sparkAlong,0,m.speed);
  const t=Math.max(0,finale),s=drive.s+59*(1-Math.exp(-t*m.speed/59));
  const p=sample(s),brake=input.pedal('brake',pad.braking);
  const lock=brakeSkid(m.speed,brake);
  const grade=stance.set(s,m.lateral,m.heading+m.rotation,m.steering,m.speed,brake,dt,p,branch?.localPosition());
  passengers?.(drive);
  localVehicles?.(elapsed);
  if(episode){
   episode.update(playing(),pauseMenu.volume()>0,drive.impact?.kind==='light'&&elapsed-drive.impactAt<RIDER_YELL_SECONDS);
  }
  car.userData.motion.advance(ds,m.steering,dt,0,0,lock);car.userData.motion.render();
  const beam=lamps.update(car,s,rain,true);car.userData.beam=beam;
  car.userData.brakeLights?.set(brake>.22);
  if(brake<=.22)car.userData.optionBLights.rear.emissiveIntensity=.035+.39*beam;
  chase.begin(s,m.lateral);
  const body=chase.step(m.speed,input.arcadeAxis,dt,playing());
  const pitch=drive.impact?.face==='rear'?drive.impact.force*.034*Math.exp(-11*(elapsed-drive.impactAt)):0;
  const tremor=setup.legacy?0:drive.verge.contact*Math.min(1,m.speed/30)*.009*(Math.sin(elapsed*63)+.6*Math.sin(elapsed*91));
  car.userData.applyChassisMotion(body.bodyY+tremor,body.bodyPitch+pitch);
  stance.settle(s,p);
  views.prepare();
  const local=branch?.chase(drive),viewRoad=local?.road??road;
  const rig=arcadeChase(m.speed,local?.lateral??m.lateral,local?.heading??m.heading,m.rotation,sight.camera);
  if(trial?.bus){rig.behind+=3.25;rig.eyeHeight+=.98;}
  camera.fov=phoneChase===sight.camera?followArcadeFov(camera.fov,rig.fov,dt):rig.fov;
  phoneChase=sight.camera;camera.updateProjectionMatrix();
  poseArcadeChase(rig,s,viewRoad,camera.position,aim,car.position,camera.fov,camera.aspect);
  views.adapt(dt,s,m.speed,brake,viewRoad,camera.position,aim,sight.camera);
  trial?.frameStop(drive,camera.position,aim,camera.aspect);
  const filming=atTeamStop();
  if(playing()&&!filming)orbit.frame(camera.position,aim,car.position,camera.fov,camera.aspect);
  if(finale>=0){
   const lift=T.MathUtils.smoothstep(t,0,2.3);
   // Pull back along the quay until the wheel and beacon frame the liner.
   const framing=T.MathUtils.smoothstep(camera.aspect,.75,1.68);
   const portrait=1-T.MathUtils.smoothstep(camera.aspect,.5,1);
   const anchor=point(s-85+34*framing-110*portrait,m.lateral,14+3*framing+24*portrait);
   camera.position.lerp(anchor,lift);
   camera.position.y+=portrait*11*Math.sin(Math.PI*lift);
   aim.lerp(point(s+73,14+8*portrait,16),lift);
   camera.fov=T.MathUtils.lerp(rig.fov,87-26*framing,lift);
   camera.updateProjectionMatrix();
  }
  camera.lookAt(aim);
  if(playing()&&!filming){
   const h=p.h+(local?m.heading-local.heading:0)-orbit.angle;
   chase.apply(camera,aim,null,new T.Vector3(Math.cos(h),0,Math.sin(h)));
   camera.rotateZ(.20*Math.atan(p.bank)*Math.cos(orbit.angle));
  }
  views.frame(dt,m.speed,body,sight.camera,!filming,
   11.6-Math.abs(m.lateral)+Math.max(0,12945-s,s-13245)*.09);
  if(!filming)levelChaseCamera(camera,car,playing()?input.cameraRoll:0,views.protectTail);
  rival?.update(pursuit.active,s,camera,finale);
  paintTraffic?.update(drive,pursuit.active,dt,camera.position,finale>=0);
  const trail=driftTrailIntensity(m.rotation);
  const contacts=stance.wheels.map(({rest,foot:v,at,offset,steer})=>{
   const x=(v.x-p.x)*Math.cos(p.h)+(v.z-p.z)*Math.sin(p.h);
   const patch=contactAt(at,offset);
   const onRoad=setup.legacy?Math.abs(x)<=lanes(s).edge||!dirt(s,Math.sign(x)):patch.depth===0;
   const rear=rest.z<0;
   return {...patch,at,offset,x,rear,angle:p.h+m.heading+m.rotation-steer,side:rest.x<0?-1:1,name:(rear?'rear':'front')+'-wheel-'+(rest.x<0?'-1':'1'),gap:0,surface:[v.x,v.y+.032,v.z] as [number,number,number],onRoad};
  });
  pauseMenu.lab?.update(drive,contacts,playing());
  const lifted=leaves.step(drive,contacts,camera,dt,playing());
  const street=branch?.residents&&branch.streetCar&&branch.streetCar.t>=35?branch.streetCar:undefined;
  if(playing())sound?.drive(drive,m.previousGas,lock,contacts,pursuit.active,street?branch!.residents!.pool:traffic.pool,rain,lifted,leaves.pan,street);
  else if(finale>=0)sound?.finale(finale);
  const sky=liveSky(s,rain);
  tires.update(elapsed+t,m.speed,lock,trail*Math.sign(m.rotation),contacts,stance.normal,sky.wet);
  if(setup.legacy)dust.update(elapsed,m.speed,0,contacts,1);
  else if(wasLegacy)dust.clear();
  wasLegacy=setup.legacy;
  if(playing())debris.update(dt,m.speed,m.rotation,brake,sky.wet,contacts);
  panels.update(s);map.update(s,elapsed+t,rain,branch?car.position:undefined);
  const {sun,horizon}=ocean(camera,dt,s,rain);
  weather.update(camera,s,elapsed+t,finale<0?m.speed:m.speed*Math.exp(-t*m.speed/59),rain,contacts,sun,horizon,stance.normal,p.h+m.heading);
  skyLife(s,elapsed);
  flags.update(camera,s,elapsed,drive.checkpoint,touring?split:0,time(split));
  celebrate(camera,elapsed+t,finale,s,look.uniforms.dusk.value);
  if(!hudRoot.hidden){
   hud.update(m.speed*3.6,drive.gear);
   const name=places.find(a=>s>=a[0])![1];
   const message=elapsed-pursuit.deniedAt<1.1?'碰撞超車　不加秒':
    drive.cooldown>.3&&drive.impact?impactLabel(drive.impact):drive.gravel>.04?'路肩減速':'';
   if(trial)trial.hud(drive,name,message,camera);
   else{
    if(place.textContent!==name)place.textContent=name;
    timer.update(clock,elapsed,drive.s,drive.start);
    if(notice.textContent!==message)notice.textContent=message;
    const progress=km(drive.s)+' / 21.60 km';
    if(watch.textContent!==progress)watch.textContent=progress;
   }
  }
  trial?.bus?.light(sun,look.uniforms,sky);
  if(car.userData.seaBreeze){car.userData.seaBreeze(dt,playing()||finale>=0,drive,p.k,sample(Math.min(21600,s+m.speed*.48)).k,finale<0?m.speed:m.speed*Math.exp(-t*m.speed/59));car.userData.swallowLights?.();car.userData.coastLight(sun,sky,camera,p,grade,brake);}renderer.render(scene,camera);
 }
 function frame(now:number){if(heroSession.signal.aborted)return;
  const dt=Math.min(.12,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
  pad.poll(playing());
  const from=drive.s;
  let travel=0;
  if(playing()){
   if(from>=finish-2000)harbor?.prepareFinish();
   if(atTeamStop())orbit.reset();else orbit.update(pad.orbitAxis,pad.cameraResetHeld,dt);
   input.update(dt,drive.m.speed,trial?.bus&&branch?.streetCar?branch.streetCar.x:drive.m.lateral);
   if(selectedStart===0)playStats.frame(now,drive.s,document.documentElement.dataset.inputMode??'touch',input.usingTilt);
   const gas=input.pedal('gas',pad.throttle),brake=input.pedal('brake',pad.braking);
   for(let remain=dt;remain>.000001;){
    const station=drive.s,begin=drive.elapsed,deadline=clock.deadline,awards=clock.awards;
    const step=raceStep(clock,begin,remain,touring||!!trial);
    remain-=step;
    const hits=drive.impacts;
    if(branch)travel+=branch.step(drive,step,input.arcadeAxis,gas,brake,traffic.update);
    else{
     tick(drive,step,input.arcadeAxis,gas,brake);
     traffic.update(drive,step,pursuit.active);
    }
    const pass=trial?undefined:pursuit.step(drive,step,station);
    if(drive.impacts>hits&&drive.impact){
     const {force,side,glance}=drive.impact;
     chase.kick(force*(.76-.33*glance)*(.48+.52*Math.abs(side)),side);
     sound?.impact(drive.impact,drive.elapsed);
     if(drive.impact.kind!=='curb')scatter(side,force,drive.impact.face);
    }else if(drive.elapsed>=nextScrape&&drive.rub>0&&drive.rubKind!=='curb'&&drive.offTime>=.31){
     scatter(drive.edgeSide,drive.rub,undefined,true);
    }else if(drive.elapsed>=nextScrape&&drive.impact?.face==='side'&&drive.elapsed-drive.impactAt<.45){
     const car=traffic.pool.find(a=>a.active&&a.touchingPlayer);
     if(car&&Math.abs(car.x-drive.m.lateral)<car.halfX+1.1&&Math.abs(car.s-drive.s)<car.halfZ+2.1)
      scatter(Math.sign(car.x-drive.m.lateral),drive.impact.force,'side',true);
    }
    if(trial){
     if(trial.finished(drive))break;
     continue;
    }
    const event=advanceHomeward(clock,station,drive.s,begin,drive.elapsed,pass,touring);
    const bonus=clock.awards-awards;
    if(event?.kind==='timeout'){
     playStats.end('timeout');
     timer.update(clock,drive.elapsed,drive.s,drive.start);
     result();break;
    }
    if(event?.kind==='gate'){
     if(!touring)timer.show(event,deadline,clock.deadline-bonus);
     sound?.cue(false);
    }
    if(bonus){timer.showOvertake(bonus,drive.elapsed);sound?.cue(true);}
    if(event?.kind==='finish'){
     playStats.end('finish');
     harbor?.finish();
     rewardMessage=awardMandarin(drive.start,true);
     debris.clear();phase='celebrating';finale=0;orbit.reset();el('hud').hidden=true;
     sound?.arrive(true);
     break;
    }
   }
  }
  if(phase==='celebrating'){
   render(dt,drive.s-from+dt*drive.m.speed*Math.exp(-finale*drive.m.speed/59));
   finale+=dt;
   if(finale>=finaleDuration)result();
  }else if(playing()||phase==='ready'||drive.s!==from){
   render(dt,branch?travel:drive.s-from);
   episode?.draw(renderer);
   if(playing()&&trial?.finished(drive))result();
  }
  requestAnimationFrame(frame);
 }
 el('build').textContent=trial?.bus?trial.carName:badge();
 el('alternate').hidden=true;
 const coach=traffic.coachworkSample;
 // Roadside stops still use the original fleet material. Prime that as well
 // as the phone vehicles for BOTH views before the wet station approach.
 const samples=paintTraffic?[paintTraffic.lamps,traffic.roadsideSample,...['scooter','car','bike'].flatMap(kind=>{
  const vehicle=traffic.pool.find(a=>a.type===kind);
  return vehicle?[vehicle.obj]:[];
 })]:[];
 await progress(80,'正在準備起跑區');
 await map.ready(selectedStart,trial?.required);
 map.update(selectedStart,0,rain);
 // Compile the assembled grid once, including currently hidden effects,
 // traffic and signs. The first drift must not link both tyre programs.
 await Promise.all([renderer.compileAsync(scene,camera),map.warmTimber(renderer,camera)]);
 if(heroSession.signal.aborted)return;
 // Draw only the selected car. Compiling its hidden fallback cabin as well
 // would reserve a second set of physical materials for the whole drive.
 scene.add(car);
 traffic.update(drive,0);
 sheet('回帆線','朝潮・暮燈　 /　全程 21.60 km　 /　44 彎');
 const vehicles=['car','van','bus','pickup'].map(kind=>traffic.pool.find(a=>a.type===kind&&a.at>=selectedStart)?.obj);
 primeVehicleBuffers(scene,[rival?.body,...vehicles],()=>render(.016,0));
 // Compile the inset pass behind the loading sheet, before the stunt.
 if(episode){episode.draw(renderer,true);renderer.render(scene,camera);}
 await progress(94,'正在準備雨景與路面反光');
 // The first wet stretch can see both the GT and the tea pickup, even
 // when neither is visible at the selected start.
 await Promise.all([
  map.warmReflections(group=>weather.warm(camera,selectedStart,coach,rival?.body,traffic.truckSample,...samples,group)),
  tiresReady.then(()=>{
   // An automatic resume must never consume the later throttle gesture's retry.
   if(!heroSession.signal.aborted&&(pauseMenu.volume()||music.setting.level))trialAudio(false);
  })
 ]);
 if(heroSession.signal.aborted)return;
 // Three defers the first link-status and uniform queries until first use,
 // even after compileAsync. Pay these driver waits before releasing the grid.
 for(const program of renderer.info.programs??[])program.getUniforms();
 flags.warm(renderer,selectedStart);
 if(rival)renderer.initTexture(rival.plaque);
 await ready();
 menu.hidden=false;showGrid(true);
 if(import.meta.env.PROD&&isSecureContext&&'serviceWorker' in navigator){void navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{updateViaCache:'none'}).catch(console.warn);}
 if(import.meta.env.DEV){
  Object.assign(window,{homewardReview:{
   audio:()=>({context:audio?.state,music:music.inspect(),...sound?.inspect()}),
   sparks:()=>sparks.inspect(),
   traffic:()=>traffic.pool.filter(a=>a.active).map(({at,type,s,x,speed,hornAt,crashedAt})=>({at,type,s,x,speed,hornAt,crashedAt})),
   streetTraffic:()=>branch?.residents?.inspect()??[],
   episode:()=>episode?.inspect(),
   cameraOrbit:()=>({angle:orbit.angle,eye:camera.position.toArray(),rotation:camera.quaternion.toArray(),car:car.position.toArray()}),
   state:()=>({phase,town:branch?.inspect(),particles:debris.stats(),tuning:setup,...drive,selectedStart,rival:pursuit.active,passes:pursuit.passes,leaves:leaves.stats(),
    clock:{...clock,won:[...clock.won],remaining:touring?null:Math.max(0,clock.deadline-drive.elapsed)},
    memory:{...renderer.info.memory,programs:renderer.info.programs?.length},
    stream:map.inspect(),weather:weather.inspect(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
   async view(s:number){
    if(trial)throw Error('R0 請由試駕起點重跑');
    phase='loading';finale=-1;music.reset();await map.ready(s);resetRace(s);
    weather.reset();traffic.reset(rain);traffic.update(drive,0);chase.reset();tires.clear();dust.clear();
    showGrid(false);phase='paused';el('hud').hidden=false;el('sheet').hidden=true;
    render(.017,0);
   },
  }});
 }
 requestAnimationFrame(frame);
}
