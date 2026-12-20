/** A continuous song (null BPM) or four 12-bar score arrangements. Music time is
 * independent of race time. The pause menu leaves the looping voice running. */
export function raceScore(context,master,scoreUrl,settingKey,startingLevel,bpm){
 const output=context.createGain();output.gain.value=0;output.connect(master);
 const bar=bpm==null?null:240/bpm,blend=.077;
 let level=startingLevel,score=null,voice=null,active=false,disposed=false,offset=0,started=0;
 let section=0,wanted=0,switchAt=Infinity,pending=null;
 const controller=new AbortController(),voices=new Set();
 const length=()=>bar==null?(score?.duration??Infinity):12*bar;
 function volume(){
  const gain=output.gain,now=context.currentTime,current=gain.value;
  gain.cancelScheduledValues(now);gain.setValueAtTime(current,now);
  if(level)gain.setTargetAtTime(level*.80,now,.035);
  else gain.linearRampToValueAtTime(0,now+.035);
 }
 function phase(){return (offset+(voice?context.currentTime-started:0))%length();}
 function endVoice(v,t){if(!v)return;v.gain.gain.cancelScheduledValues(t);v.gain.gain.setValueAtTime(v.gain.gain.value,t);v.gain.gain.linearRampToValueAtTime(0,t+blend);v.src.stop(t+blend+.005);}
 function play(cross=false){
  if(disposed||!active||voice||!score||!level)return;
  const t=context.currentTime,src=context.createBufferSource(),gain=context.createGain();
  const sectionLength=length(),start=section*sectionLength;src.buffer=score;src.loop=true;src.loopStart=start;src.loopEnd=Math.min(score.duration,start+sectionLength);
  src.connect(gain);gain.connect(output);gain.gain.value=cross?0:1;if(cross)gain.gain.linearRampToValueAtTime(1,t+blend);
  const v={src,gain};voices.add(v);src.onended=()=>{voices.delete(v);src.disconnect();gain.disconnect();};
  voice=v;started=t;src.start(t,start+offset%sectionLength);volume();
 }
 function stop(){if(!voice)return;offset=phase();endVoice(voice,context.currentTime);voice=null;switchAt=Infinity;}
 function scene(index){
  if(bar==null)return; // Let an authored song keep its own phrase and dynamics.
  if(index!==wanted){wanted=index;switchAt=Infinity;}
  if(index===section)return;
  if(!voice){section=index;offset=0;return;}
  if(!Number.isFinite(switchAt))switchAt=context.currentTime+bar-phase()%bar;
  if(context.currentTime<switchAt)return;
  const overshoot=context.currentTime-switchAt;
  stop();section=index;offset=overshoot%bar;play(true);
 }
 function load(){
  if(score||pending||disposed)return pending;
  pending=fetch(scoreUrl,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Race score '+r.status);return r.arrayBuffer();}).then(d=>context.decodeAudioData(d)).then(buf=>{if(!disposed){score=buf;play();}}).catch(e=>{if(!disposed)console.warn('Race score unavailable',e);}).finally(()=>pending=null); return pending;
 }
 function setLevel(value){level=Math.max(0,Math.min(1,value));volume();
  if(active&&level){load();play();}
  try{localStorage.setItem(settingKey,String(level));}catch{}}
 return {preload(){return level?load():undefined;},start(){stop();offset=0;section=wanted=0;active=true;if(level){load();play();}},
  pause(){active=false;stop();},
  reset(){
   // The next grid removes menu attenuation. Do not unmask an outgoing crossfade.
   active=false;voice=null;offset=0;switchAt=Infinity;
   for(const v of voices){v.gain.disconnect();v.src.stop();}
  },
  resume(){active=true;if(level){load();play();}},setLevel,scene,
  state:()=>({active,musicLoaded:!!score,musicPlaying:!!voice,level,section,wanted,offset:phase()}),
  dispose(){disposed=true;active=false;controller.abort();stop();for(const v of voices){v.src.stop();v.gain.disconnect();}output.disconnect();}};
}