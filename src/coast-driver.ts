import {createFlowMotion,stepEasyArcade,easySlideContact,easyGradeAcceleration} from './arcade/flow-driving';
import {MathUtils} from 'three';
import {coastPavedEdge,coastSoftSurface,coastLateralWatchdog} from './coast-runoff';
import {createArcadeMotion,rivieraBodyRoll,brakeSkid} from './arcade/motion';
import {updateFootprint,type DrivingState,type InputState} from './handling';
import {coastSurfaceAt} from './coast-surface-profile';

export function updateCoastFootprint(s:DrivingState,half:number){
 updateFootprint(s,coastPavedEdge(s.distance,s.lateral,half));
}

export class CoastDriver {
 readonly motion=createArcadeMotion();
 readonly flowMotion=createFlowMotion();
 reset(){Object.assign(this.flowMotion,createFlowMotion());Object.assign(this.motion,createArcadeMotion());}
 contact(strength:number){easySlideContact(this.flowMotion,strength);}
 advance(s:DrivingState,input:InputState,dt:number,k:number,ahead:number,half:number,slope:number,bank:number,_touch:boolean,gas:number,brake:number){
   const m=this.flowMotion,raw=input.rawSteer??input.steer;
   m.speed=s.speed;m.lateral=s.lateral;
   const oldSpeed=s.speed,oldHeading=s.heading;
   const steps=Math.max(1,Math.ceil(dt/.014)),h=dt/steps;
   let front=23.6;
   for(let n=0;n<steps;n++){
     const gravel=coastSoftSurface(s.distance,m.lateral,half);
     const looseRoad=coastSurfaceAt(s.distance,undefined,m.lateral).gravel;
     const result=stepEasyArcade(m,s,raw,gas,brake,h,k,ahead,slope,gravel,looseRoad);front=result.front;
     const limit=coastLateralWatchdog(s.distance,m.lateral,half);
     if(Math.abs(m.lateral)>limit){m.lateral=Math.sign(m.lateral)*limit;m.sideSpeed=0;}
     s.distance+=result.advance*h;s.worldHeading+=k*result.advance*h;
   }
   s.speed=m.speed;s.lateral=m.lateral;s.lateralRate=m.sideSpeed;s.velocityHeading=m.heading;s.heading=m.heading+m.rotation;
   s.slipAngle=m.rotation;s.slip=Math.min(1,Math.abs(m.rotation)*2.3);s.drifting=Math.abs(m.rotation)>.065;
   s.curvature=k;s.bank=bank;s.grade=slope;s.gradeAcceleration=easyGradeAcceleration(slope);
   s.rawSteer=raw;s.steeringTarget=raw;s.effectiveSteer=m.steering;s.steering=m.steering;s.appliedSteer=m.steering;
   s.requiredSteer=MathUtils.clamp(k*m.speed*m.speed/Math.max(1,front),-1,1);
   s.yawRate=dt>0?(s.heading-oldHeading)/dt:0;s.netAcceleration=dt>0?(s.speed-oldSpeed)/dt:0;
   s.launchSlip=0;s.brakeSlip=brakeSkid(s.speed,brake);s.weightRoll=rivieraBodyRoll(-m.steering)*1.38;
   updateCoastFootprint(s,half);
 }
}
