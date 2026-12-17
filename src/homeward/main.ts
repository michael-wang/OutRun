import * as T from 'three';
import {createArcadePlayerCar} from '../car';
import {preparePlayerCarPresentation,badge} from './d12/entry.js';
import {rainfront as liveSky} from './day';
import {GAME_VERSION} from '../build-info';
const heroSession=new AbortController();window.addEventListener('pagehide',e=>{if(!e.persisted)heroSession.abort()});
import {InputController} from '../input';
import {GamepadInput} from '../gamepad';
import {mountSpeedHud} from '../arcade/speed-hud';
import {bindShell,display,progress,ready} from './boot';
import {exitAction} from '../arcade/exit-confirm';
import {mountCheckpointHud} from '../arcade/checkpoint-hud';
import {checkpoints} from './route';
import '../arcade/driver-dial.css';
import '../arcade/race-ready.css';
import {readStageSfxLevel} from '../stage-sfx-setting';
import {mountThrottleStart} from '../arcade/race-ready';
import '../arcade/checkpoint-hud.css';
import '../arcade/race-hud-actions.css';
import '../stage-segment-hud.css';
import '../touch-pedals.css';
import '../driving-control-ink.css';
import {arcadeChase,followArcadeFov,poseArcadeChase} from '../arcade/chase-rig';
import {brakeSkid,rivieraBodyRoll} from '../arcade/motion';
import {TireEffects,driftTrailIntensity} from '../tire-effects';
import {bendGuides} from '../arcade/bend-guides';
import {ArcadeChaseFeel} from '../arcade/chase-feel';
import {HomewardOrbit} from './orbit';
import {mountPauseMenu} from './pause-menu';
import {flocks} from './flocks';
import {arcadeGates} from './checkpoints';
import {headlamps} from './headlamps';
import {shower} from './shower';
import {afterglow} from './afterglow';
import {environment} from './environment';
import {loadAtlas,world} from './world';
import {point,road,roadGrade,sample,finish,sections,turns,gates} from './route';
import {newDrive,tick} from './drive';
import {lanes,dirt,guideOffset} from './network';
import {finishApplause} from '../arcade/finish-applause';
import {celebration,finaleDuration} from './celebration';
import {actors} from './traffic';

const el=(id:string)=>document.getElementById(id)!;
const menu=el('menu'),summary=el('summary'),pick=el('startAt') as HTMLSelectElement;
const time=(n:number)=>Math.floor(n/60)+':'+(n%60).toFixed(2).padStart(5,'0');
const km=(n:number)=>(n/1000).toFixed(2);
const bootError=(e:unknown)=>{summary.textContent='載入失敗　'+String(e);console.error(e)};
export async function main(){
 await progress(14,'正在準備海灣與光線');
 document.documentElement.dataset.buildCommit=import.meta.env.VITE_BUILD_SHA??'';
 document.documentElement.dataset.gameVersion=GAME_VERSION;
 const compact=matchMedia('(pointer: coarse)').matches;
 const renderer=new T.WebGLRenderer({canvas:el('drive'),antialias:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.12,10500);
 const forward=new T.Vector3(),lean=new T.Quaternion();
 const aim=new T.Vector3(),chase=new ArcadeChaseFeel(),orbit=new HomewardOrbit();
 function fit(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,(compact?1280:1920)/innerWidth));
  renderer.setSize(innerWidth,innerHeight,false);
 }
 let phase:'ready'|'playing'|'paused'|'finished'|'celebrating'|'loading'='ready';
 fit();window.addEventListener('resize',()=>{fit();if(phase==='finished'||phase==='paused')renderer.render(scene,camera)});
 const car=createArcadePlayerCar();scene.add(car);
 document.title='回帆線 ｜ 朝潮・暮燈';
 el('hud').classList.add('sunset');
 await progress(23,'正在讀取路線與天空');
 const [look,atlas]=await Promise.all([afterglow(),loadAtlas()]);
 const ocean=environment(scene,renderer,look),celebrate=celebration(scene,true);
 const cheers=el('cheers') as HTMLInputElement;
 let audio:AudioContext|undefined,finale=-1;
 heroSession.signal.addEventListener('abort',()=>{
  void audio?.close().catch(()=>{});
  renderer.dispose();renderer.forceContextLoss();
 },{once:true});
 const weather=shower(scene,renderer,look),rain=el('rain') as HTMLInputElement;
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
 const [map]=await Promise.all([
  world(scene,weather.mat,lamps,atlas,look).then(async map=>{
   await advance(24,'正在準備沿途風景');return map;
  }),
  preparePlayerCarPresentation(car,heroSession.signal,weather.mat,look).then(()=>advance(12,'正在準備海岸公路')),
 ]);
 look.enamel(car);map.shadeCar(car);
 const traffic=actors(scene,look),tires=new TireEffects(scene),dust=new TireEffects(scene,'dust');
 const panels=bendGuides(scene,turns.filter(([,l,d])=>Math.abs(d)/l>.14).map(([s,l,d])=>({entry:s-l/2,right:d>0,length:l})),(s,side)=>point(s,guideOffset(s,side)));
 for(const panel of scene.getObjectByName('approach-bend-guides')!.children)lamps.receive((panel as T.Mesh).material as T.Material,'panel');
 const shadow=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshBasicMaterial({color:0x1a1821,transparent:true,opacity:.52,depthWrite:false}));
 shadow.scale.set(1.25,2.63,1);scene.add(shadow);
 const hud=mountSpeedHud({speed:el('speed'),gear:el('gear'),canvas:document.querySelector<HTMLCanvasElement>('#dial canvas')!});
 const places=[...sections].reverse();
 const hudRoot=el('hud'),place=el('place'),watch=el('watch'),notice=el('notice');
 const timer=mountCheckpointHud(el('homeward-timer'),{untimed:true});
 const targets=[...checkpoints,finish].map(at=>({at}));
 let drive=newDrive(),lastFrame=performance.now(),selectedStart=0;
 const playing=()=>phase==='playing';
 const input=new InputController(document.body,playing,undefined,true);
 let pausedAtGrid=false;
 const pauseMenu=mountPauseMenu(pick,resume,restart,s=>start(s,true),()=>drive.checkpoint===drive.start?null:drive.checkpoint);
 const pad=new GamepadInput(input,a=>{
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
   if(current===pick)go.click();
   else current.click();
  }else if(a==='down'||a==='up'||a==='right'||a==='left'){
   const delta=a==='down'||a==='right'?1:-1;
   if(current===pick&&(a==='left'||a==='right')){
    pick.selectedIndex=T.MathUtils.clamp(pick.selectedIndex+delta,0,pick.length-1);
   }else items[(items.indexOf(current)+delta+items.length)%items.length]?.focus();
  }
 },pauseMenu.pad,()=>{orbit.reset();pauseMenu.disconnect();});
 pad.analogDrive=true;
 const grid=el('home-grid'),go=el('go'),touch=el('touch');
 pick.hidden=pick.disabled=import.meta.env.PROD;
 document.querySelector<HTMLElement>('label[for=startAt]')!.hidden=pick.hidden;
 pick.add(new Option('全程　潮汐街口　0.00 km','0'));
 if(import.meta.env.DEV){
  const choices=['','漁港與電車','梯田三折','水塔大迴轉','茶山回望','山村與明隧道','山海車站','回帆大橋','離島風口','浪切髮夾','燈塔衝線'];
  const points=new Map<number,string>([[2220,'橋下潮口'],[4370,'樟樹林蔭道'],[5420,'雙溪稻田'],[9870,'山谷牧場'],[14100,'茶街往車站']]);
  gates.forEach((s,i)=>{if(s)points.set(s,choices[i]);});
  for(const [s,name] of [...points].sort(([a],[b])=>a-b))pick.add(new Option(name+'　'+km(s)+' km',String(s)));
 }
 function openSettings(){
  showGrid(false);
  (pick.hidden?go:pick).focus();
 }
 function trialAudio(){
  try{
   audio??=new AudioContext();
   if(audio.state==='suspended')void audio.resume().catch(()=>{});
   return audio;
  }catch{return undefined;}
 }
 const showLaunch=mountThrottleStart(touch.querySelector<HTMLElement>('[data-control=gas]')!,{launch:run,audio:trialAudio});
 function showGrid(visible:boolean){
  grid.hidden=!visible;
  el('sheet').hidden=visible;hudRoot.hidden=!visible;
  if(visible&&readStageSfxLevel())trialAudio();
  showLaunch(visible);
  if(visible)pick.value=String(selectedStart);
  const fallback=document.getElementById('hero-fallback');
  if(fallback)el(visible?'grid-start':'content').append(fallback);
 }
 el('trial-toggle').onclick=openSettings;
 function sheet(title:string,info:string){
  showGrid(false);
  el('sheet').classList.toggle('result',phase==='finished');
  input.clear();pad.neutralize();
  el('title').textContent=title;summary.textContent=info;
  go.textContent=phase==='finished'?'再跑一次':'套用設定';
  pauseMenu.show(false);
 }
 function run(){
  showLaunch(false);grid.hidden=true;
  if(cheers.checked)trialAudio();
  pauseMenu.show(false);phase='playing';input.clear();pad.neutralize();lastFrame=performance.now();
  el('sheet').hidden=true;el('hud').hidden=false;(document.activeElement as HTMLElement)?.blur();
 }
 function resume(){
  if(!pausedAtGrid){run();return;}
  phase='ready';pauseMenu.show(false);showGrid(true);pad.neutralize();
 }
 function pause(){
  if(phase==='finished'){restart();return}
  if(phase==='paused'){resume();return}
  pausedAtGrid=phase==='ready'&&!grid.hidden;
  if(!playing()&&!pausedAtGrid)return;
  if(pausedAtGrid){grid.hidden=true;showLaunch(false);}
  orbit.suspend();
  phase='paused';pauseMenu.show(true);input.clear();pad.neutralize();
 }
 function result(){
  phase='finished';
  sheet(drive.start?'分段完成':'抵達白燈港',time(drive.elapsed)+'　 ·　'+km(finish-drive.start)+' km\n最高 '+Math.round(drive.max*3.6)+' km/h　 ·　碰撞 '+drive.impacts+' 次\n滑移 '+drive.slide.toFixed(1)+' 秒　 ·　觸及路肩 '+drive.shoulder.toFixed(1)+' 秒');
 }
 // A checkpoint retry changes this drive's origin, never the selected restart point.
 function restart(){void start(import.meta.env.DEV&&!pick.hidden?Number(pick.value):0);}
 async function start(s:number,fromCheckpoint=false){
  if(phase==='loading'||phase==='celebrating')return;
  finale=-1;
  phase='loading';menu.hidden=true;sheet('回帆線','正在準備起跑區…');
  try{
   await map.ready(s);
   if(!fromCheckpoint)selectedStart=s;
   drive=newDrive(s);orbit.reset();
   weather.reset();tires.clear();dust.clear();traffic.reset(rain.checked);chase.reset();car.userData.motion.reset();camera.fov=53;camera.updateProjectionMatrix();
   phase='ready';menu.hidden=false;showGrid(true);
  }catch(e){phase='ready';menu.hidden=false;bootError(e)}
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
 },pauseMenu.refresh);
 go.onclick=restart;el('pause').onclick=pause;
 el('home-full').onclick=el('full').onclick=fullscreen;
 window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='KeyF')void fullscreen();
  if(e.code==='Escape'&&phase==='ready'&&grid.hidden&&!menu.hidden){showGrid(true);return;}
  if(e.code==='KeyR'&&(playing()||phase==='paused')){
   e.preventDefault();if(playing())pause();pauseMenu.restart();return;
  }
  if(e.code==='Escape'&&phase==='paused'){e.preventDefault();pauseMenu.handle('back');return;}
  if(e.code==='KeyP'||e.code==='Escape'&&!display.active&&playing()){e.preventDefault();pause()}
  if(e.code==='Enter'&&!playing()&&e.target===document.body){e.preventDefault();pause()}
 });
 input.onFocusLoss=()=>{if(playing()&&(!display.changingDisplay||document.hidden))pause();};
 function render(dt:number,ds:number){
  const {m,elapsed,split}=drive;
  const t=Math.max(0,finale),s=drive.s+59*(1-Math.exp(-t*m.speed/59));
  const p=sample(s),brake=input.pedal('brake',pad.braking);
  const lock=brakeSkid(m.speed,brake);
  // Apply the road frame outside body roll, including the shadow and contact patches.
  forward.set(Math.sin(p.h),0,-Math.cos(p.h));
  lean.setFromAxisAngle(forward,-Math.atan(p.bank));
  point(s,m.lateral,.05,car.position);
  const grade=roadGrade(s,m.lateral,p);
  car.rotation.set(-Math.atan(grade),Math.PI-p.h-m.heading-m.rotation,rivieraBodyRoll(-m.steering),'YXZ');
  car.quaternion.premultiply(lean);
  car.userData.motion.advance(ds,m.steering,dt,0,0,lock);car.userData.motion.render();
  const beam=lamps.update(car,s,rain.checked,true);car.userData.beam=beam;
  car.userData.brakeLights?.set(brake>.22);
  if(brake<=.22)car.userData.optionBLights.rear.emissiveIntensity=.035+.39*beam;
  point(s,m.lateral,.038,shadow.position);shadow.rotation.set(-Math.PI/2-Math.atan(grade),-p.h-m.heading-m.rotation,0,'YXZ');
  shadow.quaternion.premultiply(lean);
  chase.begin(s,m.lateral);
  const body=chase.step(m.speed,input.arcadeAxis,dt,playing());
  car.userData.applyChassisMotion(body.bodyY,body.bodyPitch);
  const rig=arcadeChase(m.speed,m.lateral,m.heading,m.rotation);
  camera.fov=followArcadeFov(camera.fov,rig.fov,dt);camera.updateProjectionMatrix();
  poseArcadeChase(rig,s,road,camera.position,aim,car.position,camera.fov,camera.aspect);
  if(playing())orbit.frame(camera.position,aim,car.position,camera.fov,camera.aspect);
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
  if(playing()){
   const h=p.h-orbit.angle;
   chase.apply(camera,aim,null,new T.Vector3(Math.cos(h),0,Math.sin(h)));
   camera.rotateZ(.20*Math.atan(p.bank)*Math.cos(orbit.angle));
  }
  const trail=driftTrailIntensity(m.rotation);
  const contacts=car.userData.wheelPivots.map((wheel:T.Object3D)=>{
   const v=wheel.getWorldPosition(new T.Vector3());
   const x=(v.x-p.x)*Math.cos(p.h)+(v.z-p.z)*Math.sin(p.h);
   const onRoad=Math.abs(x)<=lanes(s).edge||!dirt(s,Math.sign(x));
   v.y=p.y+.032+p.bank*x+grade*((v.x-p.x)*Math.sin(p.h)-(v.z-p.z)*Math.cos(p.h));
   const rear=wheel.position.z<0;
   return {rear,side:wheel.position.x<0?-1:1,name:(rear?'rear':'front')+'-wheel-'+(wheel.position.x<0?'-1':'1'),gap:0,surface:v.toArray(),onRoad};
  });
  tires.update(elapsed,m.speed,lock,contacts,1,trail,trail,lock);
  dust.update(elapsed,m.speed,0,contacts,1);
  panels.update(s);map.update(s,elapsed+t,rain.checked);
  const {sun,horizon}=ocean(camera,dt,s,rain.checked);
  weather.update(camera,s,elapsed+t,finale<0?m.speed:m.speed*Math.exp(-t*m.speed/59),rain.checked,contacts,sun,horizon);
  skyLife(s,elapsed);
  flags.update(camera,s,elapsed,drive.checkpoint,split,time(split));
  celebrate(camera,dt,finale,look.uniforms.dusk.value);
  if(!hudRoot.hidden){
   hud.update(m.speed*3.6,drive.gear);
   const name=places.find(a=>s>=a[0])![1];
   const message=drive.cooldown>.45?'碰撞':drive.gravel>.04?'砂土減速':'';
   if(place.textContent!==name)place.textContent=name;
   const next=targets.findIndex(gate=>gate.at>s);
   timer.updateTarget(targets,next<0?targets.length-1:next,s,drive.start);
   if(notice.textContent!==message)notice.textContent=message;
   const progress=km(drive.s)+' / 21.60 km';
   if(watch.textContent!==progress)watch.textContent=progress;
  }
  if(car.userData.seaBreeze){car.userData.seaBreeze(dt,playing()||finale>=0,drive,p.k,sample(Math.min(21600,s+m.speed*.48)).k,finale<0?m.speed:m.speed*Math.exp(-t*m.speed/59));car.userData.swallowLights?.();car.userData.coastLight(sun,liveSky(s,rain.checked),camera,p,grade,brake);}renderer.render(scene,camera);
 }
 function frame(now:number){if(heroSession.signal.aborted)return;
  const dt=Math.min(.12,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
  pad.poll(playing());
  const from=drive.s;
  if(playing()){
   orbit.update(pad.orbitAxis,pad.cameraResetHeld,dt);
   input.update(dt);
   const gas=input.pedal('gas',pad.throttle),brake=input.pedal('brake',pad.braking);
   for(let remain=dt;remain>.000001;remain-=1/120){
    const step=Math.min(1/120,remain);
    tick(drive,step,input.arcadeAxis,gas,brake);traffic.update(drive,step);
    if(drive.s===finish){
     phase='celebrating';finale=0;orbit.reset();el('hud').hidden=true;
     if(cheers.checked&&audio&&readStageSfxLevel()){
      const level=audio.createGain();level.gain.value=readStageSfxLevel();
      level.connect(audio.destination);finishApplause(audio,level);
     }
     break;
    }
   }
  }
  if(phase==='celebrating'){
   render(dt,drive.s-from+dt*drive.m.speed*Math.exp(-finale*drive.m.speed/59));
   finale+=dt;
   if(finale>=finaleDuration)result();
  }else if(playing()||phase==='ready'||drive.s!==from)render(dt,drive.s-from);
  requestAnimationFrame(frame);
 }
 el('build').textContent=badge();
 el('alternate').hidden=true;
 // A glimpse of the distant wet highway through the first clearing otherwise
 // compiles its full rain/reflection shader in the middle of the approach.
 const paving=scene.children.find(o=>o instanceof T.Mesh&&o.material===weather.mat);
 const coach=traffic.coachworkSample;
 await progress(80,'正在準備起跑區');
 await Promise.all([map.ready(selectedStart),paving&&renderer.compileAsync(paving,camera,scene),
  renderer.compileAsync(flags.group,camera,scene),
  coach&&renderer.compileAsync(coach,camera,scene)]);
 traffic.update(drive,0);
 sheet('回帆線','朝潮・暮燈　 /　全程 21.60 km　 /　44 彎');
 render(.016,0);
 await progress(94,'正在準備雨景與路面反光');
 await weather.warm(camera,selectedStart,coach);
 await ready();
 menu.hidden=false;showGrid(true);
 if(import.meta.env.PROD&&isSecureContext&&'serviceWorker' in navigator){void navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{updateViaCache:'none'}).catch(console.warn);}
 if(import.meta.env.DEV){
  Object.assign(window,{homewardReview:{
   cameraOrbit:()=>({angle:orbit.angle,eye:camera.position.toArray(),rotation:camera.quaternion.toArray(),car:car.position.toArray()}),
   state:()=>({phase,...drive,selectedStart,stream:map.inspect(),weather:weather.inspect(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
   async view(s:number){
    phase='loading';finale=-1;orbit.reset();await map.ready(s);drive=newDrive(s);
    weather.reset();traffic.reset(rain.checked);traffic.update(drive,0);chase.reset();tires.clear();dust.clear();
    showGrid(false);phase='paused';el('hud').hidden=false;el('sheet').hidden=true;
    render(.017,0);
   },
  }});
 }
 requestAnimationFrame(frame);
}
