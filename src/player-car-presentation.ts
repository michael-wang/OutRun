import type {Group} from 'three';
// The packaging gate still controls where Option B may be loaded.

/** Attach only visual assets to the existing chassis, before scene warm-up.
 * Both stages retain the same occupants, wheel pivots and player simulation. */
export async function preparePlayerCarPresentation(car:Group,signal:AbortSignal){
 let variant:'classic'|'option-b'|'classic-fallback'='classic';
 if((import.meta.env.DEV||import.meta.env.OUTRUN_PRIVATE_CAR_PREVIEW===true)&&
    ['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
  const {loadOptionB}=await import('./option-b-car');
  variant=(await loadOptionB(car,signal)).state==='ready'?'option-b':'classic-fallback';
 }
 if(signal.aborted)return;
 document.documentElement.dataset.playerCar=variant;
 const warning=variant==='classic-fallback'?document.createElement('output'):null;
 if(warning){
  warning.className='player-car-fallback';
  warning.setAttribute('role','status');
  warning.textContent='新版車體無法載入，本場使用舊版車體。';
  document.body.append(warning);
 }
 signal.addEventListener('abort',()=>{
  warning?.remove();
  delete document.documentElement.dataset.playerCar;
 },{once:true});
}
