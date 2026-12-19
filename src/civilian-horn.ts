// A short, two-note electric horn. The listener limits overlapping warnings,
// while each driver's cooldown is tracked in simulation time.
export class CivilianHorn {
 private last=-Infinity;
 private lastWasImpact=false;
 private voices=new Set<OscillatorNode>();
 count=0;
 play(ctx:AudioContext|undefined,bus:AudioNode|undefined,time:number,at:number|undefined,dz:number,dx:number,heavy=false,impact=false){
  if(at===undefined||time<at||time-at>.28||!ctx||!bus||ctx.state!=='running')return;
  const age=time>=this.last?time-this.last:Infinity;
  if(Math.abs(dz)>94||age<.85&&(!impact||this.lastWasImpact))return;
  // Leave room for the impact transient and any warning already sounding.
  // Schedule on the audio clock so pause/reset can cancel the pending notes.
  const delay=impact?Math.max(.145,.49-age):0;
  this.last=time;this.lastWasImpact=impact;this.count++;
  const t=ctx.currentTime+delay,pan=ctx.createStereoPanner(),volume=ctx.createGain();
  pan.pan.value=Math.max(-.86,Math.min(.86,dx/(4+.14*Math.abs(dz))));
  volume.connect(pan).connect(bus);
  const peak=(impact?.17:.13)/(1+(dz/40)**2);
  const g=volume.gain;
  g.setValueAtTime(0,t);
  const beep=(start:number,length:number)=>{
   g.linearRampToValueAtTime(peak,start+.012);
   g.linearRampToValueAtTime(.83*peak,start+length);
   g.linearRampToValueAtTime(0,start+length+.022);
  };
  beep(t,heavy?.32:.13);
  if(!heavy){g.setValueAtTime(0,t+.206);beep(t+.206,.16);}
  const wave=ctx.createPeriodicWave(new Float32Array(8),new Float32Array([0,.52,.84,.34,.23,.16,.06,.09]));
  for(const hz of heavy?[319,398]:[414,508]){
   const v=ctx.createOscillator();
   v.setPeriodicWave(wave);v.frequency.value=hz;
   v.connect(volume);this.voices.add(v);
   v.onended=()=>{this.voices.delete(v);v.disconnect();};
   v.start(t);v.stop(t+.41);
  }
 }
 silence(){
  for(const v of this.voices){v.disconnect();v.stop();}
  this.voices.clear();
 }
 reset(){this.silence();this.last=-Infinity;this.lastWasImpact=false;this.count=0;}
}
