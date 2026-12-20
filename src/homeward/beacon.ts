import {MathUtils,Vector3} from 'three';

// The rendered cone points down local +X. Use its actual axis and aperture
// for the viewer's glare, including the vertical angle from the road.
export const beamLength=369,beamRadius=20;
export const beamVisible=(station:number)=>station>19500;
const tilt=-.027;
export function beamDirection(time:number,out:Vector3){
 const yaw=time*.74;
 return out.set(Math.cos(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.sin(yaw)*Math.cos(tilt));
}

const rim=beamLength/Math.hypot(beamLength,beamRadius);
export function beamGlare(alignment:number){
 return MathUtils.smoothstep(alignment,rim,1);
}
