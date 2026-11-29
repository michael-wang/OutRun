import {tireRollVoice} from './tire-roll-audio';

/** Acoustic pitch mapping only. The drivetrain still supplies the original RPM. */
export const rivieraExhaustHz=(rpm:number)=>rpm/40;

/** Riviera cockpit sound. Music, emergency vehicles and impacts have their own stage buses. */
export function rivieraVoice(context:BaseAudioContext, output:AudioNode, noise:AudioBuffer, masterRatio=1) {
 const gain=(destination:AudioNode,value:number)=>{const g=context.createGain();g.gain.value=value;g.connect(destination);return g;};
 const filter=(destination:AudioNode,type:BiquadFilterType,hz:number,q:number)=>{
  const f=context.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(destination);return f;
 };
 const tone=(destination:AudioNode,partials:number[])=>{
  const o=context.createOscillator();o.setPeriodicWave(context.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials)));
  o.connect(destination);o.start();return o;
 };
 const bus=gain(output,masterRatio),engine=gain(bus,.47),exhaust=gain(engine,0),intake=gain(engine,0);
 const roll=tireRollVoice(context,bus);
 const throat=filter(exhaust,'lowpass',850,.68);
 const exhaustTone=tone(throat,[0,.91,.45,.34,.14,.105,.052,.055,.030,.022]);
 const intakeTone=tone(intake,[0,.89,.42,.22,.14,.055,.037]);
 const wind=gain(bus,0),tires=gain(bus,0),air=context.createBufferSource();
 air.buffer=noise;air.loop=true;air.connect(filter(wind,'lowpass',480,.5));air.start();
 // Stick-slip under load has a narrow, bending pitch. Leave broadband noise on the wind bus.
 const rubber=tone(tires,[0,.72,.19,.07]), companion=tone(gain(tires,.29),[0,.72,.16]);
 const wobble=context.createOscillator(), modulation=context.createGain();wobble.frequency.value=13;
 modulation.gain.value=5.5;wobble.connect(modulation);modulation.connect(rubber.frequency);wobble.start();
 function set(p:AudioParam,n:number,s=.04){p.setTargetAtTime(n,context.currentTime,s);}
 return {
  update(speed:number,gas:number,rpm:number,traction:number,slip:number,running:boolean,brakingSlip=0){
   const load=running?gas*traction:0;
   const exhaustHz=rivieraExhaustHz(rpm);
   set(exhaustTone.frequency,exhaustHz);set(intakeTone.frequency,exhaustHz*.5);
   set(exhaust.gain,running?.40+.64*load:.13);set(throat.frequency,320+rpm*.133+load*365);
   set(intake.gain,running?.17+.27*load:.06);
   set(wind.gain,running?.18*(speed/78)**2:0,.13);const demand=Math.min(1,Math.max(brakingSlip,Math.max(0,Math.abs(slip)-.085)*1.7));
   const pitch=485+speed*2.4+demand*245;
   set(rubber.frequency,pitch,.065);set(companion.frequency,pitch*1.46,.08);
   set(tires.gain,running?demand*.13:0,.045);
  },
  road:roll.update,
  silence(){roll.silence();for(const g of [exhaust,intake,wind,tires])set(g.gain,0,.025);},
  state:()=>({engineBus:engine.gain.value,exhaust:exhaust.gain.value,intake:intake.gain.value,tire:tires.gain.value,wind:wind.gain.value,rolling:roll.state()}),
  dispose(){roll.dispose();for(const node of [exhaustTone,intakeTone,air,rubber,companion,wobble]){node.stop();node.disconnect();}bus.disconnect();}
 };
}
