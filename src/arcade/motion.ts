import * as T from 'three';
import {advancePowertrain,type PowertrainState} from '../powertrain';
const clamp=T.MathUtils.clamp, sm=T.MathUtils.smoothstep;
import {fullLock} from '../city/steer-bar.mjs';
export const ARCADE_TOP_SPEED_KMH=300;
const PAD_DRIFT_START=27,PHONE_DRIFT_START=40,PHONE_DRIFT_STOP=33;
/** Thresholded longitudinal tyre lock; independent of steering and rear slip. */
export function brakeSkid(speed:number,brake:number){
 return sm(brake,.72,.97)*sm(speed,12,34);
}
export const createArcadeMotion=()=>({
  speed:0,x:0,vel:0,headingError:0,steering:0,coupling:0,slip:0,driftDir:0,driftAge:0,
  driftPeak:0,driftOver:false,driftLatch:0,driftStartSpeed:0,transferAge:1,driveRecovery:0,trafficKick:0,
});
// Model-space feedback uses the left-positive yaw convention of the original Riviera.
export const rivieraBodyRoll=(modelSteer:number)=>-modelSteer*.023;
export const rivieraWheelInput=(modelLateralSpeed:number)=>modelLateralSpeed*.04;
export type ArcadeMotion=ReturnType<typeof createArcadeMotion>;
export type SlideEnd=(cause:'transfer'|'overrotated'|'caught'|'contact')=>void;
export function armSlide(s:ArcadeMotion, raw:number, touchDriver:boolean, enabled:boolean, endSlide:SlideEnd, onTransfer:()=>void){
 const lock=Math.abs(raw),dir=Math.sign(raw);
 if(lock<.34)s.driftLatch=0;
 if(s.driftDir&&((touchDriver&&s.speed<PHONE_DRIFT_STOP)||(s.driftAge>.24&&lock<.42)))endSlide('caught');
 const ready=enabled&&lock>=fullLock&&dir!==s.driftLatch&&s.speed>=(touchDriver?PHONE_DRIFT_START:PAD_DRIFT_START);
 if(ready&&dir!==s.driftDir){
  const reversing=s.driftDir!==0;
  if(reversing){endSlide('transfer');onTransfer();}
  s.driftLatch=dir;s.driftDir=dir;s.transferAge=reversing?0:1;s.driftAge=0;
  s.driftPeak=Math.abs(s.slip);s.driftOver=false;s.driftStartSpeed=s.speed;
 }
}

/** All distances are metres, angles radians and longitudinal speed m/s. Positive input and
 * signed road curvature must use the same road-relative lateral axis. */
export function stepArcadeMotion(s:ArcadeMotion,gearbox:PowertrainState,input:number,gas:number,brake:number,h:number,k:number,aheadCurvature:number,slope:number,gravel:number,driftEnabled:boolean,technical:boolean,endSlide:SlideEnd,overrotated:()=>void){
 // The HUD and slide gate read stick travel. Tyre demand builds gently around centre;
 // the outer travel still gives the full grip/slide response on either course.
 const mapped=input*(.44+.56*sm(Math.abs(input),.10,.82));
 // Fast lane placement on open straights; fade out before either axle loads in a bend.
 const roadLoad=Math.max(Math.abs(k),Math.abs(aheadCurvature)*.82);
 s.coupling=clamp(s.coupling+(s.driftDir?h/.16:-h/.22),0,1);
 const rearWeight=sm(s.coupling,0,1);
 const freeGrip=driftEnabled ? (1-rearWeight)* (1-sm(roadLoad,.00115,.00335))*sm(s.speed,16,42)*(1-gravel):0;
 const centre=1-sm(Math.abs(mapped),.045,.19);
 const returning=Math.sign(mapped)!==Math.sign(s.steering)||Math.abs(mapped)<.025;
 s.steering+=(mapped-s.steering)*(1-Math.exp(-h*(returning?24:12)));
 s.driveRecovery=Math.max(0,s.driveRecovery-h);
 const traction=1-.82*sm(s.driveRecovery,0,1.4);
 advancePowertrain(gearbox,s.speed,gas>.025,h);
 const pull=(.88+.12*gearbox.engineTorque/6.95)*(.36+.64*gearbox.tractionFactor);
 const accel=traction*pull*gas*(17.8-.12*s.speed+2.5*sm(s.speed,58,79))*(1-.57*gravel)-brake*21.8-1.45-.00095*s.speed*s.speed-9.81*slope;
 s.speed=clamp(s.speed+h*(accel-gravel*(1.9+.64*Math.max(0,s.speed-29))),0,ARCADE_TOP_SPEED_KMH/3.6);
 // Front grip peaks while coasting. Heavy braking and power both trade away lateral grip.
 const grip=(19.7-3.8*gas-5.4*brake)*(1-.32*gravel);
 let yawRate=s.steering*Math.min(.74,grip/Math.max(4,s.speed))*sm(s.speed,0,4);
 if(s.driftDir){
  s.driftAge+=h;s.transferAge+=h;
  const into=s.steering*s.driftDir, lock=sm(into,.78,1)*sm(s.driftAge,.75,1.7);
  // Rear slip builds under power and steering lock. Unwind the wheel to settle it.
  const technicalSlide=driftEnabled&&technical;
  const target=Math.max(.22*(1-sm(s.transferAge,.17,.55)),.024*gas+((technicalSlide?.35:.27)+(technicalSlide?.27:.46)*gas)*Math.max(0,into)+(technicalSlide?.30:.40)*lock-(technicalSlide?.86:.65)*Math.max(-into,0));
  // Integrate the signed angle. Countersteering can cross zero without flipping the rear axle.
  const rate=(into<0?6.8:driftEnabled?(technical?4.4:3.9):3.7)*sm(s.driftAge,0,.11);
  s.slip=T.MathUtils.lerp(s.slip,s.driftDir*target,1-Math.exp(-h*rate));
  const magnitude=Math.abs(s.slip);
  s.driftPeak=Math.max(s.driftPeak,magnitude);if(magnitude>.88&&!s.driftOver){s.driftOver=true;overrotated();}
  const loss=s.driftOver?10+s.speed*.045:.45+1.75*magnitude*magnitude;
  s.speed=Math.max(0,s.speed-h*loss);

  if((s.driftAge>.24&&s.transferAge>.64&&magnitude<.095)||s.speed<16)endSlide(s.driftOver?'overrotated':'caught');
 }else s.slip*=Math.exp(-h*(6.8+1.2*(1-rearWeight)));
 if(rearWeight>0){
  const magnitude=Math.abs(s.slip), rearForce=sm(magnitude,.06,.50)*((driftEnabled?(technical?32.5:26.7):26)+26*magnitude)*(s.driftOver?.42:1)*(1-.34*gravel);
  const slideYaw=(s.steering*grip*(1-.58*sm(magnitude,.06,.5))+Math.sign(s.slip)*rearForce)/Math.max(8,s.speed);
  yawRate=T.MathUtils.lerp(yawRate,slideYaw,rearWeight);
 }

 const advance=s.speed*Math.cos(s.headingError)/Math.sqrt(1+slope*slope)/Math.max(.85,1-k*s.x);
 // The previous yaw budget fell inversely with speed, then the road-frame damper
 // took almost a second to catch the car after release. Increase front turn-in
 // on straights and damp only the residual heading harder when the driver centres.
 const turnIn=1+freeGrip*2.70;
 const align=1.08+freeGrip*(1.20+7.0*centre);
 s.headingError=clamp(s.headingError+h*(yawRate*turnIn-k*advance-s.headingError*align),-.61,.61);
 s.trafficKick*=Math.exp(-h*2.9);s.vel=s.speed*Math.sin(s.headingError)+s.trafficKick;s.x+=s.vel*h;
 return {advance,grip};
}
