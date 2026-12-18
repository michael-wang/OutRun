/** UI cues ride the stage's existing effects bus, not the music level. */
export function playCheckpointCue(context:AudioContext,output:AudioNode,rivalBonus:boolean|'overtake'){
 if(context.state!=='running')return;
 const start=context.currentTime;
 const phrase=(notes:readonly number[],offset:number,kind:OscillatorType,step:number,level:number)=>{
  notes.forEach((pitch,index)=>{
   const t=start+offset+step*index,length=index===notes.length-1?.21:.105;
   const voice=context.createOscillator(),env=context.createGain();
   voice.type=kind;voice.frequency.value=pitch;
   env.gain.setValueAtTime(.001,t);
   env.gain.exponentialRampToValueAtTime(level,t+.012);
   env.gain.exponentialRampToValueAtTime(.001,t+length);
   voice.connect(env);env.connect(output);
   voice.onended=()=>{voice.disconnect();env.disconnect();};
   voice.start(t);voice.stop(t+length+.01);
  });
 };
 // A short 1-up ascent for a cleared gate; a higher, syncopated answer for a bonus.
 if(rivalBonus!=='overtake')phrase([523.25,659.25,783.99],0,'triangle',.078,.29);
 if(rivalBonus)phrase([1046.50,987.77,1318.51],rivalBonus==='overtake'?0:.33,'square',.066,.11);
}
