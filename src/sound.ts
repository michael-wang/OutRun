import {playCheckpointCue} from './arcade/checkpoint-audio';
import {RoadsideImpactAudio} from './arcade/roadside-impact-audio';
import {EMERGENCY_AUDIBLE_METERS,emergencyVoice,type emergencyRelativePose} from './arcade/emergency-voice';
import {rivieraExhaustHz,rivieraVoice} from './arcade/riviera-voice';
import {finishApplause} from './arcade/finish-applause';
import {PauseAudio} from './arcade/pause-audio';
import {raceScore} from './arcade/race-score.mjs';
import scoreUrl from './assets/music/sarsaparilla-outrun.ogg?url';
import {peekStageAudio, resumeStageAudio, takeStageAudio} from './stage-audio';
import {clampSfxLevel,createStageSfxBus} from './stage-sfx-setting';
import {WorksiteAudio} from './worksite-audio';
import {FordSplashAudio} from './mountain/ford-splash-audio';
import {BicycleImpactVoice} from './arcade/bicycle-impact-voice';
import type {RaceStartSignal} from './race-start-signals';
import {PassBy,PassByMixer,type PassActor,type PassId} from './pass-by';
import {RivalAudio,type RivalAudioState,type RivalAudioListener} from './rival-audio';
import type {RivalState} from './rival-race';
import type {TrafficActor} from './traffic';
import {SkidFeedback} from './skid-feedback';
import nicePassUrl from './assets/passenger-nice-pass.mp3?url';
import yesUrl from './assets/passenger-yes.mp3?url';
import clapUrl from './assets/passenger-palm.wav?url';
import type {Cheer} from './passenger-cheer';
const passengerClips={applause:nicePassUrl,wave:yesUrl,clap:clapUrl} as const;
type PassengerCue=Cheer|'clap';
/** Audio is unlocked by a user gesture. */
import {CivilianHorn} from './civilian-horn';
export class EngineSound {
  private civilianHorn=new CivilianHorn();
  warnTraffic(time:number,at:number|undefined,dz:number,dx:number,heavy:boolean,impact=false){
    if(!this.muted)this.civilianHorn.play(this.context,this.effects?.bus,time,at,dz,dx,heavy,impact);
  }
  private listenerSpeed=0;

 private alpineNoise?:GainNode[];private alpineCallAt=-Infinity;private alpineLast=-1;
 alpineAmbience(t:number,z:number,active:boolean){
  const c=this.context,b=this.effects?.bus,n=this.soundNoise;if(!c||!b||!n)return;
  if(!active||this.muted){for(const g of this.alpineNoise??[])g.gain.setTargetAtTime(0,c.currentTime,.11);return;}
  if(!this.alpineNoise){this.alpineNoise=[0,1,2].map(i=>{const v=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();v.buffer=n;v.loop=true;v.playbackRate.value=[.47,.81,1.05][i];f.type=i===0?'lowpass':'bandpass';f.frequency.value=[420,790,1250][i];f.Q.value=[.6,1.5,1.2][i];g.gain.value=0;v.connect(f).connect(g).connect(b);v.start(0,.39*i);return g;});}
  if(t<this.alpineLast)this.alpineCallAt=-Infinity;this.alpineLast=t;
  const focus=(a:number,w:number)=>{const x=Math.max(0,1-Math.abs(z-a)/w);return x*x*(3-2*x);};
  const meadow=focus(274,175),summit=focus(850,135),valley=focus(1070,490);
  const levels=[(.017+.030*valley)*(1+.26*Math.sin(2.1*t)),meadow*.025,summit*.024*(1+.25*Math.sin(t*5.1))];
  this.alpineNoise.forEach((g,i)=>g.gain.setTargetAtTime(levels[i],c.currentTime,.23));
  if(t-this.alpineCallAt>2.9 && (meadow>.48||valley>.51)){
   this.alpineCallAt=t;const sheep=meadow>.55;for(let k=0;k<(sheep?1:3);k++){const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter(),at=c.currentTime+k*.105,d=sheep?.32:.10;
   o.type=sheep?'triangle':'sine';const pitch=sheep?384:1580+k*240;o.frequency.setValueAtTime(pitch,at);o.frequency.exponentialRampToValueAtTime(pitch*(sheep?.69:1.95),at+d*.6);o.frequency.exponentialRampToValueAtTime(pitch*.84,at+d);
   f.type='lowpass';f.frequency.value=sheep?1120:3600;g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(sheep?.022:.013,at+.024);g.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(f).connect(g).connect(b);o.onended=()=>{o.disconnect();f.disconnect();g.disconnect()};o.start(at);o.stop(at+d+.008);}
  }
 }


  private aid?:ReturnType<typeof emergencyVoice>;
  readonly passes=new PassBy();
  private passMixer?:PassByMixer;
  private rivalAudio?:RivalAudio;
  private readonly rivalInputs:RivalAudioState[]=[];
  private readonly passActors:PassActor[]=[];
  private context?: AudioContext;
  private master?: GainNode;
  private effects?:ReturnType<typeof createStageSfxBus>;
  private sfxLevel=1;
  private worksite?:WorksiteAudio;
  private fordWater?:FordSplashAudio;
  private bicycleVoice?:BicycleImpactVoice;
  private soundNoise?:AudioBuffer;
  configureSfx(level:number){this.sfxLevel=clampSfxLevel(level);this.effects?.setLevel(this.sfxLevel);}
  readonly mix=new PauseAudio();
  private score?:ReturnType<typeof raceScore>;
  private musicWanted=false;
  private endApplause?:()=>void;
  celebrate(){if(this.context&&this.effects&&!this.muted)this.endApplause=finishApplause(this.context,this.effects.bus);}
  private musicLevel=.59;
  musicScene(section:number){this.score?.scene(section);}
  preloadRaceMusic(){void this.score?.preload();}
  configureMusic(level:number){this.musicLevel=Math.max(0,Math.min(1,level));this.score?.setLevel(this.musicLevel);}
  startMusic(fresh:boolean){this.mix.resume();this.endApplause?.();this.endApplause=undefined;this.musicWanted=true;if(fresh)this.score?.start();else this.score?.resume();}

  private passengerBuffers=new Map<PassengerCue,AudioBuffer>();
  private loadingClips=new Map<PassengerCue,Promise<void>>();
  private passengerSources=new Set<AudioBufferSourceNode>();
  private readonly raceSignalVoices=new Set<OscillatorNode>();
  private readonly raceSignalHistory:RaceStartSignal[]=[];
  private playerVoice?:ReturnType<typeof rivieraVoice>;
  private analyser?: AnalyserNode;
  private roadsideImpact?:RoadsideImpactAudio;private impactCount=0;
  private grassGain?:GainNode;private grassLevel=0;
  private crashGain?:GainNode;private crunchGain?:GainNode;private gravelGain?:GainNode;private thump?:OscillatorNode;private crunchFilter?:BiquadFilterNode;private gravelLevel=0;private coneHitCount=0;private lastImpact:'vehicle'|'guardrail'|'concrete'|'soft'|'cone'|'wildlife'|undefined;
  private leafGain?:GainNode;private leafLevel=0;
  private muted = false;
  private engineHz = 42;
  private engineRpm = 1000;
  private engineGear = 1;
  private skidLevel = 0;
  private windLevel = 0;
  private active = false;
  readonly skidFeedback=new SkidFeedback();
  constructor(private readonly onContextStateChange: () => void = () => {},
    private readonly routeScore?:(ctx:AudioContext,bus:GainNode,level:number,mix:PauseAudio)=>ReturnType<typeof raceScore>|undefined) {}
  get cueContext() { return this.context ?? peekStageAudio(); }
  get contextState() { return this.context?.state ?? 'locked'; }

  async unlock(waitForPassenger=false, activated?: boolean) {
    if (!this.context) {
      const context = this.context = takeStageAudio() ?? new AudioContext();
      context.addEventListener('statechange', this.onContextStateChange);
      this.master = context.createGain();
      const {music,drive}=this.mix.attach(context,this.master);
      const {bus}=this.effects=createStageSfxBus(context,drive,this.sfxLevel);
      this.aid=emergencyVoice(context,bus);
      this.score=this.routeScore?.(context,music,this.musicLevel,this.mix)
        ??raceScore(context,music,scoreUrl,'outrun.coast.musicLevel',this.musicLevel,null);
      if(this.musicWanted)this.score.start();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.analyser = context.createAnalyser();
      this.analyser.fftSize = 256;
      this.master.connect(this.analyser);
      this.analyser.connect(context.destination);
      const buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate),data=buffer.getChannelData(0);
      let seed=19;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
      this.soundNoise=buffer;
      // Preserve the original engine/music balance at 100% effects.
      this.playerVoice=rivieraVoice(context,bus,buffer,.20/.35);
      this.roadsideImpact=new RoadsideImpactAudio(context,bus);
      this.thump=context.createOscillator();this.thump.type='sine';this.thump.frequency.value=65;this.crashGain=context.createGain();this.crashGain.gain.value=0;this.thump.connect(this.crashGain);this.crashGain.connect(bus);this.thump.start();
      const crunch=context.createBufferSource();crunch.buffer=buffer;crunch.loop=true;this.crunchFilter=context.createBiquadFilter();this.crunchFilter.type='lowpass';this.crunchFilter.frequency.value=1400;this.crunchGain=context.createGain();this.crunchGain.gain.value=0;crunch.connect(this.crunchFilter);this.crunchFilter.connect(this.crunchGain);this.crunchGain.connect(bus);crunch.start();
      const gravel=context.createBufferSource();gravel.buffer=buffer;gravel.loop=true;gravel.playbackRate.value=.71;const gravelLow=context.createBiquadFilter(),gravelHigh=context.createBiquadFilter();gravelLow.type='lowpass';gravelLow.frequency.value=1250;gravelHigh.type='highpass';gravelHigh.frequency.value=125;this.gravelGain=context.createGain();this.gravelGain.gain.value=0;gravel.connect(gravelHigh);gravelHigh.connect(gravelLow);gravelLow.connect(this.gravelGain);this.gravelGain.connect(bus);gravel.start();
      const leaves=context.createBufferSource(),rustle=context.createBiquadFilter();leaves.buffer=buffer;leaves.loop=true;leaves.playbackRate.value=1.36;
      rustle.type='bandpass';rustle.frequency.value=2580;rustle.Q.value=.86;this.leafGain=context.createGain();this.leafGain.gain.value=0;
      leaves.connect(rustle);rustle.connect(this.leafGain);this.leafGain.connect(bus);leaves.start(0,1.35);
      // Two persistent, silent-by-default noise voices. No sample copying or per-pass node allocation.
      this.passMixer=new PassByMixer(context,bus,buffer);
      this.rivalAudio=new RivalAudio(context,bus,buffer);
    }
    const context=this.context;
    for(const cue of Object.keys(passengerClips) as PassengerCue[]){
      if(this.passengerBuffers.has(cue)||this.loadingClips.has(cue))continue;
      const loaded=fetch(passengerClips[cue]).then(response=>{
        if(!response.ok)throw Error('Passenger clip unavailable');
        return response.arrayBuffer();
      }).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{this.passengerBuffers.set(cue,buffer);})
        .catch(()=>{}).finally(()=>this.loadingClips.delete(cue));
      this.loadingClips.set(cue,loaded);
    }
    await resumeStageAudio(context, activated);
    if(waitForPassenger)await Promise.all(this.loadingClips.values());
  }
  /** Familiar 3 low countdown ticks and a higher, sustained GO chime.
   * Generated in Web Audio, so there are no new assets or per-frame audio work. */
  raceStartCue(signal:RaceStartSignal,tone:'classic'|'soft'='classic'):boolean{
    if(this.muted)return true;
    const ctx=this.context,master=this.effects?.bus;
    if(!ctx||!master||ctx.state!=='running')return false;
    const go=signal==='GO',now=ctx.currentTime;
    const soft=go&&tone==='soft';
    const duration=go?.45:.18,frequency=soft?660:go?980:510;
    const peak=soft?.16:go?.28:.24;
    const gain=ctx.createGain();
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(peak,now+(soft?.035:.01));
    gain.gain.setValueAtTime(peak,now+(soft?.115:go?.23:.075));
    gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    gain.connect(master);
    for(const harmonic of [1,2]){
      const oscillator=ctx.createOscillator();
      oscillator.type=harmonic===1&&!soft?'triangle':'sine';
      oscillator.frequency.setValueAtTime(frequency*harmonic,now);
      if(go)oscillator.frequency.linearRampToValueAtTime(frequency*harmonic*(soft?1.045:1.09),now+.13);
      const voiceLevel=ctx.createGain();voiceLevel.gain.value=harmonic===1?1:soft?.05:.20;
      oscillator.connect(voiceLevel);voiceLevel.connect(gain);
      this.raceSignalVoices.add(oscillator);
      oscillator.onended=()=>{this.raceSignalVoices.delete(oscillator);oscillator.disconnect();voiceLevel.disconnect();
        if(this.raceSignalVoices.size===0)gain.disconnect();};
      oscillator.start(now);oscillator.stop(now+duration+.02);
    }
    this.raceSignalHistory.push(signal);
    if(this.raceSignalHistory.length>12)this.raceSignalHistory.shift();
    return true;
  }
  checkpointCue(rivalBonus:boolean){
    if(this.context&&this.effects&&!this.muted)playCheckpointCue(this.context,this.effects.bus,rivalBonus);
  }
  resetRaceStartCues(){this.raceSignalHistory.length=0;}
  warmBicycleImpactCue(){
    if(!this.context||!this.effects||this.context.state==='closed')return;
    this.bicycleVoice??=new BicycleImpactVoice(this.context,this.effects.bus);
    this.bicycleVoice.warm();
  }
  bicycleImpactCue(actor:number,strength:number,side:number){
    if(!this.muted&&this.context?.state==='running')this.bicycleVoice?.play(actor,strength,side);
  }
  resetBicycleImpactCues(){this.bicycleVoice?.reset();}
  impact(strength:number,kind:'vehicle'|'guardrail'|'concrete'|'soft'|'wildlife'='guardrail'){
    this.impactCount++;this.lastImpact=kind;if(!this.context)return;const now=this.context.currentTime;
    const envelope=(gain:GainNode,peak:number,life:number)=>{const g=gain.gain;g.cancelScheduledValues(now);g.setValueAtTime(peak,now);g.exponentialRampToValueAtTime(.001,now+life);g.setValueAtTime(0,now+life+.01);};
    if(kind==='guardrail'){
      this.roadsideImpact?.play(strength,'steel');
    }else if(kind==='wildlife'){
      this.thump!.frequency.cancelScheduledValues(now);
      this.thump!.frequency.setValueAtTime(59+32*strength,now);
      this.thump!.frequency.exponentialRampToValueAtTime(32,now+.16);
      this.crunchFilter!.frequency.setValueAtTime(360+100*strength,now);
      envelope(this.crashGain!,.18+.29*strength,.19);
      envelope(this.crunchGain!,.06+.07*strength,.065);
    }else if(kind==='soft'){
      // Invisible boundary: low, dry tire/shoulder thud. NEVER a metal ring.
      this.thump!.frequency.cancelScheduledValues(now);
      this.thump!.frequency.setValueAtTime(85+20*strength,now);
      this.thump!.frequency.exponentialRampToValueAtTime(36,now+.14);
      envelope(this.crashGain!,.12+.14*strength,.13);
    }else{
      const concrete=kind==='concrete';
      this.thump!.frequency.cancelScheduledValues(now);
      this.thump!.frequency.setValueAtTime(concrete?78+22*strength:115+25*strength,now);
      this.thump!.frequency.exponentialRampToValueAtTime(concrete?35:42,now+.16);
      this.crunchFilter!.frequency.setValueAtTime(concrete?580+550*strength:900+1700*strength,now);
      envelope(this.crashGain!,concrete?.28+.36*strength:.5+.7*strength,concrete?.17:.20);
      envelope(this.crunchGain!,concrete?.12+.28*strength:.35+.7*strength,concrete?.10:.12+.10*strength);
    }
  }
  /** Short plastic clatter; reuse the already-running noise and low thump voices. */
  coneHit(speed:number){
    this.coneHitCount++;this.lastImpact='cone';
    if(!this.context)return;
    const now=this.context.currentTime,p=Math.max(.2,Math.min(1,speed/75));
    const crack=this.crunchGain!.gain,thud=this.crashGain!.gain;
    this.crunchFilter!.frequency.setValueAtTime(2300+1400*p,now);
    crack.cancelScheduledValues(now);crack.setValueAtTime(.3+.5*p,now);
    crack.exponentialRampToValueAtTime(.001,now+.13);crack.setValueAtTime(0,now+.145);
    this.thump!.frequency.cancelScheduledValues(now);
    this.thump!.frequency.setValueAtTime(140+60*p,now);
    this.thump!.frequency.exponentialRampToValueAtTime(64,now+.13);
    thud.cancelScheduledValues(now);thud.setValueAtTime(.09+.18*p,now);
    thud.exponentialRampToValueAtTime(.001,now+.12);thud.setValueAtTime(0,now+.13);
  }
  surface(speed:number,offRoadWheels:number,dt:number,gravel=0,concrete=0,joint=0,roadContact=1){
    const pace=this.active&&speed>3?Math.min(1,speed/42):0;
    // Preserve the separate shoulder wash; this is not the rolling road voice.
    const target=pace*Math.min(1,offRoadWheels/2)*.64;
    this.gravelLevel+=(target-this.gravelLevel)*(1-Math.exp(-Math.max(0,dt)/.055));
    if(this.context)this.gravelGain?.gain.setTargetAtTime(target,this.context.currentTime,.055);
    this.playerVoice?.road(speed,this.active?roadContact:0,gravel,concrete,joint);
  }
  leafRoll(speed:number,wheels:number,time:number){
    this.leafLevel=this.active?Math.min(1,wheels*.32)*Math.min(1,speed/37)*(.2+.08*Math.sin(time*41)**2):0;
    if(this.context)this.leafGain?.gain.setTargetAtTime(this.leafLevel,this.context.currentTime,.045);
  }
  prepareGrassSurface(){
    if(this.grassGain||!this.context||!this.effects||!this.soundNoise)return;
    const c=this.context,source=c.createBufferSource(),filter=c.createBiquadFilter();
    source.buffer=this.soundNoise;source.loop=true;source.playbackRate.value=1.47;
    filter.type='bandpass';filter.frequency.value=3650;filter.Q.value=.68;
    this.grassGain=c.createGain();this.grassGain.gain.value=0;
    source.connect(filter);filter.connect(this.grassGain);this.grassGain.connect(this.effects.bus);source.start(0,.41);
  }
  grassRoll(speed:number,wheels:number,time:number){
    this.grassLevel=this.active?Math.min(1,wheels*.56)*Math.min(1,speed/32)*(.32+.12*Math.sin(time*29)**2):0;
    if(this.context)this.grassGain?.gain.setTargetAtTime(this.grassLevel,this.context.currentTime,.035);
  }
  /** Merge rival whooshes into the existing two-voice, capped traffic pass-by bus. */
  passBy(time:number,distance:number,lateral:number,extent:number,actors:readonly TrafficActor[],collisionId?:number,rivals:readonly RivalState[]=[],aidPose?:(actor:TrafficActor)=>ReturnType<typeof emergencyRelativePose>){
    const nearby=this.passActors;nearby.length=0;
    let nearest=EMERGENCY_AUDIBLE_METERS,ahead=Infinity,side=0,closing=0;
    for(const actor of actors){
      nearby.push(actor);
      if(!actor.emergency||!actor.visible)continue;
      const pose=aidPose?.(actor)??{forward:actor.distance-distance,side:actor.lateral-lateral};
      const range=Math.hypot(pose.forward,pose.side);
      if(range<nearest){nearest=range;ahead=pose.forward;side=pose.side;closing=pose.forward/Math.max(1,range)*(this.listenerSpeed-actor.speed);}
    }
    this.aid?.responseVehicle(ahead,side,closing);
    for(let i=0;i<rivals.length;i++){
      const row=rivals[i];
      if(row.finishTime!==null||Math.abs(row.distance-distance)>90)continue;
      nearby.push({id:-10000-i,type:0,distance:row.distance,lateral:row.lateral,visible:true,rival:true});
    }
    this.spatialPass(time,distance,lateral,extent,nearby,collisionId);
  }
  spatialPass(time:number,distance:number,lateral:number,extent:number,actors:readonly PassActor[],collisionId?:PassId){
    this.passMixer?.render(this.passes.update(time,distance,lateral,extent,actors,collisionId));
  }
  /** Spatial audio is a presentation layer: the player and Rival physics are untouched. */
  rivals(rivals:readonly RivalState[],listener:RivalAudioListener,burnout=false,playing=true){
    if(!this.rivalAudio)return;
    const states=this.rivalInputs;states.length=0;
    for(const r of rivals)states.push({
      id:r.entry.id,distance:r.distance,lateral:r.lateral,speed:r.speed,
      rpm:r.gearbox.rpm,slip:r.slip,braking:r.braking,finishTime:r.finishTime,
    });
    this.rivalAudio.update(listener,states,burnout,playing&&this.active&&!this.muted);
  }
  resetPassBy(){this.passes.reset();this.silencePasses();}
  suspendPassBy(){if(this.passes.voices.some(Boolean))this.silencePasses();}
  passengerCue(kind:PassengerCue,preview=false){
    const context=this.context,buffer=this.passengerBuffers.get(kind);
    const bus=this.effects?.bus;
    if(!context||!bus||!buffer||this.muted||(!this.active&&!preview)||context.state!=='running')return;
    const source=context.createBufferSource();source.buffer=buffer;source.connect(bus);
    this.passengerSources.add(source);
    source.onended=()=>{this.passengerSources.delete(source);source.disconnect();};source.start();
  }
  stopPassenger(){for(const source of this.passengerSources)source.stop();this.passengerSources.clear();}
  private silencePasses(){this.passes.suspend();this.passMixer?.silence();}
  setMuted(muted: boolean) { if(muted){this.stopPassenger();this.bicycleVoice?.silence();this.fordWater?.silence();}this.muted = muted; if (this.context && this.master) this.master.gain.setTargetAtTime(muted ? 0 : 0.35, this.context.currentTime, 0.025); }
  update(speed: number, slip: number, gas: boolean|number,dt=1/60, drivetrain?:{rpm:number;gear:number;shiftRemaining:number;tractionFactor?:number;slipAngle?:number;requiredSteer?:number;appliedSteer?:number;launchSlip?:number;brakeSlip?:number;offRoad?:boolean},collisionSlide=0,trafficSkid=0) {
    const longitudinal=drivetrain?.offRoad?0:Math.max(drivetrain?.launchSlip??0,drivetrain?.brakeSlip??0);
    const intensity=Math.max(trafficSkid,longitudinal,this.skidFeedback.update(speed,slip,dt,drivetrain?.requiredSteer,drivetrain?.appliedSteer,collisionSlide));
    this.active = true;this.engineRpm=drivetrain?.rpm??Math.min(7200,1000+speed*85+Number(gas)*120);this.engineGear=drivetrain?.gear??1;
    this.engineHz = rivieraExhaustHz(this.engineRpm); this.skidLevel = intensity*.12;
    this.windLevel=.18*(speed/78)**2;
    this.listenerSpeed=speed;
    this.playerVoice?.update(speed,Number(gas),this.engineRpm,drivetrain?.tractionFactor??1,drivetrain?.slipAngle??0,true,drivetrain?.brakeSlip??0);
  }
  fordSplash(speed:number,wheels:number){
    if(!this.context||!this.effects||!this.soundNoise||this.muted)return;
    if(wheels>0&&speed>2.5)this.fordWater??=new FordSplashAudio(this.context,this.effects.bus,this.soundNoise);
    this.fordWater?.update(speed,wheels);
  }
  worksiteAmbience(mix:{gain:number;pan:number;phase:number;compactor:boolean}|null,time:number){
    if(!mix){if(this.worksite?.inspect().gain)this.worksite.silence();return;}
    if(!this.context||!this.effects||!this.soundNoise)return;
    this.worksite??=new WorksiteAudio(this.context,this.effects.bus,this.soundNoise);
    this.worksite.update(mix.gain,mix.pan,time,mix.phase,mix.compactor);
  }
  pauseMenu(){this.mix.menu(()=>this.silenceRoad());}
  pause(){
    this.musicWanted=false;
    if(this.mix.inMenu){this.score?.reset();this.mix.reset();}
    else this.score?.pause();
    this.silenceRoad();
  }
  silenceRoad(){ this.civilianHorn.silence();this.fordWater?.silence(); this.bicycleVoice?.silence(); this.worksite?.silence(); this.aid?.responseVehicle(Infinity,0,0);for(const voice of this.raceSignalVoices){try{voice.stop();}catch{/* already stopped */}}
    this.raceSignalVoices.clear();this.stopPassenger();this.silencePasses();this.rivalAudio?.silence();this.active = false;this.skidFeedback.reset();this.skidLevel = 0;this.windLevel=0;this.gravelLevel=0;this.leafLevel=0;this.grassLevel=0; if (this.context) { for(const gain of [this.crashGain,this.crunchGain,this.gravelGain,this.leafGain,this.grassGain]){gain?.gain.cancelScheduledValues(this.context.currentTime);gain?.gain.setTargetAtTime(0,this.context.currentTime,.02);}this.roadsideImpact?.silence();this.playerVoice?.silence(); } }
  dispose() {
    this.pause();
    this.fordWater?.dispose();this.fordWater=undefined;
    this.passMixer?.dispose();this.passMixer=undefined;
    this.worksite?.dispose();this.worksite=undefined;
    this.aid?.dispose();this.endApplause?.();this.playerVoice?.dispose();this.score?.dispose();this.mix.dispose();this.rivalAudio?.dispose();this.rivalAudio=undefined;
    const context=this.context ?? takeStageAudio();
    context?.removeEventListener('statechange', this.onContextStateChange);
    if(context && context.state!=='closed')void context.close().catch(()=>{});
  }
  inspect() {
    let rms = 0;
    if (this.analyser) { const data = new Float32Array(this.analyser.fftSize); this.analyser.getFloatTimeDomainData(data); rms = Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length); }
    return { fordWater:this.fordWater?.inspect(),bicycleVoice:this.bicycleVoice?.inspect(),worksite:this.worksite?.inspect(),emergency:this.aid?.state(),music:this.score?.state(),pauseMix:this.mix.inspect(),raceStartCues:[...this.raceSignalHistory],passBy:this.passes.inspect(),rivals:this.rivalAudio?.inspect(),gravelLevel:this.gravelLevel,leafLevel:this.leafLevel,grassLevel:this.grassLevel,rolling:this.playerVoice?.state().rolling,lastImpact:this.lastImpact,impactCount:this.impactCount,coneHitCount:this.coneHitCount,contextState: this.context?.state ?? 'locked', muted: this.muted, active: this.active, engineHz: this.engineHz, engineRpm:this.engineRpm,gear:this.engineGear,skidIntensity:this.skidFeedback.intensity,skidLevel: this.skidLevel, windLevel:this.windLevel, rms };
  }
}
