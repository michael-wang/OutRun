import {canTour,selectTouring} from './touring';
import {landscapeControl} from './immersive';
import {menuFaceButtons,takeMenuHandoff} from './pad-menu-navigation';
import { GamepadInput, type PadAction } from './gamepad';
import { InputLatch } from './input';
import { renderMiniatures } from './racing-miniatures';
import { stages, type RacingStage } from './racing-stages';

const roadworks=`
  <svg class="stage-badge" viewBox="0 0 32 26" role="img" aria-label="待施工">
    <path fill="#e1ebee" stroke="#0b1b29" stroke-width="1.5" d="M5 6h4v18H5zm18 0h4v18h-4z"/>
    <g fill="#ff8442" stroke="#0b1b29" stroke-width="1.5">
      <circle cx="7" cy="5" r="3.5"/><circle cx="25" cy="5" r="3.5"/>
    </g>
    <rect x="1" y="8" width="30" height="12" rx="2" fill="#0b1b29"/>
    <path fill="#ffcf45" d="M3 10h6l-5 8H3zm11 0h6l-5 8H9zm11 0h4v3l-3 5h-6z"/>
  </svg>`;

export async function mountMenu(enter: (stage:RacingStage) => void, waitForEntry: () => Promise<void>, selectedStage?:string) {
  const menu=document.createElement('main');
  menu.id='racing-menu';
  menu.innerHTML=`
    <div class="stage-scenery" aria-hidden="true">${stages.map((s,i)=>
      `<img src="${import.meta.env.BASE_URL}${s.loading.landscape}" alt="" fetchpriority="${i===0?'high':'low'}">`).join('')}
    </div>
    <header class="cabinet-header">
      <div class="cabinet-logo"><strong lang="en">OUTRUN</strong><span>極速漫遊</span></div>
      <div class="pad-guide" hidden aria-label="搖桿操作">
        <span><kbd>L</kbd><span class="pad-move"></span></span>
        <span><kbd class="pad-confirm"></kbd><span class="pad-next"></span></span>
        <span class="pad-return"><kbd></kbd>返回</span>
      </div>
    </header>
    <section class="stage-hero" aria-label="目前路線">
      <div class="stage-kicker" lang="en"></div>
      <h1></h1>
      <div class="stage-facts"><strong></strong><span></span><span></span></div>
    </section>
    <div class="stage-grid" role="group" aria-label="選擇賽道">
      ${stages.map((s,i)=>`
        <button class="mini-stage" type="button" data-stage="${s.id}" data-playable="${Boolean(s.enter)}">
          <span class="stage-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
          <strong>${s.name}</strong>
          ${s.underConstruction?roadworks:''}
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
          <span><small>海燕 62</small><b></b></span>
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
          <span><small>小橘</small><b></b></span>
        </button>
      </div>
      <a class="music-credits" lang="en" title="音樂製作" href="${import.meta.env.BASE_URL}music-credits.html" target="_blank" rel="noopener">Credit</a>
    </footer>
    <span class="racing-sr" role="status" aria-live="polite"></span>`;
  const buttons=Array.from(menu.querySelectorAll<HTMLButtonElement>('.mini-stage'));
  const art=menu.querySelectorAll<HTMLImageElement>('.stage-scenery img');
  renderMiniatures(stages,buttons.map(button=>button.querySelector('canvas')!));
  await waitForEntry();
  menu.querySelector('.cabinet-footer')!.prepend(landscapeControl());
  const race=menu.querySelector<HTMLButtonElement>('#start-race')!;
  const tour=menu.querySelector<HTMLButtonElement>('#start-tour')!;
  const guide=menu.querySelector<HTMLElement>('.pad-guide')!;
  const status=menu.querySelector<HTMLElement>('.racing-sr')!;
  const [distance,racing,touringTime]=Array.from(menu.querySelectorAll<HTMLElement>('.stage-facts > *'));
  const available=canTour();
  tour.disabled=!available;
  if(!available)tour.querySelector('b')!.textContent='完賽解鎖';
  function switchVehicle(){
    (available&&document.activeElement!==tour?tour:race).focus({preventScroll:true});
  }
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
    menu.querySelector('.stage-kicker')!.textContent=stage.english;
    menu.querySelector('h1')!.textContent=stage.name;
    distance.textContent=(stage.metres/1000).toFixed(2)+' km';
    racing.textContent='計時賽約 '+stage.minutes.race+' 分';
    touringTime.textContent='漫遊約 '+stage.minutes.tour+' 分';
    race.setAttribute('aria-disabled',String(!stage.enter));
    tour.setAttribute('aria-disabled',String(!stage.enter||!available));
    race.querySelector('b')!.textContent=stage.enter?'計時賽':'尚未開放';
    if(available)tour.querySelector('b')!.textContent=stage.enter?'漫遊模式':'尚未開放';
    status.textContent=stage.name+(stage.underConstruction?'，待施工':'');
    if(focus)buttons[selected].focus({preventScroll:true});
  }
  function confirm(asTour:boolean) {
    if(closed||asTour&&!available)return;
    const stage=stages[selected];
    if(!stage.enter){
      status.textContent=stage.name+'，尚未開放';
      return;
    }
    closed=true;
    selectTouring(asTour);
    events.abort();cancelAnimationFrame(frame);clearTimeout(discovery);pad.dispose();menu.remove();
    enter(stage);
  }
  function choosingCar(){
    return document.activeElement===race||document.activeElement===tour;
  }
  function updateGuide(){
    const cars=choosingCar();
    guide.querySelector('.pad-move')!.textContent=cars?'選車':'選關';
    guide.querySelector('.pad-next')!.textContent=cars?'出發':'選車';
    guide.querySelector<HTMLElement>('.pad-return')!.hidden=!cars;
    menu.dataset.padFocus=cars?'car':'stage';
    guide.hidden=false;
  }
  function hideGuide(){
    guide.hidden=true;
    delete menu.dataset.padFocus;
  }
  function navigate(action: PadAction) {
    const cars=choosingCar();
    if(action==='left'||action==='right'){
      if(cars)switchVehicle();
      else select(selected+(action==='left'?-1:1),true);
    }
    if(action==='vehicle')switchVehicle();
    if(action==='back')select(cars?selected:0,true);
    if(action==='confirm'){
      if(!cars&&stages[selected].enter)race.focus({preventScroll:true});
      else confirm(document.activeElement===tour);
    }
    if(!closed)updateGuide();
  }
  const pad=new GamepadInput(new InputLatch(),navigate);
  pad.startStageMenu(takeMenuHandoff());
  let controllerId='';
  function sample(controller=pad.stageMenuPad){
    if(controller&&!menuFaceButtons(controller))controller=undefined;
    const id=controller?controller.index+':'+controller.id:'';
    if(id!==controllerId){
      controllerId=id;
      if(controller){
        const xbox=/xbox|xinput|045e/i.test(controller.id);
        guide.querySelector('.pad-confirm')!.textContent=xbox?'A':'×';
        guide.querySelector('.pad-return kbd')!.textContent=xbox?'B':'○';
        updateGuide();
      }else hideGuide();
    }
    pad.poll('stage-menu',false,controller??null);
    return controller;
  }
  function poll() {
    frame=0;
    if(closed||document.hidden)return;
    const connected=sample();
    if(closed)return;
    if(connected)frame=requestAnimationFrame(poll);
    else discovery=window.setTimeout(poll,32);
  }
  function syncGamepads() {
    cancelAnimationFrame(frame);clearTimeout(discovery);
    if(!closed&&!document.hidden)frame=requestAnimationFrame(poll);
  }
  // A quick press can expose the pad and be released before the next frame.
  window.addEventListener('gamepadconnected',event=>{
    if(!document.hidden&&event.gamepad?.connected&&menuFaceButtons(event.gamepad))sample(event.gamepad);
    syncGamepads();
  },{signal:events.signal});
  window.addEventListener('gamepaddisconnected',syncGamepads,{signal:events.signal});
  window.addEventListener('focus',()=>{if(!document.hidden)sample();},{signal:events.signal});
  document.addEventListener('visibilitychange',syncGamepads,{signal:events.signal});
  menu.addEventListener('pointerdown',hideGuide,{signal:events.signal});
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
    hideGuide();
    if(e.code==='KeyC'){if(!e.repeat)switchVehicle();return;}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Escape'].includes(e.key))return;
    if(e.key==='Enter' && (e.target as HTMLElement)?.closest('.landscape-control, .music-credits, .drive-actions'))return;
    e.preventDefault();
    if(e.repeat)return;
    if(e.key==='Enter')confirm(false);
    else if(e.key==='Escape')select(0,true);
    else select(selected+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1),true);
  },{signal:events.signal});
  buttons.forEach((button,i)=>button.onclick=event=>{
    select(i);
    // An explicit tap also counts when Homeward was already preselected.
    const stage=stages[i];
    if(stage.id==='homeward'&&stage.enter&&event.detail>0&&matchMedia('(pointer:coarse)').matches){
      race.focus({preventScroll:true});
    }
  });
  race.onclick=()=>confirm(false);
  tour.onclick=()=>confirm(true);
  const initial=stages.findIndex(s=>selectedStage?s.id===selectedStage:location.hash==='#'+s.id);
  select(initial<0?0:initial);
  document.body.append(menu);
  // Removing a focused browsing context can leave keyboard and gamepad input unfocused.
  if(selectedStage)buttons[selected].focus({preventScroll:true});
  syncGamepads();
}
