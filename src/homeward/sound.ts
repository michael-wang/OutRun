import {rollingSample,mixRoad,level as roadLevel} from './shoulder-sound';
import {setup,soundKeys} from './shoulder-settings';
import type {Contact} from './shoulder';
import {CivilianHorn} from '../civilian-horn';
import {homewardMotor,type prepareMotor} from './motor';
import {contactSample} from './contact-sound';
import {finishApplause} from '../arcade/finish-applause';
import {playCheckpointCue} from '../arcade/checkpoint-audio';
import {createStageSfxBus} from '../stage-sfx-setting';
import {PassBy,PassByMixer,type PassActor} from '../pass-by';
import {playerProjectedHalfWidth} from '../player-footprint';
import {rivalAudioMix} from '../rival-audio';
import {fireworks} from './celebration';
import {buildRiderYell} from '../arcade/bicycle-impact-voice';
import {birdSample,fireworkSample,nearbyFlight,noiseSample,rustleSample,sampleRate,surroundings,wheelMix} from './acoustics';
import type {Drive,Impact} from './drive';
import type {PursuitCar} from './rival';
import type {actors} from './traffic';

type Traffic=ReadonlyArray<Pick<ReturnType<typeof actors>['pool'][number],'halfX'|'type'|'s'|'x'|'active'|'hornAt'>>;
type Street={t:number;x:number;yaw:number;angle:number};
const clamp=(n:number)=>Math.min(1,Math.max(0,n));

// One graph per embedded stage. Only the short calls and bursts use one-shot sources.
export function homewardSound(ctx:AudioContext,level:number,touring:boolean,motor?:ReturnType<typeof prepareMotor>,output:AudioNode=ctx.destination){
 const horn=new CivilianHorn();
 const master=ctx.createGain();
 master.gain.value=0;master.connect(output);
 const {bus,setLevel}=createStageSfxBus(ctx,master,level);
 function target(p:AudioParam,value:number,lag=.055){p.setTargetAtTime(value,ctx.currentTime,lag);}
 function gain(output:AudioNode,value=0){
  const g=ctx.createGain();g.gain.value=value;g.connect(output);return g;
 }
 function buffer(data:Float32Array){
  const b=ctx.createBuffer(1,data.length,sampleRate);b.getChannelData(0).set(data);return b;
 }
 const noise=buffer(noiseSample());
 const playerLevel=touring?.145:.184;
 const playerBus=gain(bus,playerLevel),player=homewardMotor(ctx,playerBus,touring,motor);
 const passes=new PassBy(),whoosh=new PassByMixer(ctx,gain(bus,.35),noise);
 const nearby:PassActor[]=[];
 const reflections=gain(bus);
 let cues:GainNode|undefined;
 const delay=ctx.createDelay(.1),wall=ctx.createBiquadFilter();
 delay.delayTime.value=.073;wall.frequency.value=1750;
 playerBus.connect(delay).connect(wall).connect(reflections);
 const loops:AudioScheduledSourceNode[]=[];
 function wash(low:number,high:number,offset:number){
  const source=ctx.createBufferSource(),hi=ctx.createBiquadFilter(),lo=ctx.createBiquadFilter();
  const pan=ctx.createStereoPanner(),volume=gain(bus);
  hi.type='highpass';hi.frequency.value=low;lo.frequency.value=high;
  source.buffer=noise;source.loop=true;
  source.connect(hi).connect(lo).connect(pan).connect(volume);
  source.start(0,offset);loops.push(source);
  return {volume:volume.gain,pan:pan.pan,rate:source.playbackRate,cutoff:lo.frequency};
 }
 const surf=wash(70,690,.2),foam=wash(650,4400,1.34),rain=wash(470,6100,2.25);
 const spray=wash(2000,7800,.72),rumble=wash(55,510,1.78);
 const intake=wash(260,960,.93);
 const scrape=wash(135,2500,1.1);
 const left=wash(79,680,.46),right=wash(105,740,1.92);
 left.pan.value=-.84;right.pan.value=.84;
 const roads=soundKeys.map(key=>{
  const source=ctx.createBufferSource(),pan=ctx.createStereoPanner(),volume=gain(bus);
  source.buffer=buffer(rollingSample(key));source.loop=true;
  source.connect(pan).connect(volume);source.start();loops.push(source);
  return {key,volume:volume.gain,pan:pan.pan,rate:source.playbackRate,current:0};
 });
 const textures=[surf,foam,rain,spray,rumble,scrape,intake,left,right];
 // Speed-dependent tyre pulses at audio rate, independent of display FPS.
 const grooves=ctx.createOscillator(),depth=ctx.createGain();
 depth.gain.value=0;grooves.type='triangle';
 grooves.connect(depth).connect(rumble.volume);grooves.start();loops.push(grooves);
 // A separate, brighter bank of harmonics for the GT, following its own gearbox.
 const gt=ctx.createOscillator(),gtPan=ctx.createStereoPanner(),gtGain=gain(bus);
 gt.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(9),new Float32Array([0,.45,.8,.28,.31,.15,.26,.11,.05])));
 gt.connect(gtPan).connect(gtGain);gt.start();loops.push(gt);
 let gtLevel=0;
 function vehicles(d:Drive,r:PursuitCar|undefined,traffic:Traffic,street?:Street){
  const {m,elapsed}=d,s=street?.t??d.s,x=street?.x??m.lateral;
  nearby.length=0;
  for(let i=0;i<traffic.length;i++){
   const a=traffic[i];
   if(!a.active)continue;
   horn.play(ctx,bus,elapsed,a.hornAt,a.s-s,a.x-x,a.type==='bus'||a.type==='van'||a.type==='pickup');
   if(Math.abs(a.s-s)>52)continue;
   nearby.push({id:street?1000+i:i,type:a.type==='bus'?1:a.type==='van'?2:0,width:a.halfX*2,distance:a.s,lateral:a.x,visible:true});
  }
  if(r){
   nearby.push({id:-1-r.index,type:0,rival:true,distance:r.s,lateral:r.x,visible:true});
   const [mix]=rivalAudioMix({distance:s,lateral:m.lateral,speed:m.speed},[{
    id:String(r.index),distance:r.s,lateral:r.x,speed:r.speed,rpm:r.gear.rpm,slip:0,braking:r.braking,finishTime:null,
   }]);
   gtLevel=mix?mix.gain*(r.braking?.34:.56)*(.64+.36*r.gear.tractionFactor):0;
   if(mix){
    target(gt.frequency,mix.engineHz*1.35,.034);
    target(gtPan.pan,mix.pan,.036);
   }
  }else gtLevel=0;
  target(gtGain.gain,gtLevel,.04);
  const heading=street?street.yaw-street.angle:m.heading;
  whoosh.render(passes.update(elapsed,s,x,playerProjectedHalfWidth(heading+m.rotation),nearby));
 }
 const samples=new Map<string,AudioBuffer>(),shots=new Set<AudioBufferSourceNode>();
 function shot(key:string,make:()=>Float32Array,pan:number,volume:number,rate:number){
  let b=samples.get(key);
  if(!b){b=buffer(make());samples.set(key,b);}
  const source=ctx.createBufferSource(),side=ctx.createStereoPanner(),amp=gain(bus,volume);
  source.buffer=b;source.playbackRate.value=rate;side.pan.value=pan;
  source.connect(side).connect(amp);
  shots.add(source);
  source.onended=()=>{shots.delete(source);source.disconnect();side.disconnect();amp.disconnect();};
  source.start();
 }
 let active=false,lastFlight=-1,calls=0,burst=0,nextShell=0,hits=0;
 let lastHit:Impact|undefined;
 let rustles=0,pendingLeaves=0,leafPan=0,lastLift=-1,lastRustle=-1;
 let stopCheer:(()=>void)|undefined;
 function coast(s:number,time:number,speed:number,showers:boolean){
  const env=surroundings(s,time,speed,showers);
  target(surf.volume,env.surf*.147,.19);target(foam.volume,env.foam*.056,.15);
  target(surf.pan,env.seaPan-.17,.3);target(foam.pan,env.seaPan+.17,.3);
  target(rain.volume,env.rain*.045,.11);target(spray.volume,env.spray*.033,.075);
  target(reflections.gain,env.gallery*.43,.08);
  const flock=nearbyFlight(s);
  if(flock&&lastFlight!==flock.at){
   lastFlight=flock.at;calls++;
   shot(flock.kind,()=>birdSample(flock.kind),-.42*flock.direction,.049,.94+(flock.at%13)*.011);
  }
  return env;
 }
 function drive(d:Drive,gas:number,lock:number,contacts:readonly Contact[],rival:PursuitCar|undefined,traffic:Traffic,showers:boolean,lifted=0,pan=0,street?:Street){
  if(!active||ctx.state!=='running')return;
  const {s,m,gear,elapsed}=d,{speed}=m;
  const wheels=wheelMix(s,contacts);
  const env=coast(s,elapsed,speed,showers);
  for(const layer of roads){
   const mix=mixRoad(layer.key,speed,contacts);
   const value=setup.legacy?0:mix.volume;
   if(!value&&!layer.current)continue;
   target(layer.volume,layer.current=value,.038);
   target(layer.pan,mix.pan);target(layer.rate,.69+speed*.009,.09);
  }
  if(lifted){
   if(elapsed-lastLift>.19)pendingLeaves=leafPan=0;
   leafPan+=pan*lifted;
   pendingLeaves+=lifted;lastLift=elapsed;
   if(pendingLeaves>=4&&elapsed-lastRustle>.066){
    const variant=rustles++%3;
    shot('leaves'+variant,()=>rustleSample(variant),leafPan/pendingLeaves,
     (.04+.029*clamp(pendingLeaves/9))*clamp(speed/64)*(setup.legacy?1:roadLevel('leaf')),.77+speed*.003+variant*.047);
    pendingLeaves=leafPan=0;lastRustle=elapsed;
   }
  }
  const {load,pressure,wind}=player.update(d,gas,lock,setup.legacy?wheels.stones:0,env.spray);
  target(intake.volume,(touring?.043:.054)*load+pressure*.009);
  target(intake.cutoff,380+gear.rpm*.149+pressure*80);
  // The air on each side of the cockpit carries on after the throttle closes.
  const rush=wind*(touring?.074:.059)*(1-.64*env.gallery);
  const yaw=Math.max(-.38,Math.min(.38,m.heading+m.rotation));
  target(left.volume,rush*(1+yaw+.09*Math.sin(elapsed*4.6)),.12);
  target(right.volume,rush*(1-yaw+.1*Math.sin(elapsed*3.2)),.12);
  target(left.cutoff,470+wind*(touring?1120:545),.15);target(right.cutoff,520+wind*(touring?1270:624),.15);
  const pace=clamp((speed-1)/36);
  const strip=wheels.strip*pace;
  target(rumble.volume,strip*.168,.027);target(depth.gain,strip*.107,.027);
  target(grooves.frequency,Math.max(2,speed/2.25),.025);
  target(rumble.rate,.52+speed*.009,.05);target(rumble.pan,wheels.pan);
  target(scrape.volume,d.rub*.115,.034);
  if(d.rub>0){
   target(scrape.pan,d.edgeSide*.73);
   target(scrape.cutoff,d.rubKind==='rail'?4350:d.rubKind==='concrete'?1950:930);
   target(scrape.rate,.55+speed*.011);
  }
  vehicles(d,rival,traffic,street);
 }
 function clearRoad(arriving=false){
  playerBus.gain.cancelScheduledValues(ctx.currentTime);
  pendingLeaves=leafPan=0;
  if(arriving)target(playerBus.gain,0,.26);
  else player.silence();
  passes.suspend();whoosh.silence();
  gtLevel=0;target(gtGain.gain,0,.035);
  target(depth.gain,0,.023);
  for(const layer of roads)target(layer.volume,layer.current=0,.016);
  for(const layer of textures){
   if(arriving&&(layer===surf||layer===foam))continue;
   target(layer.volume,0,.06);
  }
  target(reflections.gain,0);
 }
 function pause(){
  horn.silence();
  active=false;target(master.gain,0,.012);clearRoad();
  stopCheer?.();stopCheer=undefined;
  cues?.disconnect();cues=undefined;
  for(const source of shots)source.stop();
  shots.clear();
 }
 return {
  drive,bus,
  start(volume:number){
   setLevel(volume);active=volume>0;target(master.gain,active?1:0,.02);
   target(playerBus.gain,playerLevel,.04);
   if(active)cues??=gain(bus,.58);
  },
  pause,
  reset(){pause();horn.reset();passes.reset();lastFlight=lastLift=lastRustle=-1;calls=burst=nextShell=hits=rustles=0;lastHit=undefined;},
  impact(hit:Impact,elapsed:number){
   if(!active||ctx.state!=='running')return;
   lastHit=hit;
   const {kind,force,side,glance}=hit,scrape=glance>.63,variant=hits++%3;
   const pan=side*(.24+.47*glance);
   if(hit.civilian)horn.play(ctx,bus,elapsed,elapsed,0,side*2,kind==='heavy',true);
   if(kind==='light')shot('rider',()=>buildRiderYell(sampleRate),pan,.29+.12*force,.92+.075*variant);
   const level=(.075+.395*clamp(force))*(kind==='light'?.74:kind==='curb'?.83:1);
   target(playerBus.gain,playerLevel*(1-.59*force),.008);
   playerBus.gain.setTargetAtTime(playerLevel,ctx.currentTime+.064,.092);
   shot(kind+Number(scrape)+variant,()=>contactSample(kind,scrape,variant),pan,level,
    1.07-.16*force+.033*variant);
  },
  cue(overtake:boolean){if(active&&cues)playCheckpointCue(ctx,cues,overtake?'overtake':false);},
  arrive(cheers:boolean){
   if(!active)return;
   clearRoad(true);
   if(cheers&&cues)stopCheer=finishApplause(ctx,cues);
  },
  resumeFinale(volume:number){
   active=volume>0;target(master.gain,active?1:0,.025);
  },
  finale(t:number){
   if(active){
    const swell=.7+.28*Math.sin(t*1.43-.9);
    target(surf.volume,.153*swell,.18);target(foam.volume,.053*swell,.14);
   }
   // Skip missed bursts when playback is blocked, even after a context resume.
   while(nextShell<fireworks.length&&fireworks[nextShell][0]+.13<=t){
    const [when,along,x,height]=fireworks[nextShell],variant=nextShell++%3;
    if(!active||ctx.state!=='running'||t-when>.27)continue;
    burst++;
    shot('flare'+variant,()=>fireworkSample(variant),x/128,.208-(along-140)*.00095,1.29-height*.0076);
   }
  },
  inspect:()=>({road:roads.map(r=>[r.key,r.current]),active,level:bus.gain.value,master:master.gain.value,player:player.state(),gtLevel,
   rumble:rumble.volume.value,surf:surf.volume.value,rain:rain.volume.value,spray:spray.volume.value,
   calls,burst,hits,lastHit,rustles,horns:horn.count,shots:shots.size,passes:passes.inspect()}),
  dispose(){
   pause();player.dispose();whoosh.dispose();
   for(const source of loops){source.stop();source.disconnect();}
   master.disconnect();
  },
 };
}
