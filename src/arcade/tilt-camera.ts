import {Quaternion,Vector3,type Object3D,type PerspectiveCamera} from 'three';

const inverse=new Quaternion(),point=new Vector3();
const shifted=new WeakSet<PerspectiveCamera>();

/** Run once after lookAt, chase effects and road bank rebuild the base pose.
 * Negative local Z turns the image counterclockwise for a clockwise wheel.
 * Use the full viewport, including when the low rear corners need more room.
 */
export function levelChaseCamera(camera:PerspectiveCamera,car:Object3D,roll:number,protectTail=true){
 let lift=0;
 if(roll&&protectTail){
  const c=Math.cos(roll),s=Math.sin(roll),focal=camera.projectionMatrix.elements[5];
  inverse.copy(camera.quaternion).invert();
  // Project both low corners of the rear valance before and after the roll.
  // Preserve existing chase motion, correcting only additional overflow.
  let bottom=.98,rotated=0;
  for(let side=-1;side<=1;side+=2){
   point.set(side*.85,.16,-2.39).applyQuaternion(car.quaternion).add(car.position).sub(camera.position).applyQuaternion(inverse);
   if(point.z>=-.1)continue;
   const scale=focal/point.z;
   bottom=Math.max(bottom,point.y*scale);
   rotated=Math.max(rotated,(point.y*c-point.x*s)*scale);
  }
  lift=(rotated-bottom)*.5;
 }
 if(roll)camera.rotateZ(roll);
 // An off-axis projection moves the frame without changing focal length,
 // camera pose, or the angle of the horizon. Clear it even on a mode change.
 if(lift>0){
  camera.setViewOffset(camera.aspect,1,0,lift,camera.aspect,1);
  shifted.add(camera);
 }else if(shifted.delete(camera))camera.clearViewOffset();
}
