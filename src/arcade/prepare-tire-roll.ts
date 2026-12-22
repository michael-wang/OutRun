import {MATERIALS,supplyTireSamples,type TireSamples} from './tire-roll-audio';

/** Overlap synthesis with scenery loading. On failure the voice builds the
 * same samples synchronously while the loading card is still up. */
export function prepareTireRoll(context:BaseAudioContext|undefined,signal:AbortSignal):Promise<void>{
 if(!context||signal.aborted||typeof Worker==='undefined')return Promise.resolve();
 return new Promise(resolve=>{
  let worker:Worker|undefined;
  function finish(){
   clearTimeout(timeout);
   signal.removeEventListener('abort',finish);
   worker?.terminate();
   worker=undefined;
   resolve();
  }
  const timeout=setTimeout(finish,5500);
  signal.addEventListener('abort',finish,{once:true});
  try{
   worker=new Worker(new URL('./tire-roll.worker.ts',import.meta.url),{type:'module'});
   worker.onerror=event=>{event.preventDefault();finish();};
   worker.onmessageerror=finish;
   worker.onmessage=({data}:MessageEvent<TireSamples>)=>{
    if(worker&&MATERIALS.every(key=>data?.[key] instanceof Float32Array&&data[key].length>0)){
     supplyTireSamples(context,data);
    }
    finish();
   };
   worker.postMessage(context.sampleRate);
  }catch{finish();}
 });
}
