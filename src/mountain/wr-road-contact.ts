import {END,point,sample} from './canyon-road';
import type {sweptVehicleContact} from '../traffic-impact';

type Face=NonNullable<ReturnType<typeof sweptVehicleContact>>;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function wrContactLeavesFace(face:Face){return face.time===0&&face.remainingInset<=0;}

/** Preserve the actual separating SAT face, including a sweep spanning the whole body. */
export function wrRoadContactCorrection(toS:number,toX:number,p1:readonly number[],face:Face){
 const road=sample(toS),{normalX:nx,normalZ:nz,remainingInset}=face;
 const push=Math.max(0,remainingInset+.045),tangent=point(toS+.25,toX);
 const forwardX=tangent[0]-p1[0],forwardZ=tangent[2]-p1[2],forwardLen=Math.hypot(forwardX,forwardZ)||1;
 return {
  safeS:clamp(toS+push*(nx*forwardX+nz*forwardZ)/forwardLen,0,END),
  safeX:clamp(toX-push*(nx*Math.cos(road.heading)+nz*Math.sin(road.heading)),-road.leftHalf-.9,road.rightHalf+.9),
 };
}
