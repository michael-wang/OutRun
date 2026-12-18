import {touring} from '../touring';
import {formatRaceTime} from '../race-hud';

export const raceResultMarkup=`<aside id="race-standings" aria-label="賽事結果" hidden>
  <div class="result-eyebrow" lang="en">OUTRUN · RESULTS</div>
  <div class="result-heading"><h2 id="race-standings-title">賽事結果</h2><strong id="result-time"></strong></div>
  <div class="result-columns" id="result-history-heading">以往最快紀錄</div>
  <ol id="race-standings-list"></ol>
  <div class="result-actions"><button id="result-replay" type="button">重玩</button><button id="result-menu" type="button">回到主選單</button></div>
</aside>`;

export function bindRaceResult(root:ParentNode){
 const element=root.querySelector<HTMLElement>('#race-standings')!;
 const title=element.querySelector<HTMLElement>('#race-standings-title')!;
 const time=element.querySelector<HTMLElement>('#result-time')!;
 const heading=element.querySelector<HTMLElement>('#result-history-heading')!;
 const list=element.querySelector<HTMLOListElement>('#race-standings-list')!;
 const replay=element.querySelector<HTMLButtonElement>('#result-replay')!;
 const menu=element.querySelector<HTMLButtonElement>('#result-menu')!;
 return {element,replay,menu,hide(){element.hidden=true;},show({stage,finishTime,previous=[],remaining=0}:{
  stage:string;finishTime:number|null;previous?:readonly number[];remaining?:number;
 }){
  const finished=finishTime!==null;
  element.dataset.result=finished?'finish':'timeout';
  title.textContent=finished?stage+(touring?'漫遊完成':'完賽'):'時間到';
  time.textContent=finished?formatRaceTime(finishTime):'TIME UP';
  heading.textContent=touring?'小橘　SUN-062　／　觀光模式':finished?'以往最快紀錄':'距離下一站還有 '+Math.max(0,Math.ceil(remaining))+' m';
  list.replaceChildren();
  if(finished&&!touring){
   const labels=previous.length?previous.map(formatRaceTime):['尚無先前紀錄'];
   labels.forEach((label,index)=>{
    const row=document.createElement('li'),rank=document.createElement('b'),record=document.createElement('time');
    rank.textContent=previous.length?String(index+1).padStart(2,'0'):'';
    record.textContent=label;row.append(rank,record);list.append(row);
   });
  }
  element.hidden=false;
 }};
}
