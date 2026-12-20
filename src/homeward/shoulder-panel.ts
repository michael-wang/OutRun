import {GAME_VERSION} from '../build-info';
import {audio,controls,keys,physics,preset,readSetup,saveSetup,setup,soundKeys,validate,visual,
 type Key,type Setup,type SoundKey} from './shoulder-settings';
import {materialNames} from './shoulder-zones';
import {shoulderPoints as points} from './practice-points';
import type {Contact} from './shoulder';
import type {Drive} from './drive';
import './shoulder-panel.css';

const sections=[physics,visual,audio],labels=['物理','粒子','音效','截圖總覽'];
const channel=(key:Key)=>soundKeys.find(k=>k+'Vol'===key);
const off=(k:Key)=>setup.mute.includes(channel(k) as SoundKey);
function display(k:Key){
 const [,,,,step,unit]=controls[k];
 const value=setup[k];
 return (step<1||value%1?value.toFixed(2):String(value))+' '+unit;
}
function same(a:Setup,b:Setup){return a.legacy===b.legacy&&keys.every(k=>a[k]===b[k])&&
 soundKeys.every(k=>a.mute.includes(k)===b.mute.includes(k));}

export function shoulderPanel(pick:HTMLSelectElement,restart:()=>void,resume:()=>void,station:()=>number){
 const entry=document.createElement('button');
 entry.textContent='路肩調教';entry.id='shoulder-open';entry.type='button';
 document.querySelector('#trip-pause-dock .tp-heading')!.append(entry);
 const panel=document.createElement('dialog'),hud=document.createElement('div');
 hud.id='shoulder-hud';hud.hidden=true;
 panel.id='shoulder-panel';panel.setAttribute('aria-label','路肩調教');
 document.body.append(hud,panel);
 panel.innerHTML=`<header>
  <strong>路肩調教 <small>v${GAME_VERSION}</small></strong>
  <nav>${labels.map((l,i)=>`<button data-tab="${i}">${l}</button>`).join('')}</nav>
  <button id="sh-continue">繼續試駕</button></header>
  <div class="sh-trip"><button id="sh-prev" aria-label="上一個測試點">◀</button>
   <select aria-label="路肩測試點" id="sh-at"></select><button id="sh-next" aria-label="下一個測試點">▶</button>
   <button id="sh-retry">重跑</button><button id="sh-hud">診斷</button>
  </div>
  <section></section>
  <footer><button id="sh-legacy">原版</button><button id="sh-new">推薦</button>
   ${['A','B'].map(slot=>`<div><button id="sh-save${slot}">存入 ${slot}</button><button id="sh-use${slot}">套用 ${slot}</button></div>`).join('')}
   <button id="sh-copy">複製 JSON</button><button id="sh-close">返回</button>
  </footer><output role="status" hidden></output>`;
 const find=(s:string)=>panel.querySelector<HTMLElement>(s)!;
 const body=find('section'),notice=find('output'),select=find('select') as HTMLSelectElement;
 const slots=[readSetup('A'),readSetup('B')];
 let tab=0,timer=0,last=0,frames=0,diagnostics=false;
 const selected=(id:string,on:boolean)=>find(id).setAttribute('aria-pressed',String(on));
 function message(text:string){
  notice.textContent=text;notice.hidden=false;
  clearTimeout(timer);timer=window.setTimeout(()=>notice.hidden=true,1900);
 }
 for(const p of points)select.add(new Option(p.name+'　'+(p.target/1000).toFixed(2)+' km　起跑 '+(p.at/1000).toFixed(2)+' km',String(p.at)));
 function jump(step:number){
  const point=points[(select.selectedIndex+step+points.length)%points.length];
  pick.value=String(point.at);panel.close();restart();
 }
 find('#sh-prev').onclick=()=>jump(-1);find('#sh-next').onclick=()=>jump(1);
 find('#sh-retry').onclick=()=>jump(0);select.onchange=()=>jump(0);
 find('#sh-close').onclick=()=>panel.close();
 find('#sh-continue').onclick=()=>{panel.close();resume();};
 find('#sh-hud').onclick=()=>{diagnostics=!diagnostics;selected('#sh-hud',diagnostics);};
 panel.onkeydown=e=>{e.stopPropagation();};
 function refresh(){
  selected('#sh-legacy',setup.legacy);selected('#sh-new',same(setup,preset()));
  for(const [i,slot] of ['A','B'].entries()){
   const id='#sh-use'+slot,saved=slots[i];
   (find(id) as HTMLButtonElement).disabled=!saved;
   selected(id,!!saved&&same(setup,saved));
  }
  for(const input of Array.from(body.querySelectorAll<HTMLInputElement>('input'))){
   const k=input.name as Key;
   input.value=String(setup[k]);
   const row=input.parentElement!;
   row.querySelector('b')!.textContent=display(k);
   const mute=row.querySelector('button');
   if(mute){
    mute.textContent=off(k)?'關':'開';mute.setAttribute('aria-pressed',String(!off(k)));
   }
  }
 }
 function apply(p:Setup,reset=true){
  Object.assign(setup,p);
  if(!saveSetup())message('儲存空間無法使用，本次仍可試駕');
  if(reset)render();else refresh();
 }
 function render(){
  notice.hidden=true;
  const summary=tab===3;
  panel.classList.toggle('sh-overview',summary);
  for(let i=0;i<4;i++)selected('[data-tab="'+i+'"]',tab===i);
  const names=Object.keys(sections[tab]??{}) as Key[];
  if(summary){
   body.innerHTML=sections.map((group,i)=>`<div><h3>${labels[i]} · ${setup.legacy?'原版':same(setup,preset())?'推薦':'自訂'}</h3>${
    (Object.keys(group) as Key[]).map(k=>`<div>${controls[k][0]}<b>${setup.legacy&&i>0?'原版引擎':
     (channel(k)?off(k)?'關　':'開　':'')+display(k)}</b></div>`).join('')}</div>`).join('');
  }else if(setup.legacy){
   body.innerHTML=`<article><strong>原版 · v0.12.54</strong>
    <p>沿用舊阻力、轉向、胎塵與聲音。保留新路肩地形。<br>原版前輪轉向項 70.36%，甩尾與阻力連動。</p>
    <button>以原版阻力開始自訂</button></article>`;
   find('article button').onclick=()=>apply({...preset(),soil:100,grass:100,gravel:100,mud:100,sand:100,steer:70,inward:70,onset:0,full:1.7,recovery:0});
  }else{
   body.innerHTML=names.map(k=>{
    const [label,,min,max,step,,tip]=controls[k];
    return `<div class="sh-control"><label for="sh-${k}">${label}</label><b></b>
     ${channel(k)?`<button aria-label="${label}音效"></button>`:''}
     <input id="sh-${k}" name="${k}" type="range" min="${min}" max="${max}" step="${step}">
     ${tip?`<small>${tip}</small>`:''}</div>`;
   }).join('');
   for(const input of Array.from(body.querySelectorAll<HTMLInputElement>('input'))){
    const key=input.name as Key,track=channel(key);
    input.oninput=()=>apply(validate({...setup,[key]:Number(input.value)},key),false);
    if(track)input.parentElement!.querySelector('button')!.onclick=()=>apply(validate({...setup,
     mute:off(key)?setup.mute.filter(k=>k!==track):[...setup.mute,track]}),false);
   }
  }
  body.scrollTop=0;refresh();
 }
 for(let i=0;i<4;i++)find('[data-tab="'+i+'"]').onclick=()=>{tab=i;render();};
 find('#sh-legacy').onclick=()=>apply(preset(true));
 find('#sh-new').onclick=()=>apply(preset());
 for(const [i,slot] of ['A','B'].entries()){
  find('#sh-save'+slot).onclick=()=>{
   slots[i]=validate(setup);message(saveSetup(slot)?'已存入 '+slot:'僅本次存入 '+slot);refresh();
  };
  find('#sh-use'+slot).onclick=()=>{const saved=slots[i];if(saved)apply(saved);};
 }
 find('#sh-copy').onclick=async()=>{
  const json=JSON.stringify({version:GAME_VERSION,schema:1,...setup,
   units:Object.fromEntries(keys.map(k=>[k,controls[k][5]]))},null,2);
  try{await navigator.clipboard.writeText(json);message('已複製完整設定');}
  catch{
   const box=document.createElement('textarea');box.value=json;box.readOnly=true;
   panel.append(box);box.select();
   if(document.execCommand('copy')){box.remove();message('已複製完整設定');}
   else{box.onblur=()=>box.remove();message('請長按選取文字複製');}
  }
 };
 entry.onclick=()=>{
  if(tab===3)tab=0;
  const exact=points.findIndex(pt=>pt.at===Number(pick.value)),s=station();
  select.selectedIndex=exact>=0?exact:points.reduce((best,pt,i)=>
   Math.abs(pt.target-s)<Math.abs(points[best].target-s)?i:best,0);
  notice.hidden=true;selected('#sh-hud',diagnostics);
  render();panel.showModal();
 };
 function update(d:Drive,contacts:Contact[],playing:boolean){
  if(!playing||!diagnostics){hud.hidden=true;return;}
  const now=performance.now();frames++;
  if(now-last<200)return;
  const fps=Math.round(frames*1000/(now-last)),v=d.verge;
  const wheel=(rear:boolean,left:boolean)=>{
   const w=contacts.find(c=>c.rear===rear&&(c.side>0)===left);
   return w?materialNames[w.kind]:'—';
  };
  hud.textContent=Math.round(d.m.speed*3.6)+' km/h   '+fps+' FPS\n左前 '+wheel(false,true)+'　右前 '+wheel(false,false)+
   '\n左後 '+wheel(true,true)+'　右後 '+wheel(true,false)+'\n越線 '+v.depth.toFixed(2)+' m　阻力 '+v.drag.toFixed(1)+
   ' m/s²\n'+(setup.legacy?'前輪':'轉向')+Math.round(v.authority*100)+'%　回路 '+(v.load&&v.inward>.05&&setup.inward>setup.steer?'開':'—');
  last=now;frames=0;hud.hidden=false;
 }
 return {update,hide(){hud.hidden=true;if(panel.open)panel.close();last=performance.now();frames=0;},
  modal(action:string){if(!panel.open)return false;if(action==='back')panel.close();return true;}};
}
