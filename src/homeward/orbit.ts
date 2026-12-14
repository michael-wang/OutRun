import {MathUtils, type Vector3} from 'three';
import {CameraOrbit} from '../camera-orbit';

/** Homeward keeps the other stages' orbit speed but resets on a single R3 press. */
export class HomewardOrbit extends CameraOrbit {

 private armed=false;
 suspend(){
  this.armed=false;
 }
 override reset(){
  super.reset();
  this.suspend();
 }
 update(axis:number,r3:boolean,dt:number){
  if(!this.armed){
   if(r3||Math.abs(axis)>.18)return;
   this.armed=true;
  }
  if(r3){
   this.reset();
   return;
  }

  this.advance(axis,dt,true);
 }
 /** Ease away from road lookahead to keep the car framed during side and front views. */
 frame(eye:Vector3,look:Vector3,car:Vector3,fov:number,aspect:number){
  if(!this.angle)return;
  this.apply({eye,look},car);
  const blend=MathUtils.smoothstep(1-Math.cos(this.angle),0,.5);
  const distance=eye.distanceTo(car);
  // In portrait the long side of the car can otherwise extend beyond the screen.
  const clearance=2.9/(Math.tan(fov*Math.PI/360)*aspect);
  if(clearance>distance)eye.sub(car).setLength(MathUtils.lerp(distance,clearance,blend)).add(car);
  look.sub(eye).setLength(distance).add(eye).lerp(car,blend);
  look.y+=.94*blend;
 }
}
