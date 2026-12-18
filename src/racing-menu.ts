import {canTour,selectTouring,touring} from './touring';
import {landscapeControl} from './immersive';
import {takeMenuHandoff} from './pad-menu-navigation';
import { GamepadInput, type PadAction } from './gamepad';
import { InputLatch } from './input';
import { renderMiniatures } from './racing-miniatures';
import { stages, type RacingStage } from './racing-stages';

export async function mountMenu(enter: (stage:RacingStage,station?:number) => void, waitForEntry: () => Promise<void>, selectedStage?:string) {
  const menu=document.createElement('main');
  menu.id='racing-menu';
  menu.innerHTML=`
    <div class="stage-scenery" aria-hidden="true">${stages.map((s,i)=>
      `<img src="${import.meta.env.BASE_URL}${s.loading.landscape}" alt="" fetchpriority="${i===0?'high':'low'}">`).join('')}
    </div>
    <header class="cabinet-header">
      <div class="cabinet-logo"><strong lang="en">OUTRUN</strong><span>極速漫遊</span></div>
      <div id="vehicle-select" role="group" aria-label="選擇座車">
        <div class="vehicle-heading">選擇座車<small>C / L1 換車</small></div>
        <button type="button" data-vehicle="swallow">
          <svg aria-hidden="true" viewBox="0 0 96 36">
            <path fill="#afe7ec" d="M49 18 58 6l14 10z"/>
            <path fill="#ff5348" d="M3 20 11 15 37 12 52 15 68 13 84 16 94 23 93 28 4 28Z"/>
            <path fill="#ae2938" d="M4 23h89v5H4zM27 17h13l-5 5h-8z"/>
            <path fill="#ffddd0" d="M4 19l10-4 22-2-5 2zM68 13l16 3 6 5-9-3zM56 7h3l11 8h-5z"/>
            <g stroke="#10192b" stroke-width="5" fill="#eee6cd"><circle cx="19" cy="26" r="6"/><circle cx="75" cy="26" r="6"/></g>
          </svg>
          <span>海燕 62<small>限時競速</small></span>
        </button>
        <button type="button" data-vehicle="mandarin">
          <svg aria-hidden="true" viewBox="0 0 96 36">
            <path fill="#bdecee" d="M53 17 57 4q8 1 11 13z"/>
            <path fill="#ffa22b" d="M10 26Q7 13 23 12l13 3h22l1-10h3l5 10q19 1 19 12l-7 2H16Z"/>
            <path fill="#db5a19" d="M10 23q25 5 76 0v5H11z"/>
            <path fill="#ffe1a1" d="M13 16q5-7 21-2zM66 15q11-1 16 5z"/>
            <circle fill="#fff7ca" cx="82" cy="20" r="3"/>
            <g stroke="#10192b" stroke-width="5" fill="#eee6cd"><circle cx="25" cy="26" r="6"/><circle cx="70" cy="26" r="6"/></g>
          </svg>
          <span>小橘<small>不限時觀光</small></span>
        </button>
      </div>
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
  const vehicles=Array.from(menu.querySelectorAll<HTMLButtonElement>('[data-vehicle]'));
  if(!canTour()){
    selectTouring(false);
    vehicles[1].disabled=true;
    vehicles[1].querySelector('small')!.textContent='回帆線完賽解鎖';
  }
  for(const button of vehicles)button.onclick=()=>{
    selectTouring(button.dataset.vehicle==='mandarin');
    select(selected);
  };
  function switchVehicle(){
    vehicles[touring?0:1].click();
    buttons[selected].focus({preventScroll:true});
  }
  const events=new AbortController();
  let selected=0, closed=false, frame=0, discovery=0;
  const practice=import.meta.env.DEV
    ? (await import('./practice-menu')).mountPractice(menu,()=>select(selected))
    : undefined;
  function select(index:number,focus=false) {
    selected=(index+stages.length)%stages.length;
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(selected===i));
      button.tabIndex=selected===i?0:-1;
      art[i].classList.toggle('current',selected===i);
    });
    const stage=stages[selected];
    for(const button of vehicles)button.setAttribute('aria-pressed',String((button.dataset.vehicle==='mandarin')===touring));
    vehicles[0].querySelector('small')!.textContent=stage.trial?'試駕':'限時競速';
    practice?.route(stage.id);
    menu.dataset.route=stage.id;
    const serial=String(selected+1).padStart(2,'0');
    menu.querySelector('.stage-kicker span')!.textContent='STAGE '+serial;
    menu.querySelector('.stage-kicker b')!.textContent=stage.english;
    menu.querySelector('h1')!.textContent=stage.name;
    menu.querySelector('.stage-places')!.replaceChildren(...stage.highlights.map(text=>{
      const place=document.createElement('span');place.textContent=text;return place;
    }));
    buttons.forEach((b,i)=>{
      const s=stages[i];
      const mode=touring?'觀光':s.underConstruction?'施工中':s.trial?'試駕':'競速';
      b.querySelector('.stage-status')!.lastChild!.textContent=mode;
      const icon=b.querySelector<HTMLElement>('.stage-work span');
      if(icon)icon.hidden=touring;
      b.setAttribute('aria-label',s.name+'，'+mode+(!touring&&s.underConstruction&&s.enter?'，可試駕':''));
    });
    start.setAttribute('aria-disabled',String(!stage.enter));
    start.querySelector('span')!.textContent=practice?.station()&&stage.enter?'分段試駕':touring&&stage.enter?'開始觀光':stage.underConstruction&&stage.enter?'開始預覽':stage.trial?'開始試駕':stage.enter?'開始競速':'尚未開放';
    menu.querySelector('.stage-index b')!.textContent=serial;
    status.textContent=stage.name+(touring?'，小橘觀光模式':stage.underConstruction?'，施工中':'');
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
    enter(stage,practice?.station());
  }
  function navigate(action: PadAction) {
    if(action==='left'||action==='right')select(selected+(action==='left'?-1:1),true);
    if(action==='station')practice?.cycle(1);
    if(action==='vehicle')switchVehicle();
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
    if(practice&&e.target instanceof HTMLSelectElement)return;
    if(practice&&(e.key==='['||e.key===']')){
      e.preventDefault();if(!e.repeat)practice.cycle(e.key==='['?-1:1);return;
    }
    if(e.code==='KeyC'){if(!e.repeat)switchVehicle();return;}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Escape'].includes(e.key))return;
    if(e.key==='Enter' && (e.target as HTMLElement)?.closest('.landscape-control, .music-credits, #vehicle-select'))return;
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
