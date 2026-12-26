import {keys,controls,preset,soundKeys,type Setup,type Key} from '../arcade/shoulder-settings';
export * from '../arcade/shoulder-settings';

// A normal game, including a local preview, never exposes the tuning
// panel or applies a leftover experimental preset from the same origin.
export const shoulderLab=import.meta.env?.DEV===true&&import.meta.env?.VITE_HOMEWARD_SHOULDER_LAB==='1';

export function validate(input:Partial<Setup>,changed?:Key){
 if(input.legacy===true)return preset(true);
 const p=preset();
 for(const k of keys){
  const v=input[k], [,,lo,hi,step]=controls[k];
  if(typeof v==='number'&&Number.isFinite(v))
   p[k]=+Math.max(lo,Math.min(hi,Math.round(v/step)*step)).toFixed(2);
 }
 if(Array.isArray(input.mute))p.mute=soundKeys.filter(k=>input.mute!.includes(k));
 if(p.steer>p.inward){
  if(changed==='inward')p.steer=p.inward;else p.inward=p.steer;
 }
 if(p.full<p.onset+.049){
  if(changed==='full')p.onset=+(p.full-.05).toFixed(2);
  else p.full=Math.ceil((p.onset+.049)*20)/20;
 }
 return p;
}
export const storageKey='outrun.homeward.shoulders.v1';
export function readSetup(slot=''){
 try{
  const raw=localStorage.getItem(storageKey+slot);
  if(raw)return validate(JSON.parse(raw));
 }catch{/* Unavailable storage still permits a session. */}
}
export const setup=(shoulderLab&&readSetup())||preset();
export function saveSetup(slot=''){
 try{localStorage.setItem(storageKey+slot,JSON.stringify(setup));return true;}catch{return false;}
}
