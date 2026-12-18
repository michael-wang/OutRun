import type {HomewardFrame} from './host';
import {immersive,landscapeControl} from '../immersive';
import {mountRuntimeReadout} from '../runtime-readout';
import {confirmExit} from '../arcade/exit-confirm';

const host=(window.frameElement as HomewardFrame|null)?.homewardHost;
export const initialStation=import.meta.env.DEV?host?.station??0:0;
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
export function bindShell(back:()=>void,refresh:()=>void){
 const changed=()=>{
  document.documentElement.toggleAttribute('data-manual-landscape',!!display.message);
  refresh();
 };
 if(host){host.back=back;host.displayChanged=changed;}
 else display.changed=changed;
 changed();
}
if(host)document.getElementById('runtime-readout')!.hidden=true;
else mountRuntimeReadout();
rotate.append(landscapeControl(display));
document.documentElement.dataset.loading='true';
void progress(5,'正在載入回帆線').then(()=>import('./main')).then(module=>module.main()).catch(error=>{
 if(host){host.fail(error);return;}
 console.error(error);
 summary.textContent='回帆線載入失敗，請檢查連線後重試。';
 meter.hidden=true;
 const retry=document.createElement('button');
 retry.textContent='重試載入';
 retry.onclick=()=>location.reload();
 summary.append(retry);
});
