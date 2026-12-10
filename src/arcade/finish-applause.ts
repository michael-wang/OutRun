/** A brief original stereo bank of handclaps with two little crowd calls.
 * Generated only when a real finish arrives. All channels obey the stage master. */
export const FINISH_APPLAUSE_SECONDS=2.05;
export function finishApplause(context: AudioContext, master: AudioNode) {
 if(context.state!=='running')return ()=>{};
 const rate=16000,duration=FINISH_APPLAUSE_SECONDS,buffer=context.createBuffer(2,Math.ceil(rate*duration),rate);
 let seed=89;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let ch=0;ch<2;ch++){
  const pcm=buffer.getChannelData(ch);
  for(let person=0;person<8;person++){
   for(let t=rand()*.34;t<1.84;t+=.21+rand()*.15){
    const at=Math.floor(t*rate);let last=0;
    for(let i=0;i<930;i++){const noise=rand()*2-1,dt=i/rate;pcm[at+i]+=(noise-last*.78)*Math.exp(-dt*100)*.105*(1-t/2.24);last=noise;}
   }
  }
  for(let i=0;i<rate*.85;i++){
   const t=i/rate,u=t/.85,env=Math.sin(Math.PI*u)**2,f=ch?445:540;
   pcm[i+Math.floor(rate*(ch?.13:.37))]+=.065*env*(Math.sin(2*Math.PI*f*(t+.13*t*t))+.23*Math.sin(4*Math.PI*f*(t+.13*t*t)));
  }
 }
 const src=context.createBufferSource();src.buffer=buffer;src.connect(master);src.onended=()=>src.disconnect();src.start();
 return ()=>{src.stop();src.disconnect();};
}
