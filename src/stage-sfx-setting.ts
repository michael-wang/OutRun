import {arcadeVolume} from './arcade/volume';
const key='outrun.sfxLevel';
export function clampSfxLevel(value:number){return Number.isFinite(value)?Math.max(0,Math.min(1,value)):1;}
export function readStageSfxLevel(){
 try{const value=localStorage.getItem(key);if(value!==null&&value.trim()!=='')return arcadeVolume(clampSfxLevel(Number(value)));}catch{}
 return 1;
}
export function saveStageSfxLevel(value:number){try{localStorage.setItem(key,String(clampSfxLevel(value)));}catch{}}

/** The effects bus leaves the existing music path, master mute and mix intact. */
export function createStageSfxBus(context:BaseAudioContext,master:AudioNode,level:number){
 const bus=context.createGain();
 bus.gain.value=clampSfxLevel(level);
 bus.connect(master);
 return {bus,setLevel(value:number){bus.gain.setTargetAtTime(clampSfxLevel(value),context.currentTime,.025);}};
}
