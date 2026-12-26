import type {Scene} from 'three';
import type {EngineSound} from '../sound';
import {shoulderFX} from '../arcade/shoulder-fx';
import type {WheelContact} from '../arcade/shoulder-contact';
import {preset} from '../arcade/shoulder-settings';
import {wheelPatches} from './shoulder';
import {point,sample} from './route';
import type {Drive} from './drive';

// One set of emitters for the entire trip. The race scene owns disposal.
// Re-sample at the displayed pose after any rail or vehicle separation.
export function shoulderFeedback(scene:Scene,compact:boolean,sound:EngineSound,signal?:AbortSignal){
 const fx=shoulderFX(scene,compact,{point,sample},preset(),signal);
 const tyres:WheelContact[]=[];
 function update({s,m,elapsed}:Drive,dt:number,brake:number,loose:number){
  tyres.length=0;
  wheelPatches(s,m.lateral,m.heading+m.rotation,sample(s).k,tyres);
  let grass=0,rocks=0,grit=0;
  for(const w of tyres){
   if(w.kind==='grass')grass+=w.weight;
   else{
    rocks+=w.weight*(w.kind==='gravel'?1:w.kind==='soil'?.65:.43);
    grit+=w.weight*(w.kind==='gravel'?.42:w.kind==='soil'?.58:.76);
   }
  }
  if(grass)sound.prepareGrassSurface();
  sound.grassRoll(m.speed,grass,elapsed);
  sound.surface(m.speed,grit,dt,Math.min(1,loose*.62+rocks*.25));
  fx.update(dt,m.speed,m.rotation,brake,0,tyres);
 }
 return {update,stats:fx.stats,clear(){
  fx.clear();tyres.length=0;sound.grassRoll(0,0,0);sound.surface(0,0,.1);
 }};
}
