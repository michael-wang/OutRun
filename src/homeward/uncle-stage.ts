import {MathUtils,PerspectiveCamera,Vector3,Vector4,type WebGLRenderer,type Scene,type Object3D} from 'three';
import {practicePoint} from './practice-road';
import {shuttle} from '../player-footprint';
import {uncleRig} from './uncle-rig';
import {getUp,lookBack,winded,uncle,type UncleChase} from './uncle-chase';
import {streetVoices,subtitle} from './uncle-lines';
import {teamLines} from './team-cheers';

const {smoothstep:step,lerp}=MathUtils;

export function uncleStage(scene:Scene,coach:Object3D,c:UncleChase,signal:AbortSignal){
 const actor=uncleRig(scene,uncle.paint);
 const camera=new PerspectiveCamera(29,2.88,.1,10500);
 const focus=new Vector3(),viewport=new Vector4(),scissor=new Vector4();
 const hud=document.getElementById('hud')!;
 const frame=document.createElement('div'),line=document.createElement('div');
 const label=document.createElement('b'),words=document.createElement('span');
 frame.id='coach-mirror';line.id='coach-line';
 line.append(label,words);hud.append(frame,line);
 frame.hidden=line.hidden=true;
 let voices:ReturnType<typeof streetVoices>|undefined;
 let active=false;
 let current:UncleChase['fall'];
 function attach(ctx:AudioContext,bus:AudioNode){
  voices??=streetVoices(ctx,bus,signal);
 }
 function display(on:boolean){
  if(active===on)return;
  active=on;frame.hidden=!on;hud.classList.toggle('watching',on);
  if(!on){line.hidden=true;voices?.stop();}
 }
 function cut(){
  display(false);actor.hide();voices?.reset();
  line.hidden=true;label.textContent=words.textContent='';
 }
 signal.addEventListener('abort',()=>{cut();line.remove();frame.remove();},{once:true});

 function update(playing:boolean,saluteTime?:number){
  if(c.fall!==current){cut();current=c.fall;}
  actor.pose(c);
  display(playing&&c.mirror&&c.age>.55);
  if(!active&&saluteTime===undefined){
   if(!line.hidden)line.hidden=true;
   voices?.stop();
   return false;
  }
  voices?.tick(c,saluteTime);
  const cue=subtitle(saluteTime??c.age,saluteTime!==undefined);
  if(cue){
   const [,,who,text]=cue;
   if(words.textContent!==text){
    label.textContent=who;words.textContent=text;
    line.dataset.who=who;
   }
   if(line.hidden)line.hidden=false;
  }else if(!line.hidden)line.hidden=true;
  const {at,span}=teamLines.salute;
  return active||saluteTime!==undefined&&saluteTime>at-.4&&saluteTime<at+span&&!!voices?.hasSalute();
 }

 // A second perspective on the same street. A tight rear lens follows
 // the subject around a bend rather than looking through the houses.
 // When he reaches the window, pull outside the driver-side mirror.
 function draw(renderer:WebGLRenderer,warm=false){
  if(!active&&!warm)return;
  const t=c.age;
  const door=(1-step(c.gap,-1.2,4))*step(t,getUp,3.2);
  const grounded=step(t,.62,1.1),up=step(t,getUp,getUp+.46);
  const end=step(t,winded-.2,lookBack+.1);
  const far=step(c.gap,27,190)*(1-end);
  const reach=lerp(5.55,4.24,door)+6*far;
  // On a short stop the rider may round the nose from the passenger
  // side. Follow that arc without looking through the cabin.
  const flank=2*step(c.dx,-1.45,1.45)-1;
  const side=lerp(.1,1.65*flank,door);
  const eyeX=c.x+side;
  const station=warm?235:c.s;
  practicePoint(station+reach,eyeX,camera.position);
  camera.position.y+=2.27+.58*(1-up)+.75*far;
  practicePoint(station,c.x-.34*door*flank,focus);
  focus.y+=lerp(1.77,.52,grounded)+.52*up;
  camera.lookAt(focus);
  const w=Math.round(Math.min(innerWidth*.375,innerHeight*.71,630));
  const h=Math.round(w/2.8);
  const x=Math.round((innerWidth-w)/2),top=Math.round(Math.min(17,innerHeight*.026));
  const rect=x+'px '+top+'px '+w+'px '+h+'px';
  if(frame.dataset.rect!==rect){
   frame.dataset.rect=rect;
   Object.assign(frame.style,{width:w+'px',height:h+'px',left:x+'px',top:top+'px'});
  }
  camera.aspect=w/h;
  camera.fov=lerp(43,25.3,grounded)+far*14.5+door*3;
  camera.updateProjectionMatrix();
  const test=renderer.getScissorTest(),visible=coach.visible;
  renderer.getViewport(viewport);renderer.getScissor(scissor);
  // Omit the bus when the sight line is still inside its bodywork.
  coach.visible=visible&&(c.gap< -shuttle.halfZ-.15||Math.abs(c.dx)>1.55&&c.gap<8);
  const y=innerHeight-h-top;
  try{
   renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);
   renderer.setScissorTest(true);renderer.render(scene,camera);
  }finally{
   renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(test);
   coach.visible=visible;
  }
 }

 return {attach,update,draw,cut,pause:()=>voices?.stop(),
  inspect:()=>({...c.read(),active,line:line.hidden?'':words.textContent,audio:voices?.inspect()})};
}
