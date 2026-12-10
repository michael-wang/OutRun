/** Local machinery layer, behind the ordinary shared FX volume/mute path. */
export class WorksiteAudio {
 private motor:OscillatorNode;
 private rumble:AudioBufferSourceNode;
 private low:BiquadFilterNode;
 private motorVolume:GainNode;
 private volume:GainNode;
 private pan:StereoPannerNode;
 private level=0;
 private stereo=0;
 constructor(private readonly context:AudioContext,bus:AudioNode,noise:AudioBuffer){
  this.low=context.createBiquadFilter();this.low.type='bandpass';this.low.frequency.value=260;this.low.Q.value=.86;
  this.motor=context.createOscillator();this.motor.type='triangle';this.motor.frequency.value=34;
  this.rumble=context.createBufferSource();this.rumble.buffer=noise;this.rumble.loop=true;
  this.motorVolume=context.createGain();this.motorVolume.gain.value=.63;
  this.volume=context.createGain();this.volume.gain.value=0;this.pan=context.createStereoPanner();
  this.motor.connect(this.motorVolume).connect(this.volume).connect(this.pan).connect(bus);
  this.rumble.connect(this.low).connect(this.volume);
  this.rumble.start();this.motor.start();
 }
 update(gain:number,pan:number,time:number,phase:number,compactor:boolean){
  const t=this.context.currentTime;
  const burst=Math.sin(time*(compactor?2.1:.92)+phase),base=compactor?48:37;
  const clatter=Math.max(0,Math.cos(time*(compactor?27:16)+phase))**4;
  this.level=gain*(.085+.026*burst+.021*clatter);
  this.stereo=pan;
  this.volume.gain.setTargetAtTime(this.level,t,.055);
  this.pan.pan.setTargetAtTime(pan,t,.055);
  this.motor.frequency.setTargetAtTime(base+burst*(compactor?3.7:6.7),t,.075);
  this.low.frequency.setTargetAtTime((compactor?152:285)+burst*54+clatter*182,t,.047);
 }
 silence(){this.level=0;this.stereo=0;this.volume.gain.setTargetAtTime(0,this.context.currentTime,.035);}
 inspect(){return {gain:this.level,pan:this.stereo};}
 dispose(){this.motor.stop();this.rumble.stop();}
}
