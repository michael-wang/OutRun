// All phones use the approved presentation. Only local comparison tools
// and extra starting points depend on the host.
const phone=typeof window!=='undefined'&&window.matchMedia('(pointer: coarse)').matches;
export const localSightTools=phone&&
 (import.meta.env.DEV||['127.0.0.1','localhost','[::1]'].includes(location.hostname));
export const compareSight=localSightTools&&window.parent===window&&
 new URLSearchParams(location.search).get('compare')==='1';

export const sightStarts=[
 ...(import.meta.env.MODE==='drive-views'?[{at:6410,name:'梯田三折'},{at:11600,name:'山腰煞車彎'}]:[]),
 {at:13400,name:'茶村雨路'},
 {at:16600,name:'橋尾夕照'},
];
// Use the same allowlist for the local shortcut and the restart selector.
const rainTrial=import.meta.env.DEV&&typeof window!=='undefined'&&window.parent===window&&
 new URLSearchParams(window.location.search).get('approach')==='13400';
const localStarts=localSightTools||import.meta.env.MODE==='drive-views';
export const localApproaches=localStarts?sightStarts:rainTrial?sightStarts.slice(0,1):[];
export function sightStart(){
 if(window.parent!==window)return 0;
 const at=Number(new URLSearchParams(location.search).get('approach'));
 if(localApproaches.some(p=>p.at===at))return at;
 return localStarts&&(at===2220||at===15295||at===20200)?at:0;
}

export type SightOptions={paint:boolean;camera:boolean;risk:boolean};
const key='outrun.homeward.sight.v1';
export function readSight(compact:boolean):SightOptions{
 const settings={paint:compact,camera:compact,risk:compact};
 // Prior A/B runs may have left any combination disabled. Never apply
 // those overrides to a normal race or modify the player's tilt profile.
 if(compact&&compareSight)try{
  const saved=JSON.parse(localStorage.getItem(key)??'null');
  for(const name of Object.keys(settings) as (keyof SightOptions)[])
   if(typeof saved?.[name]==='boolean')settings[name]=saved[name];
 }catch{/* Usable for this race even without storage. */}
 return settings;
}

export function mountSight(dock:HTMLElement,settings:SightOptions){
 const group=document.createElement('div');
 group.className='sight-trial';group.setAttribute('role','group');
 group.setAttribute('aria-label','手機試駕比較');
 for(const [name,label,on,off] of [
  ['paint','車輛視覺','改善','原始'],['camera','追車鏡頭','手機實驗','原始'],['risk','危險感知','ON','OFF'],
 ] as const){
  const b=document.createElement('button'),value=document.createElement('strong');
  b.type='button';b.id='sight-'+name;b.append(label,value);
  const show=()=>{
   b.setAttribute('aria-pressed',String(settings[name]));
   value.textContent=settings[name]?on:off;
  };
  b.onclick=()=>{
   settings[name]=!settings[name];show();
   try{localStorage.setItem(key,JSON.stringify(settings));}catch{/* Keep the live choice. */}
  };
  show();group.append(b);
 }
 dock.querySelector('#tp-primary')!.after(group);
}
