import {GAME_VERSION} from '../build-info';
import {musicControls,musicKeys,musicSettings,type PauseAudio} from './pause-audio';
import style from './music-panel.css?inline';

export function mountMusicPanel(dock:HTMLElement,mix:PauseAudio,open:()=>void,back:()=>void){
 const trigger=document.createElement('button');
 trigger.id='tp-music-open';trigger.type='button';trigger.textContent='音樂調教';
 dock.querySelector('.tp-heading')!.append(trigger);
 trigger.onclick=open;
 const panel=document.createElement('section');
 panel.id='tp-music-lab';panel.hidden=true;
 panel.innerHTML=`<style>${style}</style>
  <div class="mp-head"><button data-do="back">返回</button><strong>暫停音樂 <small>v${GAME_VERSION}</small></strong>
   <button data-do="normal">正常音樂</button><button data-do="dim">暫停音樂</button></div>
  <div class="mp-controls">${musicKeys.map(key=>{
   const [name,,min,max,step]=musicControls[key];
   const range=key==='cutoff'?'min="0" max="1000" step="1"':`min="${min}" max="${max}" step="${step}"`;
   return `<label>${name}<output></output><input type="range" aria-label="${name}" ${range}></label>`;
  }).join('')}</div>
  <footer><button data-do="filter"></button><button data-do="reset">還原推薦值</button>
   <button data-do="copy">複製 JSON</button><button data-do="summary">截圖總覽</button></footer>`;
 dock.append(panel);
 const button=(id:string)=>panel.querySelector<HTMLButtonElement>('[data-do='+id+']')!;
 const rows=Array.from(panel.querySelectorAll('label'));
 const slider=(i:number)=>rows[i].querySelector('input')!;
 function paint(){
  const s=mix.settings;
  musicKeys.forEach((key,i)=>{
   const value=s[key],unit=musicControls[key][5],input=slider(i);
   input.valueAsNumber=key==='cutoff'?Math.log10(value/200)*500:value;
   const text=value+(unit==='%'?'':' ')+unit;
   rows[i].querySelector('output')!.textContent=text;
   input.setAttribute('aria-valuetext',text);
  });
  button('filter').textContent='低通 '+(s.lowpass?'開':'關');
  button('filter').setAttribute('aria-pressed',String(s.lowpass));
  button('normal').setAttribute('aria-pressed',String(mix.listening));
  button('dim').setAttribute('aria-pressed',String(!mix.listening));
  button('copy').textContent='複製 JSON';
 }
 musicKeys.forEach((key,i)=>{
  slider(i).oninput=()=>{
   const value=slider(i).valueAsNumber;
   mix.tune({...mix.settings,[key]:key==='cutoff'?Math.round(200*10**(value/500)):value});
   paint();
  };
 });
 button('back').onclick=back;
 button('normal').onclick=()=>{mix.compare(true);paint();};
 button('dim').onclick=()=>{mix.compare(false);paint();};
 button('filter').onclick=()=>{mix.tune({...mix.settings,lowpass:!mix.settings.lowpass});paint();};
 button('reset').onclick=()=>{mix.tune(musicSettings());mix.compare(false);paint();};
 button('copy').onclick=async()=>{
  const data=JSON.stringify({version:GAME_VERSION,...mix.settings},null,2);
  try{await navigator.clipboard.writeText(data);button('copy').textContent='已複製';}
  catch{window.prompt('請選取並複製設定',data);}
 };
 function summary(on:boolean){
  panel.classList.toggle('summary',on);
  button('summary').textContent=on?'調整數值':'截圖總覽';
 }
 button('summary').onclick=()=>summary(!panel.classList.contains('summary'));
 return (visible:boolean)=>{
  panel.hidden=!visible;
  mix.onInterrupted=visible?paint:undefined;
  document.getElementById('race-photo')?.toggleAttribute('data-music',visible);
  if(visible){mix.compare(false);summary(false);paint();button('back').focus();}
 };
}
