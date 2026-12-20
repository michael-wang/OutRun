// Local phone candidate only. Do not change the public station list or T1 profile.
export const sightTrial=typeof window!=='undefined'&&
 (import.meta.env.DEV||['127.0.0.1','localhost','[::1]'].includes(location.hostname))&&
 window.matchMedia('(pointer: coarse)').matches;

export const sightStarts=[
 {at:13400,name:'茶村雨路'},
 {at:16600,name:'橋尾夕照'},
];
export function sightStart(){
 if(!sightTrial||window.parent!==window)return 0;
 const at=Number(new URLSearchParams(location.search).get('approach'));
 return at===2220||at===15295||at===20200||sightStarts.some(p=>p.at===at)?at:0;
}

export type SightOptions={paint:boolean;camera:boolean;risk:boolean};
const key='outrun.homeward.sight.v1';
export function readSight():SightOptions{
 const settings={paint:sightTrial,camera:sightTrial,risk:sightTrial};
 if(sightTrial)try{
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
