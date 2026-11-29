import {describe,it,expect} from 'vitest';
import {Group,Vector3} from 'three';
import {createCar} from '../src/car';

describe('stable cabin render mount',()=>{
 it('keeps both characters and the driver hands in their animated reference pose while the shell moves',()=>{
  const parent=new Group(),car=createCar();parent.add(car);
  parent.position.set(12,7,-5);parent.rotation.y=.34;
  const putOnRoad=()=>{car.position.set(35,2.1,43);car.rotation.set(.18,-.77,.08,'YXZ');};
  const driver=car.getObjectByName('driver')!,passenger=car.getObjectByName('passenger')!;
  const arm=car.getObjectByName('driver-right-forearm')!,hand=car.getObjectByName('driver-right-hand-steering')!,wheel=hand.parent!;
  const shell=car.getObjectByName('hero-classic-body-shell')!;
  const anchors=[driver,passenger,arm,hand,wheel];
  const position=(o:Group|typeof driver)=>o.getWorldPosition(new Vector3());
  const vector=new Vector3(.28,.34,-.42);
  putOnRoad();car.userData.motion.advance(3,.62,.04,2,0,0);parent.updateMatrixWorld(true);
  const before=anchors.map(position),beforeShell=shell.localToWorld(vector.clone());
  for(const [y,pitch] of [[.017,.005],[-.012,-.003],[0,0]]){
   putOnRoad();car.userData.applyChassisMotion(y,pitch);parent.updateMatrixWorld(true);
   for(let i=0;i<anchors.length;i++)expect(position(anchors[i]).distanceTo(before[i])).toBeLessThan(1e-9);
   const shellMotion=shell.localToWorld(vector.clone()).distanceTo(beforeShell);
   if(y)expect(shellMotion).toBeGreaterThan(.005);
   else expect(shellMotion).toBeLessThan(1e-9);
  }
  car.userData.motion.advance(3,-.62,.08,-4,0,0);parent.updateMatrixWorld(true);
  expect(position(hand).distanceTo(before[3])).toBeGreaterThan(.004);
  car.userData.motion.dispose();
 });
});
