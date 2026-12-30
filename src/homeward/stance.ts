import * as T from 'three';
import {point,roadGrade,sample} from './route';

// The contact frame follows the hill even when the driver points across it.
// The body can dive and lean without taking the unsprung wheels with it.
export function roadStance(car:T.Group,shadow:T.Mesh,heightAt?:(x:number,z:number,station:number)=>number){
 const wheels=(car.userData.wheelPivots as T.Group[]).map(wheel=>({
  wheel,at:0,offset:0,steer:0,rest:wheel.position.clone(),foot:new T.Vector3()
 }));
 const normal=new T.Vector3(),front=new T.Vector3(),left=new T.Vector3();
 const basis=new T.Matrix4(),ground=new T.Quaternion(),inverse=new T.Quaternion();
 const origin=new T.Vector3(),hub=new T.Vector3();
 // One soft shadow for each tyre, in a single draw. The body shadow alone
 // misses the outside edges of the wheelbase in the chase camera.
 const patch=new T.CircleGeometry(1,12).rotateX(-Math.PI/2);
 const rgba=new Float32Array(patch.attributes.position.count*4);
 rgba[3]=.83;
 patch.setAttribute('color',new T.BufferAttribute(rgba,4));
 const shade=new T.InstancedMesh(patch,new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false
 }),4);
 shade.frustumCulled=false;
 shade.instanceMatrix.setUsage(T.DynamicDrawUsage);
 shadow.parent!.add(shade);
 const footprint=new T.Matrix4(),size=new T.Vector3(.34,1,.54);
 let roll=0,dive=0;
 function set(s:number,d:number,yaw:number,steering:number,speed:number,brake:number,dt:number,p:ReturnType<typeof sample>,local?:T.Vector3){
  const sn=Math.sin(p.h),cs=Math.cos(p.h);
  let grade=roadGrade(s,d,p),bank=p.bank;
  if(local)origin.copy(local);
  else point(s,d,0,origin);
  if(heightAt){
   const {x,z}=origin;
   origin.y=heightAt(x,z,s);
   grade=heightAt(x+sn*.5,z-cs*.5,s)-heightAt(x-sn*.5,z+cs*.5,s);
   bank=heightAt(x+cs*.5,z+sn*.5,s)-heightAt(x-cs*.5,z-sn*.5,s);
  }
  normal.set(-bank*cs-grade*sn,1,-bank*sn+grade*cs).normalize();
  front.set(Math.sin(p.h+yaw),grade*Math.cos(yaw)+bank*Math.sin(yaw),-Math.cos(p.h+yaw)).normalize();
  left.crossVectors(normal,front);
  ground.setFromRotationMatrix(basis.makeBasis(left,normal,front));
  shadow.position.copy(origin).addScaledVector(normal,.024);
  shadow.quaternion.copy(ground);shadow.rotateX(-Math.PI/2);
  const load=T.MathUtils.smoothstep(speed,4,42);
  const target=-.037*load*T.MathUtils.clamp(.8*steering+.2*Math.sin(yaw*3),-1,1);
  roll+=(target-roll)*(1-Math.exp(-dt*(Math.abs(target)<Math.abs(roll)?13:9)));
  dive+=(.016*brake*T.MathUtils.smoothstep(speed,1,18)-dive)*(1-Math.exp(-dt*11));
  car.position.copy(origin).addScaledVector(normal,.016-.21*Math.abs(roll));
  car.quaternion.copy(ground);car.rotateZ(roll);car.rotateX(dive);
  // The wheel controller writes only local steering on the next render.
  for(const {wheel} of wheels)wheel.quaternion.identity();
  return heightAt?front.y/Math.hypot(front.x,front.z):grade;
 }
 function settle(s:number,p:ReturnType<typeof sample>){
  inverse.copy(car.quaternion).invert();
  const sn=Math.sin(p.h),cs=Math.cos(p.h);
  let index=0;
  for(const {wheel,rest,foot} of wheels){
   foot.set(rest.x,0,rest.z).applyQuaternion(ground).add(origin);
   const dx=foot.x-p.x,dz=foot.z-p.z;
   const lateral=dx*cs+dz*sn;
   const at=s+(dx*sn-dz*cs)/(1-p.k*lateral);
   const q=sample(at);
   const offset=(foot.x-q.x)*Math.cos(q.h)+(foot.z-q.z)*Math.sin(q.h);
   // A few millimetres of tyre compression hide tread faceting.
   wheels[index].at=at;wheels[index].offset=offset;
   foot.y=heightAt?heightAt(foot.x,foot.z,s):q.y+q.bank*offset;
   hub.copy(foot).addScaledVector(normal,rest.y-.006);
   wheel.position.copy(hub).sub(car.position).applyQuaternion(inverse);
   // Keep the filtered tyre angle before banking and suspension rotate the hub.
   wheels[index].steer=wheel.rotation.y;
   wheel.quaternion.premultiply(ground);
   hub.copy(foot).addScaledVector(normal,.023);
   shade.setMatrixAt(index++,footprint.compose(hub,wheel.quaternion,size));
   wheel.quaternion.premultiply(inverse);
  }
  shade.instanceMatrix.needsUpdate=true;
 }
 return {set,settle,wheels,normal,reset(){roll=dive=0;}};
}
