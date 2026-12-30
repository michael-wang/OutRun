import {contact,exchange,stagger} from './practice-catch';
import {fileGap,interval,team,type practiceTrip} from './practice-trip';

// Short, dry effects on the existing SFX bus. Queue nothing across a
// pause or restart. Cross each contact on the same clock as its pose.
export function practiceFoley(ctx:AudioContext,out:AudioNode,signal:AbortSignal){
 const active=new Map<AudioBufferSourceNode,StereoPannerNode>();
 let previous=-1,seed=152;
 function sound(length:number,render:(t:number,noise:number)=>number){
  const b=ctx.createBuffer(1,Math.ceil(length*ctx.sampleRate),ctx.sampleRate),v=b.getChannelData(0);
  let low=0;
  for(let i=0;i<v.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const t=i/b.sampleRate;
   low+=.32*(seed/2147483648-1-low);
   v[i]=Math.min(1,t*1400,(length-t)*90)*render(t,low);
  }
  return b;
 }
 const step=sound(.137,(t,n)=>(.13*n+.047*Math.sin(t*851))*Math.exp(-29*t));
 const leather=sound(.24,(t,n)=>.34*n*Math.exp(-34*t)+.096*Math.sin(1210*t+3*Math.sin(71*t))*Math.exp(-37*t)+.08*n*Math.exp(-16*t));
 const latch=sound(.21,(t,n)=>.23*n*Math.exp(-43*t)+.104*Math.sin(480*t)*Math.exp(-21*t)+.15*n*Math.exp(-86*Math.abs(t-.048)));
 const slide=sound(.55,(t,n)=>n*(.085+.035*Math.sin(t*73))*Math.sin(t*5.71));
 function remove(src:AudioBufferSourceNode){
  src.onended=null;src.disconnect();active.get(src)?.disconnect();active.delete(src);
 }
 function stop(){
  for(const src of active.keys()){src.stop();remove(src);}
 }
 signal.addEventListener('abort',stop,{once:true});
 function update(trip:ReturnType<typeof practiceTrip>){
  const {phase,seconds:t}=trip.read(),c=trip.cues;
  if(!trip.dwelling()){if(previous>=0){stop();previous=-1;}return;}
  if(t<previous){stop();previous=-1;}
  function hit(at:number,buffer:AudioBuffer,pan=0,rate=1){
   if(previous>=at||t<at||t-at>.14)return;
   const src=ctx.createBufferSource(),side=ctx.createStereoPanner();
   side.pan.value=pan;src.buffer=buffer;src.playbackRate.value=rate;
   src.connect(side).connect(out);active.set(src,side);src.onended=()=>remove(src);src.start();
  }
  const school=phase==='boarding';
  hit(.055,latch,.21);hit(.103,slide,.28);
  const close=school?c.board-.8:c.lastStep+.76;
  hit(close,slide,.24,1.1);hit(close+.62,latch,.25,.84);
  for(let i=0;i<team;i++){
   const at=(school?c.first-.41:c.stepOff+.54)+i*interval;
   hit(at,step,.18,.89+(i%3)*.112);
   hit(at+.22,step,.24,1.16-(i%4)*.09);
   if(!school){
    hit(c.leave+i*fileGap,step,(i-3.5)*.081,1+i*.031);
    for(let j=1;j<3;j++)hit(c.leave+i*fileGap+j*.184,step,.039*i,1.2-i*.033);
   }
  }
  if(!school)for(let j=0;j<3;j++)for(let i=0;i<4;i++){
   hit(c.practice+i*stagger+contact+j*exchange,leather,j%2?.49:-.47,.87+i*.1);
  }
  previous=t;
 }
 return {update,stop};
}
