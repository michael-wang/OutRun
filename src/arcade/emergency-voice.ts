const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
export const EMERGENCY_AUDIBLE_METERS=135;

/** Project a horizontal world-space offset onto the driver's front/right axes. */
export function emergencyRelativePose(dx:number,dz:number,forwardX:number,forwardZ:number){
 const mag=Math.hypot(forwardX,forwardZ)||1;
 return {forward:(dx*forwardX+dz*forwardZ)/mag,side:(-dx*forwardZ+dz*forwardX)/mag};
}

/** The rear is slightly duller through the bodywork, even in mono or on speakers
 * where generic HRTF alone can be front/back ambiguous. */
export function emergencySpatialMix(forward:number,side:number){
 const range=Math.hypot(forward,side),front=range>.01?clamp(forward/range,-1,1):0;
 const pan=range>.01?clamp(side/range,-1,1):0;
 const rear=front<0?-front:0;
 return {range,pan,front,cutoff:2370+1830*Math.max(0,front)-1310*rear,
  gain:.235*Math.max(0,1-range/EMERGENCY_AUDIBLE_METERS)**1.65*(1-.12*rear)};
}

/** One positional cab siren per stage, allocated only on its first near pass. */
export function emergencyVoice(context:AudioContext,master:AudioNode){
 const gain=context.createGain(),air=context.createBiquadFilter(),spatial=context.createPanner();
 air.type='lowpass';air.Q.value=.65;air.frequency.value=2370;
 spatial.panningModel='HRTF';spatial.distanceModel='inverse';spatial.rolloffFactor=0;
 spatial.positionY.value=0;spatial.positionZ.value=-1;
 air.connect(spatial);spatial.connect(gain);gain.gain.value=0;gain.connect(master);
 let siren:OscillatorNode|null=null,sirenLevel=0,sirenPan=0,sirenFront=0,sirenCutoff=2370,lastResponse=-Infinity;
 function responseVehicle(forward:number,side:number,closing:number){
  const now=context.currentTime;
  if(!Number.isFinite(forward)||!Number.isFinite(side)||Math.hypot(forward,side)>=EMERGENCY_AUDIBLE_METERS){
   if(sirenLevel){sirenLevel=0;gain.gain.setTargetAtTime(0,now,.065);}
   return;
  }
  if(now-lastResponse<.045)return;lastResponse=now;
  if(!siren){
   siren=context.createOscillator();
   siren.setPeriodicWave(context.createPeriodicWave(new Float32Array(5),new Float32Array([0,.9,.23,.16,.07])));
   siren.connect(air);siren.start();
  }
  const mix=emergencySpatialMix(forward,side);
  sirenLevel=mix.gain;sirenPan=mix.pan;sirenFront=mix.front;sirenCutoff=mix.cutoff;
  // Web Audio's listener faces -Z: a car ahead has a negative source Z.
  spatial.positionX.setTargetAtTime(mix.pan,now,.065);
  spatial.positionZ.setTargetAtTime(mix.range>.01?-mix.front:-1,now,.065);
  air.frequency.setTargetAtTime(sirenCutoff,now,.08);gain.gain.setTargetAtTime(sirenLevel,now,.075);
  const drift=1+clamp(closing/340,-.08,.08);
  siren.frequency.setTargetAtTime((625+260*(.5-.5*Math.cos(now*Math.PI*1.43)))*drift,now,.035);
 }
 return {responseVehicle,state:()=>({sirenLevel,sirenPan,sirenFront,sirenCutoff}),dispose(){
  if(siren){siren.stop();siren.disconnect();}air.disconnect();spatial.disconnect();gain.disconnect();
 }};
}
