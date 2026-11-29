import {MathUtils,PerspectiveCamera,Quaternion,Vector3} from 'three';

const {clamp,smoothstep}=MathUtils;
const approach=(x:number,target:number,dt:number,damping:number)=>x+(target-x)*(1-Math.exp(-dt*damping));
export type ChaseMotion={side:number;up:number;roll:number;bodyY:number;bodyPitch:number;shock:number};

/** Additive presentation only: no edits to contact, handling or traffic. */
export class ArcadeChaseFeel {
 private steerAverage=0;
 private sway=0;
 private strength=0;
 private hitAge=1;
 private hitSide=1;
 private playerD=0;
 private playerX=0;
 private heldId:number|string|undefined;
 private candidateId:number|string|undefined;
 private score=Infinity;
 private candidateD=0;
 private candidateX=0;
 private focus=0;
 private focusGap=40;
 private focusX=0;
 private readonly reference=new Vector3();
 private readonly from=new Vector3();
 private readonly to=new Vector3();
 private readonly swing=new Quaternion();
 private readonly rollQuat=new Quaternion();
 readonly motion:ChaseMotion={side:0,up:0,roll:0,bodyY:0,bodyPitch:0,shock:0};
 get target(){return {active:this.focus>.01,distance:this.playerD+this.focusGap,lateral:this.focusX,id:this.heldId,weight:this.focus};}
 reset(){
  this.steerAverage=this.sway=this.strength=this.focus=0;this.hitAge=1;this.heldId=undefined;
  this.focusGap=40;this.focusX=0;this.motion.side=this.motion.up=this.motion.roll=this.motion.bodyY=this.motion.bodyPitch=this.motion.shock=0;
 }
 kick(force:number,side:number){
  const severity=smoothstep(force,.06,.88);
  if(severity<=0)return;
  this.strength=Math.max(severity,this.motion.shock*.75);this.hitAge=0;this.hitSide=Math.sign(side)||1;
 }
 begin(distance:number,lateral:number){
  this.playerD=distance;this.playerX=lateral;this.candidateId=undefined;this.score=Infinity;
 }
 consider(id:number|string,distance:number,lateral:number){
  const gap=distance-this.playerD,offset=Math.abs(lateral-this.playerX);
  if(gap<13||gap>118||offset>13)return;
  const score=Math.abs(gap-44)*.46+offset*2.35-(id===this.heldId?9:0);
  if(score<this.score){this.score=score;this.candidateId=id;this.candidateD=distance;this.candidateX=lateral;}
 }
 step(speed:number,steer:number,dt:number,enabled=true){
  const m=this.motion;dt=clamp(dt,0,.065);
  if(!enabled){this.reset();return m;}
  this.steerAverage=approach(this.steerAverage,steer,dt,5.6);
  const fast=smoothstep(speed,39,77),travel=this.playerD;
  // Input + washout: quick nudges answer immediately but a held input does not perpetually shake view.
  const reaction=clamp((steer-this.steerAverage)*2.6+.18*steer,-1,1);
  this.sway=approach(this.sway,reaction,dt,13);
  this.hitAge+=dt;
  const age=this.hitAge,ring=age<.65?this.strength*Math.exp(-age*9.2):0;
  m.shock=ring;
  const wave=Math.cos(age*35),hop=Math.sin(age*46+.6);
  // Steering drives the pan, with less travel and roll at lower speeds.
  const pan=.72*smoothstep(speed,17,79),roadHeave=.50;
  const bodyBounce=.35*.65,bodyTravel=travel*1.35;
  m.side=this.sway*.70*pan+ring*wave*this.hitSide*.60;
  m.up=fast*(Math.sin(travel*.39)*.014+Math.sin(travel*.71)*.010)*roadHeave+ring*hop*.18;
  m.roll=-this.sway*.018*pan+ring*wave*this.hitSide*.027;
  m.bodyY=fast*(Math.sin(bodyTravel*.62)*.034+Math.sin(bodyTravel*.35+.7)*.016)*bodyBounce+ring*hop*.020;
  m.bodyPitch=fast*Math.sin(bodyTravel*.48+.4)*.008*bodyBounce+ring*hop*.005;
  const has=this.candidateId!==undefined;
  if(has){
   this.heldId=this.candidateId;
   this.focusGap=approach(this.focusGap,this.candidateD-this.playerD,dt,10);
   this.focusX=approach(this.focusX,this.candidateX,dt,11);
  }else this.heldId=undefined;
  this.focus=approach(this.focus,has?fast:0,dt,has?8:5);
  return m;
 }
 /** Pose is already aimed at the road. Correct only the extra optical movement,
  * not the original framing. Swing + roll around that ray preserve its screen position. */
 apply(camera:PerspectiveCamera,readAhead:Vector3,anchor:Vector3|null,right:Vector3){
  const {side,up,roll}=this.motion;
  const reference=anchor?this.reference.copy(readAhead).lerp(anchor,this.focus):readAhead;
  this.from.subVectors(reference,camera.position).normalize();
  camera.position.addScaledVector(right,side);camera.position.y+=up;
  this.to.subVectors(reference,camera.position).normalize();
  this.swing.setFromUnitVectors(this.from,this.to);
  camera.quaternion.premultiply(this.swing);
  this.rollQuat.setFromAxisAngle(this.to,roll);
  camera.quaternion.premultiply(this.rollQuat);
 }
}
