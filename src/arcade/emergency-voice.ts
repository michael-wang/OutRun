/** One positional cab siren per stage, allocated only on its first near pass. */
export function emergencyVoice(context:AudioContext,master:AudioNode){
 // A single softly pitched sweep follows the nearest active emergency beacon.
 const sirenGain=context.createGain(),pan=context.createStereoPanner();pan.connect(sirenGain);sirenGain.gain.value=0;sirenGain.connect(master);
 let siren:OscillatorNode|null=null,sirenLevel=0,sirenPan=0,lastResponse=-Infinity;
 function responseVehicle(distance:number,side:number,closing:number){
  const now=context.currentTime;
  if(!Number.isFinite(distance)){
   if(sirenLevel){sirenLevel=0;sirenGain.gain.setTargetAtTime(0,now,.065);}return;
  }
  if(now-lastResponse<.045)return;lastResponse=now;
  if(!siren){siren=context.createOscillator();siren.setPeriodicWave(context.createPeriodicWave(new Float32Array(5),new Float32Array([0,.9,.16,.12,.035])));siren.connect(pan);siren.start();}
  const proximity=Math.max(0,1-distance/135);
  sirenLevel=.235*proximity**1.65;sirenPan=Math.max(-.86,Math.min(.86,side/(5+distance*.22)));
  pan.pan.setTargetAtTime(sirenPan,now,.07);sirenGain.gain.setTargetAtTime(sirenLevel,now,.075);
  const drift=1+Math.max(-.08,Math.min(.08,closing/340));
  siren.frequency.setTargetAtTime((625+260*(.5-.5*Math.cos(now*Math.PI*1.43)))*drift,now,.035);
 }
 return {responseVehicle,state:()=>({sirenLevel,sirenPan}),dispose(){if(siren){siren.stop();siren.disconnect();}pan.disconnect();sirenGain.disconnect();}};
}
