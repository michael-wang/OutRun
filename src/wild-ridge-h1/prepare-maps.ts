import {forestGrain} from './cedar-atlas';
import {cloudNoise} from './clouds';
import {shingle} from './river-shingle';
import {cloudsSide,grainSide,shingleSide,ridgePixels,type RidgePixels} from './texture-data';

function generate(signal:AbortSignal){
 return new Promise<RidgePixels|undefined>(resolve=>{
  let worker:Worker|undefined;
  const stop=()=>finish();
  function finish(pixels?:RidgePixels){
   clearTimeout(timeout);
   signal.removeEventListener('abort',stop);
   worker?.terminate();
   resolve(pixels);
  }
  const timeout=setTimeout(stop,12000);
  signal.addEventListener('abort',stop,{once:true});
  try{
   worker=new Worker(new URL('./texture.worker.ts',import.meta.url),{type:'module'});
   worker.onerror=event=>{event.preventDefault();stop();};
   worker.onmessageerror=stop;
   worker.onmessage=({data}:MessageEvent<RidgePixels>)=>{
    if(data?.cloud instanceof Uint8Array&&data.cloud.length===cloudsSide**2&&
       data.grain instanceof Uint8Array&&data.grain.length===4*grainSide**2&&
       data.pebbles instanceof Uint8Array&&data.pebbles.length===4*shingleSide**2)finish(data);
    else stop();
   };
  }catch{stop();}
 });
}

// The scene can reference these textures while their pixels are in flight.
// No draw or upload is allowed until fill() completes. If workers are blocked
// or unavailable, use the original generators on the loading screen.
export function prepareMaps(signal:AbortSignal){
 if(signal.aborted||typeof Worker==='undefined')return;
 const cloud=cloudNoise(null),grain=forestGrain(null),pebbles=shingle(null);
 const pending=generate(signal);
 return {cloud,grain,pebbles,async fill(){
  const data=await pending;
  signal.throwIfAborted();
  const pixels=data??ridgePixels();
  cloud.image.data=pixels.cloud;
  grain.image.data=pixels.grain;
  pebbles.image.data=pixels.pebbles;
 }};
}
