import {schoolDrive} from './town-drive';
import {junction,mouth,parking,start,stop,turnStart,worldPoint} from './town-road';
import {clearStreet,installStreet} from './town-street';
import type {Drive} from './drive';
import './town.css';

const el=(id:string)=>document.getElementById(id)!;
const remaining=(x:number)=>Math.ceil(Math.max(0,x)/5)*5+' m';
const set=(id:string,text:string)=>{const node=el(id);if(node.textContent!==text)node.textContent=text;};

export function townTrial(route:'straight'|'right'){
 const touring=new URLSearchParams(location.search).get('car')!=='swallow';
 const carName=touring?'小橘 SUN-062':'海燕 62';
 const branch=route==='right'?schoolDrive():undefined;
 const other=branch?'主線直行':'主線右轉';
 const title=branch?'主線右轉':'主線直行';
 const end=2100;
 const otherUrl='?town='+(branch?'straight':'right')+(touring?'':'&car=swallow');
 const switchTrip=()=>location.assign(otherUrl);
 function intro(join:HTMLButtonElement){
  document.documentElement.dataset.town=route;
  document.documentElement.dataset.townCar=touring?'mandarin':'swallow';
  document.title='回帆線 R0 ｜ '+title;
  set('build',touring?'回帆線 R0 · 小橘':'回帆線 R0 · 海燕 62');
  set('title',title);
  set('summary',branch?'從主線出發，校門前可在右車道黃框試停。\n金色護欄出現時減速，沿箭頭右轉入街。':'1.10 – 2.10 km\n沿主線全速通過，再回來換一條路。');
  join.textContent='進入試駕';
  const alt=el('alternate') as HTMLAnchorElement;
  alt.textContent=other;alt.href=otherUrl;
 }
 function mount(pick:HTMLSelectElement){
  document.title='回帆線 R0 ｜ '+title;
  pick.add(new Option(title+'　1.10 km',String(start)));
  if(branch)pick.add(new Option('只練轉角　1.64 km','1640'));
  el('homeward-timer').hidden=true;
  set('trial-toggle','試駕路線');
  const button=document.createElement('button');
  button.type='button';button.id='town-next';button.textContent=other;
  button.onclick=switchTrip;
  el('trial-actions').append(button);
  const cue=document.createElement('output');
  cue.id='town-cue';el('hud').append(cue);
 }
 function hud({s}:Drive,place:string,notice:string){
  let cue='',name=place;
  if(!branch)cue='直行　'+remaining(end-s);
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
  const mark=d.start>stop?'轉角試駕':branch.parked?'校外已試停':'略過校外試停';
  const outcome=d.m.speed>0?'駛入街區':branch.atKerb?'街口靠停':'停在黃框外';
  return [outcome,mark+'　·　入街 '+Math.round(branch.intoStreet)+' m'];
 }
 return {branch,start,title,touring,carName,intro,mount,hud,result,
  prepare:branch?clearStreet:undefined,install:branch?installStreet:undefined,
  opening:branch?{from:turnStart-2,to:junction}:undefined,
  required:branch?worldPoint(parking,0):undefined,
  finished:(d:Drive)=>branch?branch.finished:d.s>=end,
 };
}
