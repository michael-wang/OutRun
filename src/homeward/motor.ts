import {MathUtils} from 'three';
import {tireRollVoice} from '../arcade/tire-roll-audio';
import {driftTrailIntensity} from '../tire-effects';
import {randomSource,sampleRate} from './acoustics';
import type {Drive} from './drive';

const {smoothstep}=MathUtils;
const tau=2*Math.PI;

// Two phase-locked recordings of the same synthetic firing sequence. At
// 6000 rpm one four-stroke cycle is 480 samples. Wrap the delayed exhaust
// pulses into the loop so the seam doesn't interrupt the exhaust train.
export function motorSamples(touring:boolean){
 const random=randomSource(625),cycle=sampleRate/50;
 const low=new Float32Array(cycle*96),high=new Float32Array(low.length);
 const firing=touring?[1,.74,.95,.81]:[1,.68,.86,.76,1,.58,.91,.71,.94,.62,.85,.83];
 const interval=cycle/firing.length;
 const impulse=Array.from({length:cycle},(_,i)=>{
  const t=i/sampleRate,u=tau*150*t;
  return {
   body:Math.sin(u)*Math.exp(-t*240)+.35*Math.sin(u*.5)*Math.exp(-t*185),
   port:Math.sin(4*u)*Math.exp(-t*690)+.42*Math.sin(8*u)*Math.exp(-t*1040),
   collector:(Math.sin(u)+.68*Math.sin(2*u)+.31*Math.sin(3*u))*Math.exp(-t*215),
   hiss:1.4*Math.exp(-t*660),
  };
 });
 let wander=0;
 for(let j=0;j<96*firing.length;j++){
  wander=.93*wander+(random()-.5)*.055;
  const strength=firing[j%firing.length]*(.84+random()*.32+wander);
  const at=Math.round((j+.09+.05*random()+wander)*interval);
  // Unequal paths to the two tailpipes, followed by collector reflections.
  const delay=j%2?Math.round(interval*.28):0;
  // Four successive pulses share a collector. Accenting its first pair
  // brings out the lower orders under the fast individual port cracks.
  const accent=touring?0:j%4===0?1.1:j%4===2?.61:0;
  for(let i=0;i<cycle;i++){
   const k=(at+i+low.length)%low.length,{body,collector,port,hiss}=impulse[i];
   low[k]+=strength*(body+accent*collector);
   high[(k+delay)%low.length]+=strength*(port+(random()-.5)*hiss);
  }
 }
 // Remove the pressure bias, then set the available energy per layer.
 for(const data of [low,high]){
  const mean=data.reduce((a,x)=>a+x,0)/data.length;
  const rms=Math.sqrt(data.reduce((a,x)=>a+(x-mean)**2,0)/data.length);
  for(let i=0;i<data.length;i++)data[i]=Math.tanh((data[i]-mean)*.39/rms)*.69;
 }
 return {low,high};
}

// The contact patch excites several broad rubber resonances. Short, irregular
// breaks in adhesion interrupt the hiss. Lock-up has more chatter than yaw.
export function frictionSample(locked:boolean){
 const out=new Float32Array(sampleRate*2),random=randomSource(locked?83:377);
 const bands=(locked?[[580,180,.48],[1010,68,.85],[1540,150,.35]]:[[758,51,.79],[957,35,.97],[1370,115,.38]])
  .map(([hz,width,level])=>{
   const r=Math.exp(-Math.PI*width/sampleRate);
   return {a:2*r*Math.cos(tau*hz/sampleRate),b:r*r,gain:level*Math.sin(tau*hz/sampleRate)*Math.sqrt(1-r),x:0,y:0};
  });
 let low=0,top=0,texture=0,goal=1,next=0;
 for(let i=0;i<out.length;i++){
  const n=random()*2-1;
  if(i>=next){
   next=i+Math.floor((.002+random()*(locked?.009:.023))*sampleRate);
   goal=.42+.77*random();
  }
  texture+=.018*(goal-texture);
  low+=.086*(n-low);top+=.68*(n-top);
  let sum=(top-low)*(locked?.85:.5);
  for(const b of bands){
   const sample=b.a*b.x-b.b*b.y+b.gain*n;
   b.y=b.x;b.x=sample;
   sum+=sample;
  }
  out[i]=Math.tanh(sum*texture)*Math.min(1,i/125,(out.length-1-i)/125);
 }
 return out;
}

export function motorMix(d:Drive,gas:number,lock:number,stones:number,wet:number,touring:boolean){
 const {m,gear}=d;
 const load=gas*gear.tractionFactor*(1-m.powerCut);
 const fast=smoothstep(m.speed,62,83);
 const pressure=touring||gear.gear!==6?0:load*fast*smoothstep(gear.rpm,5560,6970);
 const rubber=smoothstep(m.speed,3,22)*(1-.91*stones)*(1-.48*wet);
 const slide=driftTrailIntensity(m.rotation);
 return {load,pressure,slide:slide*rubber*(1-.65*lock),lock:lock*rubber,
  pan:-.43*Math.sign(m.rotation)*slide,wind:(m.speed/82)**2};
}

export function prepareMotor(touring:boolean){
 return {...motorSamples(touring),slide:frictionSample(false),brake:frictionSample(true)};
}

export function homewardMotor(ctx:BaseAudioContext,output:AudioNode,touring:boolean,samples=prepareMotor(touring)){
 const roll=tireRollVoice(ctx,output);
 function loop(data:Float32Array,out:AudioNode){
  const buffer=ctx.createBuffer(1,data.length,sampleRate);
  buffer.getChannelData(0).set(data);
  const source=ctx.createBufferSource(),level=ctx.createGain();
  source.buffer=buffer;source.loop=true;level.gain.value=0;
  source.connect(level).connect(out);
  return {source,gain:level.gain,rate:source.playbackRate};
 }
 const throat=ctx.createBiquadFilter(),pan=ctx.createStereoPanner();
 throat.type='lowpass';throat.Q.value=1.2;throat.connect(output);pan.connect(output);
 const exhaust=loop(samples.low,output),pipes=loop(samples.high,throat);
 const slide=loop(samples.slide,pan),brake=loop(samples.brake,output);
 const voices=[exhaust,pipes,slide,brake];
 const startAt=ctx.currentTime+.018;
 for(const v of voices)v.source.start(startAt);
 function set(p:AudioParam,value:number,lag=.035){p.setTargetAtTime(value,ctx.currentTime,lag);}
 return {
  update(d:Drive,gas:number,lock:number,stones:number,wet:number){
   const mix=motorMix(d,gas,lock,stones,wet,touring);
   const {m,gear}=d,{pressure,load}=mix;
   const rpm=gear.rpm/6000,now=ctx.currentTime;
   exhaust.rate.setTargetAtTime(rpm,now,.019);pipes.rate.setTargetAtTime(rpm,now,.019);
   set(exhaust.gain,.4+.65*load+.24*pressure);
   set(pipes.gain,(.074+load*(.14+.27*smoothstep(gear.rpm,2400,6800))+.29*pressure)*(touring?.62:1));
   set(throat.frequency,590+gear.rpm*.123+load*500+pressure*1340);
   set(pan.pan,mix.pan,.08);
   set(slide.gain,mix.slide*.59,.032);set(brake.gain,mix.lock*.62,.024);
   set(slide.rate,.965+.055*Math.min(1,m.speed/75),.12);
   set(brake.rate,.945+.088*Math.min(1,m.speed/75),.1);
   roll.update(m.speed,1,stones);
   return mix;
  },
  silence(){roll.silence();for(const v of voices)set(v.gain,0,.022);},
  state:()=>({exhaust:exhaust.gain.value,pipes:pipes.gain.value,tire:Math.max(slide.gain.value,brake.gain.value),
   slide:slide.gain.value,lock:brake.gain.value,rolling:roll.state()}),
  dispose(){
   roll.dispose();
   for(const v of voices){v.source.stop();v.source.disconnect();}
   throat.disconnect();pan.disconnect();
  },
 };
}
