/** Wet tyre rush, with a brighter slap on entry. Reuses the existing noise buffer and SFX bus. */
export class FordSplashAudio {
 private readonly source:AudioBufferSourceNode;
 private readonly bands:{filter:BiquadFilterNode;gain:GainNode}[];
 private strength=0;
 private level=0;
 private entries=0;
 constructor(private readonly ctx:AudioContext,bus:AudioNode,buffer:AudioBuffer){
  this.source=ctx.createBufferSource();this.source.buffer=buffer;this.source.loop=true;this.source.playbackRate.value=.91;
  this.bands=[[760,.68],[2250,.83],[3150,1.03]].map(([frequency,q])=>{
   const filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   filter.type="bandpass";filter.frequency.value=frequency;filter.Q.value=q;gain.gain.value=0;
   this.source.connect(filter).connect(gain).connect(bus);return {filter,gain};
  });
  this.source.start();
 }
 update(speed:number,wheels:number){
  const wet=Math.min(1,wheels/2.9)*Math.min(1,Math.max(0,(speed-2.5)/29));
  if(wet===0&&this.strength===0)return;
  const at=this.ctx.currentTime,entry=Math.max(0,wet-this.strength);
  const [body,foam,slap]=this.bands;
  body.gain.gain.setTargetAtTime(.63*wet,at,wet>0?.037:.075);
  foam.gain.gain.setTargetAtTime(.28*wet,at,wet>0?.052:.065);
  body.filter.frequency.setTargetAtTime(610+Math.min(50,speed)*8,at,.065);
  if(wet>.10&&entry>.11){
   const gain=slap.gain.gain;gain.cancelScheduledValues(at);
   gain.setTargetAtTime(Math.min(.47,entry*1.4),at,.012);gain.setTargetAtTime(0,at+.024,.061);this.entries++;
  }
  this.strength=wet;this.level=.63*wet;
 }
 silence(){
  this.strength=this.level=0;const t=this.ctx.currentTime;
  for(const {gain:{gain}} of this.bands){gain.cancelScheduledValues(t);gain.setTargetAtTime(0,t,.022);}
 }
 dispose(){this.source.stop();this.source.disconnect();for(const {filter,gain} of this.bands){filter.disconnect();gain.disconnect();}}
 inspect(){return {level:this.level,entries:this.entries};}
}
