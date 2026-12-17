import {landscapeControl} from './immersive';
import {takeMenuHandoff} from './pad-menu-navigation';
import { GamepadInput, type PadAction } from './gamepad';
import { InputLatch } from './input';
import { renderMiniatures } from './racing-miniatures';
import { stages, type RacingStage } from './racing-stages';

export async function mountMenu(enter: (stage:RacingStage) => void, waitForEntry: () => Promise<void>, selectedStage?:string) {
  const menu=document.createElement('main');
  menu.id='racing-menu';
  menu.innerHTML=`
    <div class="stage-scenery" aria-hidden="true">${stages.map((s,i)=>
      `<img src="${import.meta.env.BASE_URL}${s.loading.landscape}" alt="" fetchpriority="${i===0?'high':'low'}">`).join('')}
    </div>
    <header class="cabinet-header">
      <div class="cabinet-logo"><strong lang="en">OUTRUN</strong><span>極速漫遊</span></div>
    </header>
    <section class="stage-hero" aria-label="目前路線">
      <div class="stage-kicker" lang="en"><span></span><i></i><b></b></div>
      <h1></h1>
      <div class="stage-places"></div>
    </section>
    <div class="stage-picker">
      <div class="stage-heading"><h2><span lang="en" aria-hidden="true">COURSE SELECT</span>選擇賽道</h2><span class="stage-index" aria-hidden="true"><b>01</b> / ${String(stages.length).padStart(2,'0')}</span></div>
      <div class="stage-grid" role="group" aria-label="賽道">
        ${stages.map((s,i)=>{
          const label=s.underConstruction?'施工中':s.trial?'試駕':'競速';
          return `<button class="mini-stage" type="button" data-stage="${s.id}" data-playable="${Boolean(s.enter)}" aria-label="${s.name}，${label}${s.underConstruction&&s.enter?'，可試駕':''}">
            <span class="stage-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
            <span class="stage-caption"><strong>${s.name}</strong>
              <span class="stage-status${s.underConstruction?' stage-work':''}">${s.underConstruction?'<span aria-hidden="true">🚧 </span>':''}${label}</span>
            </span>
            <span class="model-view"><canvas aria-hidden="true"></canvas></span>
          </button>`;
        }).join('')}
      </div>
    </div>
    <footer class="cabinet-footer">
      <div class="menu-tools">
        <a class="music-credits" href="${import.meta.env.BASE_URL}music-credits.html" target="_blank" rel="noopener">
          <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5v10a4 3.2 0 1 0 2 2.7V9l10-2v6a4 3.2 0 1 0 2 2.7V2Z"/></svg>音樂製作</a>
        <span class="menu-keys"><kbd>←</kbd><kbd>→</kbd> 選擇　<kbd>Enter</kbd> 確認</span>
      </div>
      <button id="start-race" type="button"><span>開始競速</span><em aria-hidden="true"></em></button>
    </footer>
    <span class="racing-sr" role="status" aria-live="polite"></span>`;
  const buttons=Array.from(menu.querySelectorAll<HTMLButtonElement>('.mini-stage'));
  const art=menu.querySelectorAll<HTMLImageElement>('.stage-scenery img');
  renderMiniatures(stages,buttons.map(button=>button.querySelector('canvas')!));
  await waitForEntry();
  menu.querySelector('.menu-tools')!.prepend(landscapeControl());
  const start=menu.querySelector<HTMLButtonElement>('#start-race')!;
  const status=menu.querySelector<HTMLElement>('.racing-sr')!;
  const events=new AbortController();
  let selected=0, closed=false, frame=0, discovery=0;
  function select(index:number,focus=false) {
    selected=(index+stages.length)%stages.length;
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(selected===i));
      button.tabIndex=selected===i?0:-1;
      art[i].classList.toggle('current',selected===i);
    });
    const stage=stages[selected];
    menu.dataset.route=stage.id;
    const serial=String(selected+1).padStart(2,'0');
    menu.querySelector('.stage-kicker span')!.textContent='STAGE '+serial;
    menu.querySelector('.stage-kicker b')!.textContent=stage.english;
    menu.querySelector('h1')!.textContent=stage.name;
    menu.querySelector('.stage-places')!.replaceChildren(...stage.highlights.map(text=>{
      const place=document.createElement('span');place.textContent=text;return place;
    }));
    start.setAttribute('aria-disabled',String(!stage.enter));
    start.querySelector('span')!.textContent=stage.underConstruction&&stage.enter?'開始預覽':stage.trial?'開始試駕':stage.enter?'開始競速':'尚未開放';
    menu.querySelector('.stage-index b')!.textContent=serial;
    status.textContent=stage.name+(stage.underConstruction?'，施工中':'');
    if(focus)buttons[selected].focus({preventScroll:true});
  }
  function confirm() {
    if(closed)return;
    const stage=stages[selected];
    if(!stage.enter){
      status.textContent=stage.name+'施工中，尚未開放';
      return;
    }
    closed=true;
    events.abort();cancelAnimationFrame(frame);clearTimeout(discovery);pad.dispose();menu.remove();
    enter(stage);
  }
  function navigate(action: PadAction) {
    if(action==='left'||action==='right')select(selected+(action==='left'?-1:1),true);
    if(action==='back')select(0,true);
    if(action==='confirm')confirm();
  }
  const pad=new GamepadInput(new InputLatch(),navigate);
  pad.startStageMenu(takeMenuHandoff());
  function poll() {
    frame=0;
    if(closed||document.hidden)return;
    let connected=false;
    try{connected=Array.from(navigator.getGamepads?.()??[]).some(p=>p?.connected);}catch{}
    pad.poll('stage-menu');
    if(closed)return;
    if(connected)frame=requestAnimationFrame(poll);
    else discovery=window.setTimeout(poll,32);
  }
  function syncGamepads() {
    cancelAnimationFrame(frame);clearTimeout(discovery);
    if(!closed&&!document.hidden)frame=requestAnimationFrame(poll);
  }
  for(const event of ['gamepadconnected','gamepaddisconnected'])window.addEventListener(event,syncGamepads,{signal:events.signal});
  document.addEventListener('visibilitychange',syncGamepads,{signal:events.signal});
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Escape'].includes(e.key))return;
    if(e.key==='Enter' && (e.target as HTMLElement)?.closest('.landscape-control, .music-credits'))return;
    e.preventDefault();
    if(!e.repeat)navigate(e.key==='Enter'?'confirm':e.key==='Escape'?'back':e.key==='ArrowLeft'||e.key==='ArrowUp'?'left':'right');
  },{signal:events.signal});
  buttons.forEach((button,i)=>button.onclick=()=>select(i));
  start.onclick=confirm;
  const initial=stages.findIndex(s=>selectedStage?s.id===selectedStage:location.hash==='#'+s.id);
  select(initial<0?0:initial);
  document.body.append(menu);
  // Removing a focused browsing context can leave keyboard and gamepad input unfocused.
  if(selectedStage)buttons[selected].focus({preventScroll:true});
  syncGamepads();
}
