import {Group,Matrix4} from 'three';

/** Keep the people and their steering assembly in the unshaken seat pose.
 * Apply after writing the absolute vehicle pose, before updating world matrices. */
export function createStableCabin(car:Group){
 const cabin=new Group();cabin.name='stable-cabin';cabin.matrixAutoUpdate=false;car.add(cabin);
 const settled=new Matrix4();let displaced=false;
 function apply(heave:number,pitch:number){
  if(heave===0&&pitch===0){
   if(displaced){cabin.matrix.identity();cabin.matrixWorldNeedsUpdate=true;displaced=false;}
   return;
  }
  car.updateMatrix();settled.copy(car.matrix);
  car.position.y+=heave;car.rotation.x+=pitch;
  car.updateMatrix();
  cabin.matrix.copy(car.matrix).invert().multiply(settled);
  cabin.matrixWorldNeedsUpdate=true;displaced=true;
 }
 return {cabin,apply};
}
