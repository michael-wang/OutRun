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
      <div class="menu-tools">
        <a aria-label="音樂製作" title="音樂製作" class="music-credits" href="${import.meta.env.BASE_URL}music-credits.html" target="_blank" rel="noopener">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5v10a4 3.2 0 1 0 2 2.7V9l10-2v6a4 3.2 0 1 0 2 2.7V2Z"/></svg></a>
      </div>
    </header>
    <section class="stage-hero" aria-label="目前路線">
      <div class="stage-kicker" lang="en"></div>
      <h1></h1>
    </section>
    <div class="stage-grid" role="group" aria-label="選擇賽道">
      ${stages.map((s,i)=>`
        <button class="mini-stage" type="button" data-stage="${s.id}" data-playable="${Boolean(s.enter)}">
          <span class="stage-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
          <strong>${s.name}</strong>
          <span class="model-view"><canvas aria-hidden="true"></canvas></span>
        </button>`).join('')}
    </div>
    <footer class="cabinet-footer">
      <div class="drive-actions" role="group" aria-label="選車出發">
        <button type="button" id="start-race">
          <svg aria-hidden="true" viewBox="0 0 96 36">
            <path fill="#afe7ec" d="M49 18 58 6l14 10z"/>
            <path fill="#ff5348" d="M3 20 11 15 37 12 52 15 68 13 84 16 94 23 93 28 4 28Z"/>
            <path fill="#ae2938" d="M4 23h89v5H4zM27 17h13l-5 5h-8z"/>
            <path fill="#ffddd0" d="M4 19l10-4 22-2-5 2zM68 13l16 3 6 5-9-3zM56 7h3l11 8h-5z"/>
            <g stroke="#10192b" stroke-width="5" fill="#eee6cd"><circle cx="19" cy="26" r="6"/><circle cx="75" cy="26" r="6"/></g>
          </svg>
          <span><small>海燕 62</small><b>開始競速</b></span>
        </button>
        <button type="button" id="start-tour">
          <svg aria-hidden="true" viewBox="0 0 96 36">
            <path fill="#bdecee" d="M53 17 57 4q8 1 11 13z"/>
            <path fill="#ffa22b" d="M10 26Q7 13 23 12l13 3h22l1-10h3l5 10q19 1 19 12l-7 2H16Z"/>
            <path fill="#db5a19" d="M10 23q25 5 76 0v5H11z"/>
            <path fill="#ffe1a1" d="M13 16q5-7 21-2zM66 15q11-1 16 5z"/>
            <circle fill="#fff7ca" cx="82" cy="20" r="3"/>
            <g stroke="#10192b" stroke-width="5" fill="#eee6cd"><circle cx="25" cy="26" r="6"/><circle cx="70" cy="26" r="6"/></g>
          </svg>
          <span><small>小橘</small><b>開始觀光</b></span>
        </button>
      </div>
    </footer>
    <span class="racing-sr" role="status" aria-live="polite"></span>`;
  const buttons=Array.from(menu.querySelectorAll<HTMLButtonElement>('.mini-stage'));
  const art=menu.querySelectorAll<HTMLImageElement>('.stage-scenery img');
  renderMiniatures(stages,buttons.map(button=>button.querySelector('canvas')!));
  await waitForEntry();
  menu.querySelector('.cabinet-footer')!.prepend(landscapeControl());
  const race=menu.querySelector<HTMLButtonElement>('#start-race')!;
  const tour=menu.querySelector<HTMLButtonElement>('#start-tour')!;
  const status=menu.querySelector<HTMLElement>('.racing-sr')!;
  const available=canTour();
  tour.disabled=!available;
  if(!available)tour.querySelector('b')!.textContent='完賽解鎖';
  function switchVehicle(){
    (available&&document.activeElement!==tour?tour:race).focus({preventScroll:true});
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
    practice?.route(stage.id);
    menu.dataset.route=stage.id;
    menu.querySelector('.stage-kicker')!.textContent=stage.english;
    menu.querySelector('h1')!.textContent=stage.name;
    race.setAttribute('aria-disabled',String(!stage.enter));
    tour.setAttribute('aria-disabled',String(!stage.enter||!available));
    race.querySelector('b')!.textContent=!stage.enter?'尚未開放':practice?.station()?'分段試駕':stage.underConstruction?'開始預覽':stage.trial?'開始試駕':'開始競速';
    if(available)tour.querySelector('b')!.textContent=stage.enter?'開始觀光':'尚未開放';
    status.textContent=stage.name+(stage.underConstruction?'，施工中':'');
    if(focus)buttons[selected].focus({preventScroll:true});
  }
  function confirm(asTour:boolean) {
    if(closed||asTour&&!available)return;
    const stage=stages[selected];
    if(!stage.enter){
      status.textContent=stage.name+'施工中，尚未開放';
      return;
    }
    closed=true;
    selectTouring(asTour);
    events.abort();cancelAnimationFrame(frame);clearTimeout(discovery);pad.dispose();menu.remove();
    enter(stage,practice?.station());
  }
  function navigate(action: PadAction) {
    if(action==='left'||action==='right')select(selected+(action==='left'?-1:1),true);
    if(action==='station')practice?.cycle(1);
    if(action==='vehicle')switchVehicle();
    if(action==='back')select(0,true);
    if(action==='confirm')confirm(document.activeElement===tour);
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
    if(e.key==='Enter' && (e.target as HTMLElement)?.closest('.landscape-control, .music-credits, .drive-actions'))return;
    e.preventDefault();
    if(!e.repeat)navigate(e.key==='Enter'?'confirm':e.key==='Escape'?'back':e.key==='ArrowLeft'||e.key==='ArrowUp'?'left':'right');
  },{signal:events.signal});
  buttons.forEach((button,i)=>button.onclick=()=>select(i));
  race.onclick=()=>confirm(false);
  tour.onclick=()=>confirm(true);
  const initial=stages.findIndex(s=>selectedStage?s.id===selectedStage:location.hash==='#'+s.id);
  select(initial<0?0:initial);
  document.body.append(menu);
  // Removing a focused browsing context can leave keyboard and gamepad input unfocused.
  if(touring&&available)tour.focus({preventScroll:true});
  else if(selectedStage)buttons[selected].focus({preventScroll:true});
  syncGamepads();
}
