import {compareSight,sightStart} from './sight-trial';
import {prepareTiltPermission} from '../tilt-steering';
import type {HomewardFrame} from './host';
import {immersive,landscapeControl} from '../immersive';
import {mountRuntimeReadout} from '../runtime-readout';
import {confirmExit} from '../arcade/exit-confirm';

const host=(window.frameElement as HomewardFrame|null)?.homewardHost;
export let initialStation=(import.meta.env.DEV?host?.station:undefined)??sightStart();
export let trial:ReturnType<typeof import('./town').townTrial>|undefined;
export const touringEntry=host?.touring===true;
export const display=host?.display??immersive;
const meter=document.querySelector<HTMLProgressElement>('#home-progress')!;
const summary=document.getElementById('summary')!;
const rotate=document.getElementById('home-rotate')!;
const returnButton=document.getElementById('home-return')!;
returnButton.onclick=requestLeave;
export function requestLeave(){confirmExit(leave);}
function leave(){
 if(host)host.leave();
 else location.assign(import.meta.env.BASE_URL+'#homeward');
}
export async function progress(value:number,title:string){
 if(host)return host.progress(value,title);
 meter.value=value;
 summary.textContent=title+'　'+value+'%';
 await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
}
export async function ready(){
 meter.hidden=true;
 if(host)await host.ready();
 delete document.documentElement.dataset.loading;
}
export function bindShell(back:()=>void){
 const changed=()=>{
  document.documentElement.toggleAttribute('data-manual-landscape',!!display.message);
 };
 if(host){host.back=back;host.displayChanged=changed;}
 else display.changed=changed;
 changed();
}
if(host)document.getElementById('runtime-readout')!.hidden=true;
else mountRuntimeReadout();
rotate.append(landscapeControl(display));
document.documentElement.dataset.loading='true';
// A direct comparison link skips the menu gesture used to authorise tilt.
async function enter(){
 if(host?.baseball){
  // Acknowledge the frame before its load event, even on a cold import.
  await progress(2,'正在準備少棒接送');
  trial=(await import('./town')).townTrial('practice',true);
  initialStation=trial.start;
 }
 if(import.meta.env.DEV&&window.parent===window&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)){
  const route=new URLSearchParams(location.search).get('town');
  if(route==='straight'||route==='right'||route==='practice'){
   trial=(await import('./town')).townTrial(route);
   initialStation=trial.start;
   // The trial waits for a tap before loading main and its HUD controls.
   document.getElementById('full')!.onclick=()=>display.toggle();
  }
 }
 if(!host&&initialStation){
  meter.hidden=true;
  document.getElementById('title')!.textContent='回帆線　'+(initialStation/1000).toFixed(2)+' km';
  summary.textContent=import.meta.env.MODE==='drive-views'?'按 V 切換視角，或長按畫面右上方的車輛圖示選擇。':
   compareSight?'進入後可在暫停選單切換車輛視覺、追車鏡頭與危險感知。':'橫握手機，按下「進入試駕」準備起跑。';
  const join=document.createElement('button');
  join.id='sight-enter';join.type='button';join.textContent='進入試駕';
  trial?.intro(join);
  summary.after(join);
  await new Promise<void>(resolve=>{
   join.onclick=()=>{join.disabled=true;void prepareTiltPermission().then(()=>resolve());};
  });
  join.remove();meter.hidden=false;
 }
 await progress(5,'正在載入回帆線');
}
void enter().then(()=>import('./main')).then(module=>module.main()).catch(error=>{
 if(host){host.fail(error);return;}
 console.error(error);
 summary.textContent='回帆線載入失敗，請檢查連線後重試。';
 meter.hidden=true;
 const retry=document.createElement('button');
 retry.textContent='重試載入';
 retry.onclick=()=>location.reload();
 summary.append(retry);
});
