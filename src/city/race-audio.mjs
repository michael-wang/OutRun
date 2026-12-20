import {CivilianHorn} from '../civilian-horn';
import {PassBy,PassByMixer} from '../pass-by';
import {RoadsideImpactAudio} from '../arcade/roadside-impact-audio';
import {emergencyVoice} from '../arcade/emergency-voice';
import {rivieraVoice} from '../arcade/riviera-voice';
import {finishApplause} from '../arcade/finish-applause';
import {raceScore} from '../arcade/race-score.mjs';
import scoreUrl from './music/contagion-outrun.ogg?url';
import {resumeStageAudio} from '../stage-audio';
import {createStageSfxBus} from '../stage-sfx-setting';
import {cityRoadRoll} from './road-surface.mjs';
import {playCheckpointCue} from '../arcade/checkpoint-audio';

const settingKey='outrun.city.musicLevel';
export function savedMusicLevel(){
 try{const v=localStorage.getItem(settingKey);if(v!==null&&Number.isFinite(+v))return Math.max(0,Math.min(1,+v));}catch{}
 return .65;
}

export function cityRaceAudio(context,master,startingLevel,onState,sfxLevel,mix){
 const {drive,music:scoreBus}=mix.attach(context,master);
 const horn=new CivilianHorn();
 const {bus,setLevel:setSfxLevel}=createStageSfxBus(context,drive,sfxLevel);
 const gain=(to,value)=>{const g=context.createGain();g.gain.value=value;g.connect(to);return g;};
 const filter=(type,hz,q,to)=>{const f=context.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(to);return f;};
 const noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
 const data=noise.getChannelData(0);let seed=19;
 for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
 const player=rivieraVoice(context,bus,noise),passes=new PassBy(),passMixer=new PassByMixer(context,bus,noise);
 const roadsideImpact=new RoadsideImpactAudio(context,bus);let lastImpact;
 const aid=emergencyVoice(context,bus),responseVehicle=aid.responseVehicle;
 let endApplause;
 const music=raceScore(context,scoreBus,scoreUrl,settingKey,startingLevel,null);
 function unlock(){void resumeStageAudio(context).catch(()=>{});}
 function silenceRoad(){
  horn.silence();roadsideImpact.silence();player.silence();passes.suspend();passMixer.silence();responseVehicle(Infinity,0,0);
 }
 const changed=()=>onState?.(context.state);
 context.addEventListener('statechange',changed);changed();
 return {
  warnTraffic(time,car,d,x,impact=false){horn.play(context,bus,time,impact?time:car.hornAt,car.distance-d,car.lateral-x,car.type===2,impact);},
  preloadMusic:music.preload,checkpointCue(rivalBonus){playCheckpointCue(context,bus,rivalBonus);},
  celebrate(){endApplause=finishApplause(context,bus);},start(){endApplause?.();endApplause=undefined;unlock();mix.resume();music.start();},responseVehicle,
  pauseMenu(){mix.menu(silenceRoad);},
  pause(){
   if(mix.inMenu){music.reset();mix.reset();}else music.pause();
   silenceRoad();
  },
  resume(){unlock();mix.resume();music.resume();},unlock,setSfxLevel,setLevel:music.setLevel,scene:music.scene,
  resetPassBy(){passes.reset();passMixer.silence();},
  silencePassBy(){if(passes.voices.some(Boolean)){passes.suspend();passMixer.silence();}},
  passBy(time,distance,lateral,extent,actors,collisionId){passMixer.render(passes.update(time,distance,lateral,extent,actors,collisionId));},
  update(v,gas,rpm,traction,slip,running,brakeLock=0,station=0,coasting=false,civicApron=0){
   player.update(v,gas,rpm,traction,slip,running,brakeLock);
   const road=cityRoadRoll(station);player.road(v,running||coasting?1:0,0,Math.max(road.concrete,civicApron),road.joint);
  },
  impact(force,kind='vehicle'){
   lastImpact=kind;
   if(kind==='barrier'){roadsideImpact.play(force,'concrete');return;}
   const hit=context.createBufferSource(),bp=filter('bandpass',force>.45?650:1510,.8,bus);
   const env=gain(bp,0),t=context.currentTime;hit.buffer=noise;
   env.gain.setValueAtTime(.20+1.18*force,t);env.gain.exponentialRampToValueAtTime(.001,t+.10+.21*force);
   hit.connect(env);hit.onended=()=>{hit.disconnect();env.disconnect();bp.disconnect();};hit.start();hit.stop(t+.34);
  },
  state:()=>({context:context.state,lastImpact,passBy:passes.inspect(),...player.state(),...aid.state(),...music.state(),pauseMix:mix.inspect()}),
  dispose(){mix.dispose();roadsideImpact.silence();endApplause?.();aid.dispose();player.dispose();music.dispose();context.removeEventListener('statechange',changed);
   horn.reset();passMixer.dispose();bus.disconnect();}
 };
}
