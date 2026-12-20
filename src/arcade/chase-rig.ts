import {MathUtils,type Vector3} from 'three';
/** Road-frame position in metres. Lateral, heading and rear slip use the same handedness. */
export function arcadeChase(speed:number,lateral:number,heading:number,slip:number,phone=false){
 const drift=MathUtils.smoothstep(Math.abs(slip),.06,.75),fast=MathUtils.smoothstep(speed,44,77);
 const rig={
  behind:6.57+drift*.58,eyeHeight:2.39+drift*.22,
  ahead:34+fast*6,eyeSide:lateral*.95-Math.sin(slip)*.42,
  aimSide:lateral*.75+heading*5+1.1*Math.sin(slip),
  fov:53+fast*4+drift*1.8,phone,
 };
 // Homeward's phone framing. Move the eye back to keep the player car
 // in frame while a longer focal length makes distant traffic easier to see.
 if(phone){
  rig.behind+=1.62;rig.eyeHeight+=.62;rig.ahead+=4;rig.fov-=8;
 }
 return rig;
}
export const followArcadeFov=(current:number,target:number,dt:number)=>current+(target-current)*(1-Math.exp(-dt*3.5));

/** Keep the car inside the horizontal safe frame when a long road lookahead
 * wraps around a hairpin. Preserve aim height/range and ordinary chase framing.
 * fov is the camera's vertical field of view, in degrees. Mutates only aim. */
export function keepChaseSubjectInFrame(eye:Vector3,aim:Vector3,subject:Vector3,fov:number,aspect:number,subjectRadius=1.35){
 const sx=subject.x-eye.x,sz=subject.z-eye.z;
 const subjectDistance=Math.hypot(sx,sz);
 const ax=aim.x-eye.x,az=aim.z-eye.z,aimDistance=Math.hypot(ax,az);
 if(subjectDistance<.001||aimDistance<.001||!Number.isFinite(fov)||!Number.isFinite(aspect)||aspect<=0)return aim;
 const subjectYaw=Math.atan2(sx,sz),aimYaw=Math.atan2(ax,az);
 const difference=Math.atan2(Math.sin(aimYaw-subjectYaw),Math.cos(aimYaw-subjectYaw));
 const safeFov=Math.atan(Math.tan(MathUtils.degToRad(fov*.5)) * aspect*.83);
 const subjectFov=Math.asin(MathUtils.clamp(subjectRadius/subjectDistance,0,1));
 const maxDifference=Math.max(0,safeFov-subjectFov);
 if(Math.abs(difference)<=maxDifference)return aim;
 const adjustedYaw=subjectYaw+MathUtils.clamp(difference,-maxDifference,maxDifference);
 aim.x=eye.x+Math.sin(adjustedYaw)*aimDistance;
 aim.z=eye.z+Math.cos(adjustedYaw)*aimDistance;
 return aim;
}

/** Shared chase framing; the course provides only road geometry. */
export type ChaseRoadPoint=(s:number,x:number,out:Vector3)=>Vector3;
export function poseArcadeChase(rig:ReturnType<typeof arcadeChase>,s:number,road:ChaseRoadPoint,eye:Vector3,aim:Vector3,subject:Vector3,fov:number,aspect:number,verticalLimit=.78){
 road(s-rig.behind,rig.eyeSide,eye);
 eye.y=Math.max(eye.y+rig.eyeHeight,subject.y+1.78);
 road(s+rig.ahead,rig.aimSide,aim);aim.y+=1.18;
 const horizontal=Math.max(10,Math.hypot(aim.x-eye.x,aim.z-eye.z));
 aim.y=eye.y+MathUtils.clamp((aim.y-eye.y)/horizontal,-.43,.23)*horizontal;
 keepChaseSubjectInFrame(eye,aim,subject,fov,aspect);
 // On a crest or descent, protect the vertical frame as well as the horizontal one.
 const forward=Math.hypot(aim.x-eye.x,aim.z-eye.z)||1;
 const along=((subject.x-eye.x)*(aim.x-eye.x)+(subject.z-eye.z)*(aim.z-eye.z))/forward;
 const pitch=Math.atan2(aim.y-eye.y,forward), subjectPitch=Math.atan2(subject.y-eye.y,Math.max(.01,along));
 const margin=Math.atan(Math.tan(fov*Math.PI/360)*verticalLimit);
 aim.y=eye.y+Math.tan(MathUtils.clamp(pitch,subjectPitch-margin,subjectPitch+margin))*forward;
 if(rig.phone)aim.y-=.04*forward;
}

/** Surface-only suspension layer, added to the existing high-speed chassis motion. */
export function arcadeSurfaceRide(station:number,speed:number,roughness:number,joint:number){
 const motion=MathUtils.smoothstep(speed,3,55);
 if(!motion||(!roughness&&!joint))return {heave:0,pitch:0};
 return {
  heave:motion*(roughness*(.024*Math.sin(station*1.15)+.009*Math.sin(station*2.7))+.018*joint),
  pitch:motion*(roughness*(.009*Math.cos(station*1.05)+.004*Math.sin(station*2.2))+.006*joint),
 };
}
