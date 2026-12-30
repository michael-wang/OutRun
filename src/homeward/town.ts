import {schoolDrive} from './town-drive';
import {chevronWidth,chevronHeight,drawTargetChevrons} from '../arcade/target-chevrons';
import {Vector3,type Camera} from 'three';
import {point} from './route';
import {junction,mouth,parking,start,stop,turnStart,worldPoint} from './town-road';
import {clearStreet,installStreet} from './town-street';
import {selectCoach} from '../player-footprint';
import {teamCoach} from './family-wagon';
import {ballTeam,stopView} from './practice-coach';
import {clearPractice,installPractice} from './practice-street';
import {atDrop,corners,drop,dropSpan,dropX,parkApproach,parkEnd,practicePoint,pickupHalf,pickupSpan,pickupX} from './practice-road';
import {team} from './practice-trip';
import {streetVehicles} from './practice-traffic';
import {practiceFoley} from './practice-foley';
import {practiceMusic} from './practice-music';
import {uncleStage} from './uncle-stage';
import type {Drive} from './drive';
import './town.css';

const el=(id:string)=>document.getElementById(id)!;
const remaining=(x:number)=>Math.ceil(Math.max(0,x)/5)*5+' m';
const set=(id:string,text:string)=>{const node=el(id);if(node.textContent!==text)node.textContent=text;};

export function townTrial(route:'straight'|'right'|'practice',fromMenu=false){
 const practice=route==='practice';
 const story=import.meta.env.DEV&&!fromMenu&&practice&&new URLSearchParams(location.search).get('event')==='uncle';
 const park=import.meta.env.DEV&&!fromMenu&&practice&&!story&&new URLSearchParams(location.search).get('stop')==='park';
 const touring=practice||new URLSearchParams(location.search).get('car')!=='swallow';
 selectCoach(practice);
 const bus=practice?teamCoach():undefined;
 const carName=bus?'海風號・復古九人座':touring?'小橘 SUN-062':'海燕 62';
 const branch=route!=='straight'?schoolDrive(practice,story):undefined;
 const other=story?'一般接送':bus?'小橘右轉':branch?'主線直行':'主線右轉';
 const title=story?'阿北，你的機車咧？':bus?'少棒接送':branch?'主線右轉':'主線直行';
 const end=2100;
 const otherUrl=story?'?town=practice':'?town='+(branch&&!bus?'straight':'right')+(touring?'':'&car=swallow');
 const switchTrip=()=>location.assign(otherUrl);
 document.documentElement.dataset.town=route;
 document.documentElement.dataset.townCar=bus?'classic':touring?'mandarin':'swallow';
 if(bus)document.documentElement.dataset.episode='uncle';
 function intro(join:HTMLButtonElement){
  document.title='回帆線 R0 ｜ '+title;
  set('build',touring?'回帆線 R0 · 小橘':'回帆線 R0 · 海燕 62');
  set('title',title);
  set('summary',branch?'從主線出發，校門前可在右車道黃框試停。\n金色護欄出現時減速，沿箭頭右轉入街。':'1.10 – 2.10 km\n沿主線全速通過，再回來換一條路。');
  join.textContent='進入試駕';
  const alt=el('alternate') as HTMLAnchorElement;
  alt.textContent=other;alt.href=otherUrl;
  if(bus){
   document.title='回帆線 R1 ｜ '+title;
   set('build','回帆線 R1 · 復古九人座');
   set('summary','天橋後靠右停進黃框，接 '+team+' 位小球員。\n沿金色護欄右轉，穿過住宅街去練球。');
   join.textContent='開海風號出發';
   if(park)set('summary','八位小球員都在車上。\n過彎後靠右停進黃框，送孩子到球場。');
   if(story){
    set('build','少棒接送　／　復古九人座');
    set('summary',team+' 位小球員都上車了。\n從文具店街出發，沿中線直行。');
   }
  }
 }
 const target=new Vector3();
 let plaque:HTMLElement|undefined;
 function mount(pick:HTMLSelectElement){
  document.title=(fromMenu?'回帆線 ｜ ':bus?'回帆線 R1 ｜ ':'回帆線 R0 ｜ ')+title;
  if(bus){
   if(story)pick.add(new Option('文具店街　隊員已上車',String(junction)));
   pick.add(new Option('全程　海風國小 → 球場',String(start)));
   pick.add(new Option('從天橋前接人','1370'));
   if(!story)pick.add(new Option('只練球場進站',String(junction)));
  }else{
   pick.add(new Option(title+'　1.10 km',String(start)));
   if(branch)pick.add(new Option('只練轉角　1.64 km','1640'));
  }
  el('homeward-timer').hidden=true;
  set('trial-toggle',fromMenu?'接送路線':'試駕路線');
  if(!fromMenu){
   const button=document.createElement('button');
   button.type='button';button.id='town-next';button.textContent=other;
   button.onclick=switchTrip;
   el('trial-actions').append(button);
  }
  const cue=document.createElement('output');
  cue.id='town-cue';el('hud').append(cue);
  if(bus){
   plaque=document.createElement('div');
   plaque.id='pickup-flag';plaque.hidden=true;
   plaque.innerHTML='<b><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff9de"/><path fill="none" stroke="#bd3125" stroke-width="2" stroke-dasharray="2 1" d="M5 4Q14 12 5 20M19 4Q10 12 19 20"/></svg><span>少棒上車</span></b>';
   const pointer=document.createElement('canvas');
   pointer.width=chevronWidth;pointer.height=chevronHeight;
   pointer.setAttribute('aria-hidden','true');
   drawTargetChevrons(pointer.getContext('2d')!,chevronWidth/2,0);
   plaque.append(pointer);
   el('hud').append(plaque);
  }
 }
 function markStop(camera:Camera,left:number,inside:boolean,field=false){
  if(!plaque)return;
  if(left>240||left< -(field?dropSpan:pickupSpan)){plaque.hidden=true;return;}
  // Aim at the far edge as the nose enters. Looking behind the car
  // must never project the label onto the other side of the street.
  camera.updateMatrixWorld();
  const lift=.52+Math.max(0,18-left)*.075;
  if(field)practicePoint(parkEnd,dropX,target).y+=lift;
  else point(stop+pickupSpan,pickupX,lift,target);
  target.project(camera);
  plaque.hidden=Math.abs(target.z)>1||Math.abs(target.x)>.95||Math.abs(target.y)>.96;
  if(plaque.hidden)return;
  const label=plaque.querySelector('span')!,text=field?'少棒下車':'少棒上車';
  if(label.textContent!==text)label.textContent=text;
  if(plaque.classList.contains('inside')!==inside){
   plaque.classList.toggle('inside',inside);
   const c=plaque.querySelector('canvas')!.getContext('2d')!;
   c.clearRect(0,0,chevronWidth,chevronHeight);
   drawTargetChevrons(c,chevronWidth/2,0,inside);
  }
  plaque.style.left=((1+target.x)*50).toFixed(2)+'%';
  plaque.style.top=((1-target.y)*50).toFixed(2)+'%';
 }
 function hud({s,m}:Drive,place:string,notice:string,camera:Camera){
  let cue='',name=place;
  if(branch?.trip){
   const {phase,riders,beat}=branch.trip.read();
   const mode=phase==='boarding'?'board':phase==='unloading'||phase==='arrived'?riders?'door':'team':'';
   const hud=el('hud');if(hud.dataset.stop!==mode)hud.dataset.stop=mode;
   const q=branch.streetCar,t=q?.t??s-turnStart;
   if(phase==='aboard'&&q&&t>=parkApproach)markStop(camera,drop-t,atDrop(t,q.x),true);
   else if(phase!=='pickup'&&plaque)plaque.hidden=true;
   const brakeAt=m.speed*m.speed/34+.55*m.speed+4;
   const corner=corners.find(c=>c.to>t&&c.from<drop);
   name=t<50?'海風國小':t<280?'文具店街':t<788?'榕樹巷':t<1690?'山腳路':'海風球場';
   if(phase==='pickup'){
    const left=stop-s;
    const aligned=Math.abs(m.lateral-pickupX)<=pickupHalf;
    markStop(camera,left,left<=pickupSpan&&aligned);
    cue=left>Math.max(30,brakeAt)?'靠右接人　'+remaining(left):left>pickupSpan?'準備煞車　'+remaining(left):
     aligned?'煞停接人':m.lateral<pickupX?'靠右進黃框 →':'← 靠左進黃框';
   }else if(phase==='boarding')cue='上車中　'+riders+' / '+team;
   else if(phase==='unloading')cue=riders?'下車中　'+(team-riders)+' / '+team:beat==='alight'?'全員到齊':'';
   else if(t< -160)cue='全員到齊　前方右轉';
   else if(t<52)cue=t< -20?'減速右轉　'+remaining(-t):'右轉入街　↱';
   else if(t>=1610&&t<1760&&q&&q.x< -4)cue='前方縮減車道　靠右 →';
   else if(corner&&corner.from-t<(Math.abs(corner.k)>.01?160:95)){
    const turn=corner.k>0?'右彎 ↱':'左彎 ↰';
    cue=(corner.from>t&&Math.abs(corner.k)>.01?'減速':'')+turn+(corner.from>t?'　'+remaining(corner.from-t):'');
   }else if(t<parkApproach)cue='球場　'+remaining(drop-t);
   else if(t<drop-dropSpan)cue=(drop-t>brakeAt?'靠右下車':'準備煞車')+'　'+remaining(drop-t);
   else if(q)cue=atDrop(t,q.x)?'煞停下車':q.x<dropX?'靠右進黃框 →':'← 靠左進黃框';
  }else if(!branch)cue='直行　'+remaining(end-s);
  else if(branch.inStreet){
   name='海風國小・內街';
   const to=parking-mouth-branch.intoStreet;
   cue=to>10?'靠停　'+remaining(to):'靠邊停車';
  }else{
   name='海風國小・主線';
   if(s<stop-12)cue='校外試停　'+remaining(stop-s);
   else if(s<=stop+12)cue=branch.parked?'停穩了　再踩油門':'試停';
   else if(s<turnStart-10)cue='右彎　'+remaining(turnStart-s);
   else cue='右轉入街　↱';
  }
  set('place',name);set('notice',notice);
  set('town-cue',cue);
 }
 function result(d:Drive){
  if(!branch)return ['直行完成','從同一個起點出發，試試在學校後右轉。'];
  if(branch.trip){
   const pick=el('startAt') as HTMLSelectElement;
   const {phase}=branch.trip.read();
   if(phase==='missed-school'){
    pick.value='1370';return ['錯過校門','從天橋前再來一次，靠右停進黃框，等孩子上車。'];
   }
   if(phase==='missed-park'){
    pick.value=String(junction);return ['錯過球場站',story?'回到文具店街，再送大家一趟。':'從最後一彎前再試，停在右邊的黃框內。'];
   }
   const length=(branch.inspect().distance/1000).toFixed(2);
   pick.value=String(story||park?junction:start);
   return [d.start===junction&&!story?'進站練習完成':'趕上練球了！',team+' 位小球員都下車了　·　行駛 '+length+' km'];
  }
  const mark=d.start>stop?'轉角試駕':branch.parked?'校外已試停':'略過校外試停';
  const outcome=d.m.speed>0?'駛入街區':branch.atKerb?'街口靠停':'停在黃框外';
  return [outcome,mark+'　·　入街 '+Math.round(branch.intoStreet)+' m'];
 }
 let lots:ReturnType<typeof clearPractice>=[];
 function prepare(data:Parameters<typeof clearStreet>[0]){
  if(branch)clearStreet(data);
  if(bus)lots=clearPractice(data);
 }
 function install(scene:Parameters<typeof installStreet>[0],mat:Parameters<typeof installStreet>[1],farmModel:Parameters<typeof installPractice>[2]){
  if(branch)installStreet(scene,mat,practice);
  if(bus&&branch?.trip){
   installPractice(scene,mat,farmModel,lots);
   return ballTeam(scene,branch,bus);
  }
 }
 return {branch,start:story||park?junction:start,title,touring,carName,intro,mount,hud,result,bus,prepare,install,
  episode(scene:Parameters<typeof uncleStage>[0],signal:AbortSignal,context:()=>AudioContext|undefined){
   const trip=branch?.trip;
   if(!bus||!branch?.residents||!trip)return;
   const street=uncleStage(scene,bus.coach,branch.residents.chase,signal);
   const music=practiceMusic(trip,signal,context);
   let foley:ReturnType<typeof practiceFoley>|undefined;
   return {...street,music,
    attach(ctx:AudioContext,output:AudioNode){
     street.attach(ctx,output);foley??=practiceFoley(ctx,output,signal);
    },
    update(playing:boolean,audible:boolean,riderYell:boolean){
     // A late rider still belongs to the traffic simulation. When the
     // team takes the stage, release the mirror, voice and caption.
     const {phase,seconds}=trip.read();
     const gate=playing&&phase==='unloading'?seconds-trip.cues.salute:undefined;
     if(playing)foley?.update(trip);
     const speaking=street.update(playing&&!trip.filming,gate);
     if(playing)music.update(audible&&(speaking||riderYell),branch.streetCar?.t??0);
    },
    pause(){foley?.stop();street.pause();music.pauseScene();},
    cut(){foley?.stop();street.cut();},
   };
  },
  vehicles:(traffic:Parameters<typeof streetVehicles>[1])=>branch?.residents&&streetVehicles(branch.residents,traffic),
  frameStop:(d:Drive,eye:Vector3,aim:Vector3,aspect:number)=>{
   if(branch?.trip)stopView(d,branch,eye,aim,aspect);
  },
  opening:branch?{from:turnStart-2,to:junction}:undefined,
  required:bus?practicePoint(1580,0):branch?worldPoint(parking,0):undefined,
  finished:(d:Drive)=>branch?branch.finished:d.s>=end,
 };
}
