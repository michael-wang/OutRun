import {schoolDrive} from './town-drive';
import {junction,mouth,parking,start,stop,worldPoint} from './town-road';
import {clearStreet,installStreet} from './town-street';
import type {Drive} from './drive';
import './town.css';

const el=(id:string)=>document.getElementById(id)!;
const remaining=(x:number)=>Math.ceil(Math.max(0,x)/5)*5+' m';
const set=(id:string,text:string)=>{const node=el(id);if(node.textContent!==text)node.textContent=text;};

export function townTrial(route:'straight'|'right'){
 const branch=route==='right'?schoolDrive():undefined;
 const other=branch?'主線直行':'學區右轉';
 const title=branch?'學區右轉':'主線直行';
 const end=2100;
 const switchTrip=()=>location.assign('?town='+(branch?'straight':'right'));
 function intro(join:HTMLButtonElement){
  document.documentElement.dataset.town=route;
  document.title='回帆線 R0 ｜ '+title;
  set('build','回帆線　R0 ／ H1');
  set('title',title);
  set('summary',branch?'從慢車道出發，在校門前的黃框試停。\n再起步，下一個號誌右轉，進街後靠邊停。':'海燕 62　／　1.10 – 2.10 km\n沿主線全速通過，再回來換一條路。');
  join.textContent='進入試駕';
  const alt=el('alternate') as HTMLAnchorElement;
  alt.textContent=other;alt.href=branch?'?town=straight':'?town=right';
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
  else if(branch.intoStreet>0){
   name='海風國小・內街';
   const to=parking-mouth-branch.intoStreet;
   cue=to>10?'靠停　'+remaining(to):'靠邊停車';
  }else{
   name='海風國小・慢車道';
   if(s<stop-12)cue='校外試停　'+remaining(stop-s);
   else if(s<=stop+12)cue=branch.parked?'停穩了　再踩油門':'試停';
   else if(s<junction-16)cue='路口右轉　'+remaining(junction-s);
   else cue='右轉入街';
  }
  set('place',name);set('notice',notice);
  set('town-cue',cue);
 }
 function result(d:Drive){
  if(!branch)return ['直行完成','再從慢車道出發，試試另一條路。'];
  if(branch.missed)return ['錯過路口','可選「只練轉角」，從上一段街屋重跑。'];
  const mark=d.start>stop?'轉角試駕':branch.parked?'校外已試停':'略過校外試停';
  return [d.m.speed===0?'停在街口':'駛入街區',mark+'　·　入街 '+Math.round(branch.intoStreet)+' m'];
 }
 return {branch,start,title,intro,mount,hud,result,
  prepare:branch?clearStreet:undefined,install:branch?installStreet:undefined,
  required:branch?worldPoint(parking,0):undefined,
  finished:(d:Drive)=>branch?branch.finished:d.s>=end,
 };
}
