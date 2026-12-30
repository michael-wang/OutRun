import {previewMandarin,selectTouring,touring} from './touring';
import {playStats} from './play-stats';
import { stages, type RacingStage } from './racing-stages';
import {prepareMenuHandoff} from './pad-menu-navigation';
import { armStageAudio } from './stage-audio';
import { immersive, landscapeControl } from './immersive';
import {prepareTiltPermission} from './tilt-steering';
import {mountRuntimeReadout} from './runtime-readout';
import {GAME_VERSION} from './build-info';
import {readAnyRaceCheckpoint,type AnyRaceCheckpoint} from './race-recovery';
import {canonicalGameQuery,isDevelopmentRace} from './runtime-query';
import {revealStageSelect} from './stage-navigation';

mountRuntimeReadout();

const boot = document.getElementById('boot')!;
const surface = document.getElementById('game-loading')!;

let activeRace=false;
// A history entry created after user activation can consume an accidental Back.
// Safari may still claim an edge swipe; the checkpoint remains the real safety net.
function armNavigationGuard(){
 try{
  if(!window.history.state?.outrunRaceGuard)
   window.history.pushState({...window.history.state,outrunRaceGuard:true},'');
 }catch{/* Embedded browsers can deny History API writes. */}
}
window.addEventListener('popstate',()=>{
 if(!activeRace)return;
 armNavigationGuard();
 window.dispatchEvent(new Event('outrun:back-attempt'));
});
async function enter(stage:RacingStage,recovery?:AnyRaceCheckpoint,station?:number,baseball=false) {
 if(recovery)selectTouring(recovery.vehicle==='mandarin');
 activeRace=true;
 armNavigationGuard();
  if (!stage.enter || !stage.loading) return;
  playStats.enter(stage.id);
  boot.hidden = true;
  document.getElementById('stage-rotate')!.replaceChildren(landscapeControl());
  surface.hidden = false;
  document.documentElement.dataset.loading = 'true';
  document.getElementById('stage-loading-name')!.textContent = baseball?'回帆線 · 少棒接送':stage.name;
  surface.dataset.stage = stage.id;
  const art = document.getElementById('stage-art')!;
  const coach=baseball?new URL('./homeward/town-coach.webp',import.meta.url).href:undefined;
  art.querySelector('source')!.srcset = coach??(import.meta.env.BASE_URL + stage.loading.portrait);
  art.querySelector('img')!.src = coach??(import.meta.env.BASE_URL + stage.loading.landscape);
  document.getElementById('stage-retry')!.onclick = () => {
    history.replaceState({...history.state, retryStage: stage.id,retryTour:touring,retryBaseball:baseball,...(import.meta.env.DEV?{retryStation:station}:{})}, '');
    location.reload();
  };
  try {
    const loading = await import('./loading');
    loading.loadingStarted(recovery?'正在恢復賽事':'正在載入關卡', '');
    await loading.loadingStep(0, '正在載入關卡', '');
    try { await stage.enter(() => {
      playStats.leave();
      prepareMenuHandoff();
      activeRace=false;
      if(import.meta.env.DEV&&stage.id==='canyon'){
        // Returning to the real menu ends a designated-location practice.
        const url=new URL(location.href);
        if(url.searchParams.get('stage')==='canyon'&&url.searchParams.has('at')){
          url.searchParams.delete('stage');url.searchParams.delete('at');
          try{history.replaceState(history.state,'',url);}catch{/* Embedded history may be read-only. */}
        }
      }
      // The loading overlay is z-index 10000 and would hide the actual
      // stage selector (z-index 200) even though showMenu() re-mounted it.
      revealStageSelect(surface,document.documentElement);
      showMenu(false,stage.id);
    },recovery,station,baseball); }
    catch (error) {
      activeRace=false;
      loading.loadingFailed('關卡資源無法載入，請檢查連線後再試一次。');
      console.error('Stage preparation failed', error);
    }
  } catch (error) {
    activeRace=false;
    surface.dataset.phase = 'error';
    playStats.fault('load');
    surface.setAttribute('aria-busy','false');
    document.getElementById('loading-title')!.textContent = '關卡載入失敗';
    document.getElementById('startup-fallback')!.hidden = false;
    console.error('Stage loading failed', error);
  }
}

async function bootMenu(firstEntry: boolean,selectedStage?:string) {
  if(firstEntry&&import.meta.env.DEV&&new URLSearchParams(location.search).has('cityView')){
    const city=stages.find(stage=>stage.id==='city');
    if(city){await enter(city);return;}
  }
  const launchQuery=new URLSearchParams(location.search);
  if(firstEntry&&import.meta.env.DEV&&launchQuery.get('stage')==='canyon'&&launchQuery.has('at')){
    const canyon=stages.find(stage=>stage.id==='canyon'&&stage.enter);
    if(canyon){await enter(canyon);return;}
  }
  if(firstEntry&&isDevelopmentRace(canonicalGameQuery(launchQuery))){
    const coast=stages.find(stage=>stage.id==='coast'&&stage.enter);
    if(coast){await enter(coast);return;}
  }
  const recovery=firstEntry ? readAnyRaceCheckpoint(GAME_VERSION) : null;
  const retry = stages.find(stage => stage.enter && stage.id === history.state?.retryStage);
  const retryAt=import.meta.env.DEV?history.state?.retryStation:undefined;
  const retryBaseball=retry?.id==='homeward'&&history.state?.retryBaseball===true;
  if (history.state?.retryStage) {
    selectTouring(history.state.retryTour===true);
    const {retryStage: _, retryTour: _tour, retryStation: _station, retryBaseball: _baseball, ...rest} = history.state;
    history.replaceState(rest, '');
  }
  if (firstEntry && retry) {
    if(retryBaseball){await enter(retry,undefined,undefined,true);return;}
    if(import.meta.env.DEV&&retryAt!==undefined){
      const {starts}=await import('./practice-menu');
      if(starts[retry.id].slice(1).some(p=>p.at===retryAt)){
        await enter(retry,undefined,retryAt);return;
      }
    }
    await enter(retry,recovery?.stage===retry.id?recovery:undefined);
    return;
  }
  if(firstEntry&&recovery){
    const stage=stages.find(s=>s.id===recovery.stage&&s.enter);
    if(stage){await enter(stage,recovery);return;}
  }
  // Ignore a confirm held before boot, but keep presses made while the menu loads.
  if(firstEntry){selectTouring(previewMandarin());prepareMenuHandoff();}
  const { mountMenu } = await import('./racing-menu');
  async function waitForEntry() {
    if(!firstEntry || !matchMedia('(pointer:coarse)').matches)return;
    const button=document.querySelector<HTMLButtonElement>('#boot-enter')!;
    boot.querySelector<HTMLElement>('.boot-meter')!.hidden=true;
    button.hidden=false;
    await new Promise<void>(resolve=>{
      button.onclick=()=>{
        button.hidden=true;
        resolve();
        // Use this tap for fullscreen, but let the prepared menu open even
        // while the browser is still acknowledging fullscreen or rotation.
        if(immersive.canAutoLandscape)void immersive.enter();
      };
    });
    button.onclick=null;
  }
  await mountMenu(async (stage,baseball) => {
    if(stage.id==='city')prepareMenuHandoff();
    if(stage.id!=='homeward')armStageAudio();
    await prepareTiltPermission();
    void enter(stage,undefined,undefined,baseball);
  }, waitForEntry,selectedStage);
  boot.hidden = true;
  delete document.documentElement.dataset.loading;
}

function showMenu(firstEntry: boolean,selectedStage?:string) {
  void bootMenu(firstEntry,selectedStage).catch(error => {
    boot.hidden = false;
    document.getElementById('boot-error')!.hidden = false;
    console.error('Stage menu failed', error);
  });
}

showMenu(true);
