import {arcadeVolume} from './arcade/volume';
const key = "outrun.musicLevel";
export function readStageMusicLevel(legacyKey:string,fallback:number){
 try{for(const k of [key,legacyKey]){const v=localStorage.getItem(k);if(v!==null&&Number.isFinite(+v))return arcadeVolume(+v);}}catch{}
 return arcadeVolume(fallback);
}
export function saveStageMusicLevel(value:number){try{localStorage.setItem(key,String(value));}catch{}}
