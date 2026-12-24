import * as T from 'three';
import {createArcadePlayerCar} from '../car';
import {preparePlayerCarPresentation} from '../player-car-presentation';
import {InputController,readSwapped} from '../input';
import {pedalIcon,steeringFace} from '../driving-control-faces';
import {GamepadInput} from '../gamepad';
import {EngineSound} from '../sound';
import {armStageAudio,peekStageAudio} from '../stage-audio';
import {prepareTireRoll} from '../arcade/prepare-tire-roll';
import {mountRacePhoto} from '../race-photo';
import {photoFolderSettings} from '../photo-storage';
import {mountThrottleStart} from '../arcade/race-ready';
import {freezeControls} from '../arcade/race-phase';
import {mountSpeedHud} from '../arcade/speed-hud';
import {brakeSkid} from '../arcade/motion';
import {ArcadeChaseFeel} from '../arcade/chase-feel';
import {DynamicChase} from '../arcade/dynamic-chase';
import {raceHudFullscreenIcon,raceHudPauseIcon} from '../arcade/race-hud-actions';
import {arcadeChase,arcadeSurfaceRide,followArcadeFov,poseArcadeChase} from '../arcade/chase-rig';
import {levelChaseCamera} from '../arcade/tilt-camera';
import '../arcade/driver-dial.css';
import '../arcade/race-ready.css';
import '../touch-pedals.css';
import '../driving-control-ink.css';
import {newDrive,tick} from './drive';
import {mountStartLights} from './start-lights';
import {bendAt,buildWorld} from './world';
import {finish,point,retryAt,road,sample,sectionAt,sections,starts,surface,timeLabel} from './route';

const el=(id:string)=>document.getElementById(id)!;
const text=(id:string,t:string)=>{if(el(id).textContent!==t)el(id).textContent=t;};
const {sin,cos}=Math;
const params=new URL(location.href).searchParams;
const compose=params.get('phase')!=='h1';
const forest=compose&&params.get('phase')!=='h2';
const stage=forest?'H3 依山築路':compose?'H2 第五版':'H1 第八版';
const version=stage+'　v'+import.meta.env.VITE_GAME_VERSION;
const focusRoad=()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();};
async function main(){
 document.title='野脊線・日光先到 ｜ 極速漫遊 '+stage;
 text('edition','極速漫遊　 /　野脊線　 '+stage);
 const session=new AbortController(),signal=session.signal;
 armStageAudio();
 const tiresReady=prepareTireRoll(peekStageAudio(),signal);
 const canvas=el('drive') as HTMLCanvasElement;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.28,8250);
 const car=createArcadePlayerCar();scene.add(car);
 const pending=preparePlayerCarPresentation(car,signal,'canyon');
 const world=buildWorld(scene,compose,forest);
 if(compose){
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  // Reuse the static scenery map while the sun holds still over a vista.
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;resize();},{signal});
 }
 const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({
  color:0x121922,transparent:true,opacity:.58,depthWrite:false,side:T.DoubleSide
 }));
 shadow.scale.set(1.21,2.65,1);scene.add(shadow);
 await Promise.all([pending,tiresReady]);
 if(document.documentElement.dataset.playerCar!=='Swallow62-R7')throw Error('海燕 62 載入失敗');
 world.finishCar?.(car);
 if(forest){
  // Preview the gallery, ford, shower and bridge on a small viewport
  // before accepting throttle. These draws also warm the driver paths for
  // instanced foliage and gravel, which shader compilation alone misses.
  const probe=new T.PerspectiveCamera(75,16/9,.28,8250);
  renderer.setViewport(0,0,128,72);
  for(const s of [52,1580,4380,8060,8840,10710,11810]){
   probe.position.copy(point(s,0,2.4));probe.lookAt(point(s+64,0,1.4));
   world(s,probe,0);renderer.render(scene,probe);
  }
  renderer.shadowMap.needsUpdate=true;
  // resize() restores the full viewport and grid() poses the actual car.
 }
 el('steering-strip').innerHTML=steeringFace+'<i class="steer-cursor"></i>';
 el('pause').innerHTML=raceHudPauseIcon;
 el('full').innerHTML=raceHudFullscreenIcon;
 document.querySelectorAll<HTMLElement>('#pedals button').forEach(button=>button.innerHTML=pedalIcon);
 const driving=()=>phase==='launch'||phase==='playing';
 const input=new InputController(document.body,driving,signal,true);
 const sound=new EngineSound(showSound);
 const lights=mountStartLights(el('lights'),sound);
 sound.configureMusic(0);sound.configureSfx(.63);
 const touch=el('touch'),choice=el('startAt') as HTMLSelectElement;
 touch.classList.toggle('swapped',readSwapped());
 const hud=mountSpeedHud({speed:el('speed'),gear:el('gear'),canvas:document.querySelector<HTMLCanvasElement>('#dial canvas')!});
 const chase=new ArcadeChaseFeel(),aim=new T.Vector3(),right=new T.Vector3(),normal=new T.Vector3();
 const dynamic=new DynamicChase(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const left=new T.Vector3(),front=new T.Vector3(),basis=new T.Matrix4();
 let phase:'ready'|'launch'|'playing'|'paused'|'finished'='ready';
 let pendingStart:number|undefined;
 let muted=false,previous=performance.now(),d=newDrive(),fps=0,frames=0,report=previous;
 // Gamepad polling runs before the next physics tick. Redraw only what
 // the player just saw, including a frozen camera in the pause menu.
 const photograph=mountRacePhoto({stage:'野脊線',signal,distance:()=>d.s,render:()=>{
  renderer.render(scene,camera);return canvas;
 }});
 el('photo-button').onclick=()=>{focusRoad();void photograph();};
 const photoOptions=el('photo-options');
 photoFolderSettings(photoOptions);
 // Keep the selected folder name private even in a settings screenshot.
 photoOptions.querySelector('#tp-photo-folder')?.setAttribute('data-photo-ignore','');
 function photoHelp(open:boolean){
  photoOptions.hidden=!open;el('actions').hidden=open;
  el(open?'tp-help-back':'photo-help').focus();
 }
 el('photo-help').onclick=()=>photoHelp(true);
 el('tp-help-back').onclick=()=>photoHelp(false);
 for(const [s,name] of starts)choice.add(new Option((s/1000).toFixed(2)+'　'+name,String(s)));
 // A full reload frees the old WebGL scene. Use the selected practice start
 // for both looks, without changing game saves or a drive in progress.
 const compare=el('compare');
 compare.hidden=!compose;
 text('compare',forest?'看 H2 對照':'看 H3 美術');
 compare.onclick=()=>{
  if(phase!=='ready')return;
  const target=new URL(location.href);
  target.searchParams.set('start',choice.value);
  target.searchParams.set('phase',forest?'h2':'h3');
  location.replace(target.href);
 };
 function menuAction(action:string){
  const menu=Array.from(el('sheet').querySelectorAll('button')).filter(b=>b.offsetWidth);
  const index=Math.max(0,menu.findIndex(b=>b===document.activeElement));
  if(action==='confirm')menu[index]?.click();
  if(action==='back'||action==='pause')togglePause();
  if(['left','right','up','down'].includes(action)){
   const delta=action==='left'||action==='up'?-1:1;
   menu[(index+menu.length+delta)%menu.length]?.focus();
  }
 }
 const pad=new GamepadInput(input,a=>{
  if(a==='photo'){void photograph();return;}
  if(phase==='paused'||phase==='finished'){
   menuAction(a);
   return;
  }
  if(a==='fullscreen')void fullscreen();
  if(a==='pause'||a==='back')togglePause();
  if(phase==='ready'&&['left','right','up','down'].includes(a)){
   const offset=a==='left'||a==='up'?-1:1;
   grid(starts[(choice.selectedIndex+starts.length+offset)%starts.length][0]);
  }
 });
 pad.analogDrive=true;
 const showLaunch=mountThrottleStart(touch.querySelector<HTMLElement>('[data-control=gas]')!,{
  tilt:input.tilt,launch:play,signal,audio:()=>sound.cueContext,muted:()=>muted,
 });
 function play(){
  if(phase!=='ready'&&phase!=='paused')return;
  if(phase==='paused'&&!d.elapsed){grid(d.start);return;}
  freezeControls(touch,false);
  focusRoad();phase=phase==='ready'?'launch':'playing';showLaunch(false);
  el('entry').hidden=el('sheet').hidden=true;
  report=previous=performance.now();frames=0;
  if(phase==='launch')lights.begin(previous);
  unlockSound();
 }
 function grid(s:number){
  pendingStart=undefined;el('confirm').hidden=true;freezeControls(touch,false);
  focusRoad();phase='ready';choice.value=String(s);
  input.clear();pad.neutralize();chase.reset();dynamic.reset();car.userData.motion.reset();
  lights.clear();sound.pause();d=newDrive(s);previous=performance.now();fps=0;
  el('sheet').hidden=true;el('entry').hidden=el('hud').hidden=false;
  showLaunch(true);draw(0,0,0);
 }
 function sheet(finished:boolean){
  photoOptions.hidden=true;
  pendingStart=undefined;el('confirm').hidden=true;el('entry').hidden=true;
  phase=finished?'finished':'paused';showLaunch(false);
  freezeControls(touch,true);
  input.clear();pad.neutralize();lights.clear();sound.pause();
  el('sheet').hidden=el('actions').hidden=false;
  el('resume').hidden=finished;
  text('title',finished?'抵達茶廠':'暫停試駕');
  text('summary',((d.s-d.start)/1000).toFixed(2)+' km　'+timeLabel(d.elapsed)+'\n最高 '+Math.round(d.peak*3.6)+' km/h　碰撞 '+d.hits+' 次');
  text('retry',finished?'再跑一次':'重頭開始');
  el('checkpoint').hidden=finished||retryAt(d.s)===d.start;
  el(finished?'retry':'resume').focus();
 }
 function togglePause(){
  if(!photoOptions.hidden){photoHelp(false);return;}
  if(pendingStart!==undefined)sheet(false);
  else if(driving()||phase==='ready')sheet(false);
  else if(phase==='paused')play();
 }
 function requestStart(s:number,choose=false){
  if(pendingStart!==undefined)return;
  photoOptions.hidden=true;
  if(phase==='finished'||!d.elapsed){grid(s);return;}
  if(phase==='playing')sheet(false);
  pendingStart=s;
  el('actions').hidden=true;el('confirm').hidden=false;
  text('title',choose?'回到起點選段？':'重新開始？');
  text('summary','本次進度會清除。'+(choose?'':'將回到 '+(s/1000).toFixed(2)+' km 起跑。'));
  text('accept',choose?'確認換起點':'確認重跑');
  el('cancel').focus();
 }
 // A controller can launch the car without granting Web Audio permission.
 // Reuse the pending context inside the next gesture, even during a drive.
 // A touch can become a browser activation on release, after throttle starts.
 let requested=false,triedActivation=false;
 function waitingForSound(){return requested&&!muted&&sound.contextState!=='running';}
 function showSound(){
  if(signal.aborted)return;
  const pending=waitingForSound();
  text('mute',muted?'已靜音':pending?'點此開聲':'聲音開');
  el('mute').title=pending?'把 R2 扣到底、按鍵或點一下開啟音效':'音效 M';
  el('mute').setAttribute('aria-label',pending?'點此啟用音效':muted?'開啟音效':'靜音');
 }
 function unlockSound(){
  if(muted||sound.contextState==='running')return;
  requested=true;triedActivation=navigator.userActivation?.isActive===true;
  void sound.unlock(false,triedActivation).then(showSound,showSound);
  showSound();
 }
 // RT can launch at 12% travel. Chrome may only grant activation later,
 // inside getGamepads(), with no DOM event and no new button-down edge.
 // Retry once on that transition, never on every frame of a held trigger.
 function afterPadPoll(){
  if(!waitingForSound())return;
  if(!navigator.userActivation?.isActive)triedActivation=false;
  else if(!triedActivation)unlockSound();
 }
 function toggleSound(wakeOnly=false){
  if(!wakeOnly&&!waitingForSound()){
   muted=!muted;
   sound.setMuted(muted);
  }
  if(!muted)unlockSound();
  showSound();
 }
 for(const event of ['keydown','pointerdown','pointerup','touchend','click']){
  window.addEventListener(event,e=>{
   if(!e.isTrusted||muted||sound.contextState==='running'||e.target===el('mute'))return;
   if(e instanceof KeyboardEvent&&(e.repeat||e.code==='KeyM'))return;
   if(navigator.userActivation&&!navigator.userActivation.isActive)return;
   unlockSound();
  },{capture:true,signal,passive:true});
 }
 showSound();
 async function fullscreen(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{el('full').hidden=true;}
 }
 input.onFocusLoss=()=>{if(driving())sheet(false);};
 choice.onchange=()=>grid(Number(choice.value));
 el('resume').onclick=play;
 el('retry').onclick=()=>requestStart(d.start);
 el('checkpoint').onclick=()=>requestStart(retryAt(d.s));
 el('reset').onclick=()=>requestStart(0,true);
 el('cancel').onclick=()=>sheet(false);
 el('accept').onclick=()=>{if(pendingStart!==undefined)grid(pendingStart);};
 el('pause').onclick=togglePause;
 el('full').onclick=()=>{focusRoad();void fullscreen();};
 // The press itself can grant activation. A frame may resume audio before
 // click fires on release, so preserve what the player pressed.
 const muteButton=el('mute');
 let wakePress=false;
 muteButton.onpointerdown=()=>{wakePress=waitingForSound();};
 muteButton.onkeydown=e=>{
  if(!e.repeat&&(e.code==='Space'||e.code==='Enter'))wakePress=waitingForSound();
 };
 muteButton.onpointercancel=muteButton.onblur=()=>{wakePress=false;};
 muteButton.onclick=()=>{
  const wake=wakePress;wakePress=false;
  focusRoad();toggleSound(wake);
 };
 if(!document.fullscreenEnabled)el('full').hidden=true;
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target===choice)return;
  if(e.code==='Escape'||e.code==='KeyP')togglePause();
  if(e.code==='KeyR')requestStart(d.start);
  if(phase==='paused'||phase==='finished'){
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
    e.preventDefault();
    menuAction(e.code.slice(5).toLowerCase());
   }
   return;
  }
  if(e.code==='KeyF')void fullscreen();
  if(e.code==='KeyM')toggleSound();
 },{signal});
 function draw(dt:number,ds:number,brake:number){
  const {s,m}=d,p=sample(s),ground=surface(s,m.lateral),playing=phase==='playing';
  const yaw=m.heading+m.rotation,h=p.h,lock=brakeSkid(m.speed,brake);
  normal.set(-p.bank*cos(h)-p.g*sin(h),1,-p.bank*sin(h)+p.g*cos(h)).normalize();
  front.set(sin(h+yaw),p.g*cos(yaw)+p.bank*sin(yaw),-cos(h+yaw)).normalize();
  left.crossVectors(normal,front);basis.makeBasis(left,normal,front);
  point(s,m.lateral,.024,car.position);
  car.quaternion.setFromRotationMatrix(basis);
  shadow.position.copy(car.position);shadow.quaternion.copy(car.quaternion);shadow.rotateX(-Math.PI/2);
  car.rotateZ(-.027*m.steering);
  car.userData.motion.advance(ds,m.steering,dt,0,0,lock);car.userData.motion.render();
  car.userData.brakeLights?.set(brake>.22);
  chase.begin(s,m.lateral);
  const body=chase.step(m.speed,input.arcadeAxis,dt,playing);
  const ride=arcadeSurfaceRide(s,m.speed,ground.loose*.63+ground.edge*.35,0);
  car.userData.applyChassisMotion(body.bodyY+ride.heave,body.bodyPitch+ride.pitch);
  const rig=arcadeChase(m.speed,m.lateral,m.heading,m.rotation,innerHeight<540||camera.aspect<1);
  camera.fov=dt?followArcadeFov(camera.fov,rig.fov,dt):rig.fov;
  camera.updateProjectionMatrix();
  // Use the mountain adapter's existing safe-frame range on banked switchbacks.
  const tight=T.MathUtils.smoothstep(Math.abs(p.k),.008,.013);
  const safe=T.MathUtils.lerp(.78,.59,tight);
  poseArcadeChase(rig,s,road,camera.position,aim,car.position,camera.fov,camera.aspect,safe);
  if(!reduced.matches)dynamic.adjust(dt,s,m.speed,brake,road,camera.position,aim,car,camera.fov,rig.phone,0);
  camera.lookAt(aim);
  if(playing){
   chase.apply(camera,aim,null,right.set(cos(h),0,sin(h)));
   camera.rotateZ(.2*Math.atan(p.bank));
   sound.update(m.speed,Math.abs(m.rotation)*2.3,m.previousGas,dt,{...d.gear,slipAngle:m.rotation,brakeSlip:lock});
   sound.surface(m.speed,0,dt,ground.loose*.62+ground.edge*.3);
   sound.fordSplash(m.speed,Math.round(ground.wet*4));
  }
  levelChaseCamera(camera,car,playing?input.cameraRoll:0);
  if(world(s,camera,reduced.matches?0:d.elapsed,m.lateral,yaw,m.speed))renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,camera);
  hud.update(m.speed*3.6,d.gear);
  const index=sectionAt(s);
  text('place','0'+(index+1)+'　'+sections[index][1]);
  text('station',(s/1000).toFixed(2)+' / 12 km　'+Math.round(p.y)+' m　'+ground.material);
  el('progress').style.transform='scaleX('+s/finish+')';
  const dryLeft=s>=4260&&s<4430,dryRight=s>=4550&&s<4730;
  const bend=bendAt(s);
  const show=playing&&bend&&bend.entry-s<=(bend.sharp?286:218);
  el('ford').hidden=!playing||!(dryLeft||dryRight);
  if(!el('ford').hidden)text('ford','淺溪　'+(dryLeft?'左側乾線':'右側乾線'));
  el('turn').hidden=!show;
  if(show){
   text('direction',bend.hairpin?bend.right?'↷':'↶':bend.right?'↱':'↰');
   const lead=Math.ceil((bend.entry-s)/10)*10;
   const turn=bend.linked?(bend.right?'右接左':'左接右'):(bend.right?'右彎':'左彎');
   text('tip',(bend.hairpin?'髮夾':bend.sharp?'急':'')+turn+(lead>0?'　'+lead+' m':''));
   el('turn').dataset.tight=String(bend.sharp&&lead<=150);
  }
  text('readout',version+'　'+timeLabel(d.elapsed)+'　'+(fps||'—')+' FPS');
 }
 function resize(){
  camera.aspect=innerWidth/innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,(innerHeight<540?1280:1920)/innerWidth));
  renderer.setSize(innerWidth,innerHeight,false);draw(0,0,0);
 }
 window.addEventListener('resize',resize,{signal});
 function frame(now:number){
  const dt=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;
  pad.poll(driving());
  afterPadPoll();
  if(driving()&&dt>0){
   const {m,s}=d;
   input.update(dt,m.speed,m.lateral);
   const gas=input.pedal('gas',pad.throttle),brake=input.pedal('brake',pad.braking);
   if(phase==='launch'){
    if(!lights.step(now,dt,brake>0?0:gas,muted)){
     requestAnimationFrame(frame);
     return;
    }
    phase='playing';report=now;frames=0;
   }
   lights.fade(now);
   const steps=Math.ceil(dt*120);
   for(let i=0;i<steps;i++){
    const crossed=tick(d,dt/steps,input.arcadeAxis,gas,brake);
    if(d.impact){
     chase.kick(d.impact,d.side);sound.impact(d.impact,'guardrail');
    }
    if(crossed?.kind==='gate')sound.checkpointCue(false);
    if(crossed?.kind==='finish')break;
   }
   draw(dt,d.s-s,brake);
   if(d.clock.outcome==='finish')sheet(true);
   frames++;
  }
  if(now-report>800){fps=Math.round(1000*frames/(now-report));frames=0;report=now;}
  requestAnimationFrame(frame);
 }
 const entry=Number(params.get('start'));
 // Build the silent engine while the grid is still loading. Never wait
 // on autoplay permission to show the car or accept the first trigger.
 void sound.unlock(false,false).catch(()=>{});
 resize();grid(starts.find(([s])=>s===entry)?.[0]??0);
 Object.defineProperty(window,'ridgeH1',{get:()=>({
  phase,s:d.s,start:d.start,elapsed:d.elapsed,peak:d.peak,hits:d.hits,wet:d.wet,
  slides:d.slide,gates:d.clock.next,fps,m:{...d.m},geometries:renderer.info.memory.geometries,
  textures:renderer.info.memory.textures,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
 })});
 window.addEventListener('pagehide',e=>{
  if(e.persisted)return;
  session.abort();pad.dispose();sound.dispose();renderer.dispose();
 });
 requestAnimationFrame(frame);
}
void main().catch(error=>{
 console.error(error);text('title','準備失敗');text('summary','請重新整理網頁。'+String(error));
});
