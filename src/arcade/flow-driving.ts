import {mandarin,touring} from '../touring';
import {MathUtils} from 'three';
import {advancePowertrain,type PowertrainState} from '../powertrain';

const {clamp,smoothstep:sm}=MathUtils;
const ease=(x:number,target:number,h:number,t:number)=>x+(target-x)*(1-Math.exp(-h/t));


export function createFlowMotion(){
 return {steering:0,heading:0,lateral:0,speed:0,sideSpeed:0,rotation:0,load:0,previousGas:0,release:0,gripUse:0,powerCut:0,recovery:0,slideIntent:0,slideBlend:0};
}
export type FlowMotion=ReturnType<typeof createFlowMotion>;
export const EASY_HANDLING_PROFILE='easy-v1';
const axisDead=.055,axisSpan=.945,axisPower=1.28;
export const easyDemand=(raw:number)=>Math.sign(raw)*Math.pow(clamp((Math.abs(raw)-axisDead)/axisSpan,0,1),axisPower);
// Translate an already calibrated request back into the same physical axis that
// Easy uses for slide intent and the chase camera. Keep the vehicle response intact.
export const easyAxisForDemand=(demand:number)=>Math.sign(demand)*(axisDead+axisSpan*Math.pow(Math.abs(demand),1/axisPower));
const FLAT_TOP_SPEED=300/3.6;
export const OVERSPEED_SAFETY_LIMIT=360/3.6;
const ENGINE_HEADROOM=.10;
// Grade is rise/run; project gravity along the road and retain the arcade gain.
export const easyGradeAcceleration=(gradient:number)=>-9.81*1.55*(gradient/Math.hypot(1,gradient));
export function easySlideContact(s:FlowMotion,strength:number){
 s.rotation*=.3;s.slideBlend*=.3;s.slideIntent=0;s.recovery=Math.max(s.recovery,.2+.62*strength);
}

// Dampen the angle to the road tangent without targeting a lane position.
function headingAlignment(s:FlowMotion,straight:number,turn:number){
 const base=1.5+straight*(1.8+2.1*(1-sm(turn,.035,.25)));
 if(s.recovery>0||s.speed<=10)return base;

 // At speed, settle small deviations but let a deliberate heading carry.
 // This smooth response keeps the restoring rate increasing with the angle.
 const lateral=s.heading*s.speed;
 const drift=lateral*lateral/(lateral*lateral+1.45*1.45);
 const countersteer=sm(-Math.sign(s.heading)*s.steering,0,.24);
 const largeAngle=sm(Math.abs(s.heading),.115,.245);
 const relief=.74*drift*(1-largeAngle)*(1-countersteer)*(1-.7*sm(turn,.05,.44));
 return base*(1-sm(s.speed,10,37)*relief);
}

/** Shared Easy handling for all stages. */
export function stepEasyArcade(s:FlowMotion,gear:PowertrainState,raw:number,gas:number,brake:number,dt:number,curvature:number,aheadCurvature:number,slope:number,gravel:number,looseRoad=0,correctionYaw=0,
 surface?:{authority:number;edge:number}){
 // A separately tuned shoulder supplies rolling drag and steering independently.
 const looseGrip=surface?0:gravel;
 const speed=s.speed;
 // A maintained loose road isn't the deep off-track material: reduce
 // lateral authority, not engine torque. Paved and City defaults are exact.
 const grip=(1-.40*clamp(looseRoad,0,1))*(touring?mandarin.grip:1);
 const input=easyDemand(raw);
 s.steering=ease(s.steering,input,dt,touring?mandarin.response:.072);
 const lift=Math.max(0,s.previousGas-gas);
 s.release=clamp(s.release*Math.exp(-dt/.45)+lift,0,1);
 s.previousGas=gas;
 const turn=Math.abs(s.steering);
 s.load=ease(s.load,clamp(brake*.86+s.release*.66,0,1),dt,.12);
 const hint=Math.abs(aheadCurvature)>Math.abs(curvature)?aheadCurvature:curvature;
 const signed=Math.sign(s.steering)*hint;
 const deliberate=Math.abs(raw)>(s.slideBlend>.22?.25:.49);
 const load=sm(signed,.0024,.0060)*sm(speed,24,39)*(1-looseGrip);
 const held=deliberate&&load>.06;
 s.slideIntent=clamp(s.slideIntent+dt*(held?9:-10),0,1);
 s.slideBlend=ease(s.slideBlend,held?sm(s.slideIntent,.28,.85)*load:0,dt,held?.095:.18);
 const rotateTarget=Math.sign(s.steering)*s.slideBlend*(.27+.12*gas)*sm(turn,.16,.60);
 s.rotation=ease(s.rotation,rotateTarget,dt,Math.abs(rotateTarget)>Math.abs(s.rotation)?.18:.25);

 const front=(23.6+3.4*s.load-6.7*gas-11.2*brake*brake)*(1-.38*looseGrip)*grip;
 s.gripUse=sm(curvature*curvature*speed**4/(front*front),.45,1.55);
 // Easy spends lateral grip on steering, never engine power just for turning.
 s.powerCut=0;
 s.recovery=Math.max(0,s.recovery-dt);
 advancePowertrain(gear,speed,gas>.025,dt,touring);
 const pull=(.89+.11*gear.engineTorque/6.95)*(.46+.54*gear.tractionFactor);
 const availableTorque=(17.6-.115*speed+2.5*sm(speed,48,71))*gas*pull*(1-s.powerCut)*(1-.67*sm(s.recovery,0,1));
 const top=touring?mandarin.ceilings[5]/3.6:FLAT_TOP_SPEED,flatDrag=1.18+.00091*speed*speed;
 // The engine tapers to road drag at 300 km/h. Above 300, it cannot
 // produce more power to cancel the extra drag, but gravity still can.
 // This is a force balance, not a per-grade speed cap: speed carries over
 // the bottom of a descent, then settles back naturally on level ground.
 const engineSpeed=Math.min(speed,top);
 const powerCeiling=1.18+.00091*engineSpeed*engineSpeed
  +ENGINE_HEADROOM*(1-sm(speed,top-.18,top))+.15*Math.max(0,top-speed);
 // A gentler launch with progressive power falloff at cruising speed.
 const torque=touring?Math.min(availableTorque*mandarin.pull,powerCeiling):availableTorque-Math.max(0,availableTorque-powerCeiling)*sm(speed,75,82);
 const gradeForce=easyGradeAcceleration(slope);
 const overspeedDrag=.21*Math.max(0,speed-top);
 const drag=flatDrag+overspeedDrag+gravel*(2.2+.57*Math.max(0,speed-21));
 s.speed=clamp(speed+dt*(torque-brake*(touring?16:24.4)-drag+gradeForce),0,OVERSPEED_SAFETY_LIMIT);
 // No distance advantage from cutting inside a bend on an added verge.
 const path=surface&&curvature*s.lateral>0?clamp(s.lateral,-surface.edge,surface.edge):s.lateral;
 const advance=s.speed*Math.cos(s.heading)/Math.sqrt(1+slope*slope)/Math.max(.85,1-curvature*path);
 const straight=1-sm(Math.abs(curvature),.0010,.005);
 const slideSteer=s.slideBlend*(43-6*gas)*grip*grip;
 const turnRate=(surface?.authority??1)*s.steering*(front+(7.4*straight*grip)+slideSteer)/Math.max(9,s.speed)*sm(s.speed,0,7);
 const align=headingAlignment(s,straight,turn);
 s.heading=clamp(s.heading+dt*(turnRate+correctionYaw-curvature*advance-align*s.heading),-.55,.55);
 s.sideSpeed=s.speed*Math.sin(s.heading);
 s.lateral+=s.sideSpeed*dt;
 return {advance,front};
}
