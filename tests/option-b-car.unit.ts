import {it,expect,vi} from 'vitest';
import * as THREE from 'three';
import {createCar,createArcadePlayerCar} from '../src/car';
import {attachOptionB,loadOptionB} from '../src/option-b-car';
import {canonicalGameQuery} from '../src/runtime-query';
import {gtWheelVisuals,optionBLighting} from '../src/option-b-details';

function asset(){
 const root=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(2.1,1.2,4.9),new THREE.MeshStandardMaterial());
 body.name='option-b-body';root.add(body);return root;
}
it('keeps legacy URL parsing explicit and creates the shared classic chassis',()=>{
 expect(canonicalGameQuery(new URLSearchParams('hero3d=1')).has('hero3d')).toBe(import.meta.env.DEV);
 expect(canonicalGameQuery(new URLSearchParams('hero3d=other')).has('hero3d')).toBe(false);
 expect(createCar().getObjectByName('hero-classic-body-shell')!.visible).toBe(true);
});
it('swaps only body after validation and preserves controls, grip, wheel pivots and paint',()=>{
 const car=createCar(true),motion=car.userData.motion,pivots=car.userData.wheelPivots;
 const shell=car.getObjectByName('hero-classic-body-shell') as THREE.Mesh;
 const driver=car.getObjectByName('driver'),passenger=car.getObjectByName('passenger');
 const grip=car.getObjectByName('driver-right-hand-steering')!;
 const rest=car.getObjectByName('driver-left-arm-resting-on-door')!;
 const fixed=rest.getWorldPosition(new THREE.Vector3());
 const replacement=asset();attachOptionB(car,replacement);
 expect(shell.visible).toBe(false);
 expect(car.userData.motion).toBe(motion);expect(car.userData.wheelPivots).toBe(pivots);
 expect(car.getObjectByName('original-windshield')!.visible).toBe(false);
 expect(car.getObjectByName('original-rear-hardware')!.visible).toBe(false);
 expect(car.getObjectByName('option-b-brand-plate')).toBeDefined();
 expect((car.getObjectByName('option-b-painted-tail') as THREE.Mesh).material).toBe(shell.material);
 expect(car.getObjectByName('option-b-wheel-arches')).toBeUndefined();
 expect(car.getObjectByName('option-b-glass')).toBeDefined();
 expect(pivots).toHaveLength(4);
 expect(pivots.every((p:THREE.Group)=>!!p.getObjectByName('option-b-brake-disc'))).toBe(true);
 expect(car.getObjectByName('driver')).toBe(driver);expect(car.getObjectByName('passenger')).toBe(passenger);
 expect((replacement.children[0] as THREE.Mesh).material).toBe(shell.material);
 car.userData.paintController.set('pure-white');
 expect(car.userData.paintController.inspect().color).toBe('pure-white');
 for(const steer of [-1,1]){
  for(let i=0;i<60;i++)motion.advance(.5,steer,1/60);
  car.updateMatrixWorld(true);
  expect(grip.parent!.rotation.z).toBeCloseTo(steer*.98);
  expect(rest.getWorldPosition(new THREE.Vector3()).distanceTo(fixed)).toBeLessThan(.0001);
 }
 const lamps=car.userData.brakeLights,idle=lamps.inspect().emissiveIntensity;
 lamps.set(true);expect(lamps.inspect().emissiveIntensity).toBeGreaterThan(idle);
 lamps.reset();expect(lamps.inspect().emissiveIntensity).toBe(idle);
});
it('uses the shared player footprint even before the art loads, with unchanged fallback geometry and axles',()=>{
 const car=createArcadePlayerCar(),{collisionHalf,wheelPivots,motion}=car.userData;
 const half=new THREE.Box3().setFromObject(car).getSize(new THREE.Vector3()).multiplyScalar(.5);
 expect(collisionHalf.x).toBeCloseTo(1.124,3);
 expect(collisionHalf.z).toBeCloseTo(2.332,3);
 expect(half.x).toBeCloseTo(1.239,3);
 expect(half.z).toBeCloseTo(2.408,3);
 expect(wheelPivots.map((wheel:THREE.Group)=>wheel.position.toArray())).toEqual(
  [-1,1].flatMap(side=>[-1.45,1.38].map(z=>[side*1.055,.46,z])));
 motion.dispose();
});

it('leaves the arcade player collision envelope, cabin motion and tyre pivots identical across models',()=>{
 const car=createArcadePlayerCar(),{collisionHalf,wheelPivots,motion,applyChassisMotion}=car.userData;
 const positions=wheelPivots.map((wheel:THREE.Group)=>wheel.position.toArray());
 const cradle=car.getObjectByName('stable-cabin');
 attachOptionB(car,asset());
 expect(car.userData.collisionHalf).toBe(collisionHalf);
 expect(car.userData.motion).toBe(motion);
 expect(car.userData.applyChassisMotion).toBe(applyChassisMotion);
 expect(car.getObjectByName('stable-cabin')).toBe(cradle);
 expect(car.userData.wheelPivots).toBe(wheelPivots);
 expect(wheelPivots.map((wheel:THREE.Group)=>wheel.position.toArray())).toEqual(positions);
 motion.dispose();
});
it('keeps the GT contact envelope and separates headlight, running and brake states',()=>{
 for(const side of [-1,1]){
  const v=gtWheelVisuals(side);v.tire.computeBoundingBox();const box=v.tire.boundingBox!;
  expect(box.max.y).toBeCloseTo(.46);expect(box.min.y).toBeCloseTo(-.46);
  expect(box.max.z).toBeCloseTo(.46);expect(box.min.z).toBeCloseTo(-.46);
  expect(box.max.x-box.min.x).toBeCloseTo(.29);
 }
 const front=new THREE.MeshStandardMaterial(),rear=new THREE.MeshStandardMaterial(),core=new THREE.MeshStandardMaterial();
 for(const dusk of [false,true]){
  const lights=optionBLighting(front,rear,dusk,core);expect(lights.inspect().headlightsEnabled).toBe(dusk);
  for(const enabled of [false,true])for(const braking of [false,true]){
   lights.setHeadlights(enabled);lights.set(braking);const s=lights.inspect();
   expect(s.tailRunningEnabled).toBe(enabled);expect(s.braking).toBe(braking);
   expect(s.frontEmissiveIntensity).toBe(enabled?2.4:0);expect(s.emissiveIntensity).toBe(braking?1.7:enabled?.55:0);
   expect(core.emissiveIntensity).toBe(braking?2.6:enabled?.88:0);
  }
  lights.reset();expect(lights.inspect().braking).toBe(false);expect(lights.inspect().tailRunningEnabled).toBe(true);
 }
});
it('leaves original fully visible for invalid geometry and missing local asset',async()=>{
 const car=createCar();const shell=car.getObjectByName('hero-classic-body-shell')!;
 const invalid=asset();invalid.scale.setScalar(100);
 expect(()=>attachOptionB(car,invalid)).toThrow();expect(shell.visible).toBe(true);
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:false}));
 try{expect((await loadOptionB(car,new AbortController().signal)).state).toBe('fallback');expect(shell.visible).toBe(true);}
 finally{vi.unstubAllGlobals();}
});

it('locates both modern flame emitters inside the gold-rimmed cutouts',()=>{
 const car=createArcadePlayerCar();
 const legacy=car.userData.exhaustOutlets;
 attachOptionB(car,asset());car.updateMatrixWorld(true);
 const frame=car.getObjectByName('option-b-exhaust-frames')!;
 const recess=car.getObjectByName('option-b-recesses')!;
 const outlets:THREE.Object3D[]=car.userData.exhaustOutlets;
 expect(outlets).toHaveLength(2);
 expect(outlets).not.toBe(legacy);
 for(const outlet of outlets){
  const origin=outlet.getWorldPosition(new THREE.Vector3());origin.z-=1;
  const ray=new THREE.Raycaster(origin,new THREE.Vector3(0,0,1));
  expect(ray.intersectObject(frame)).toHaveLength(0);
  expect(ray.intersectObject(recess).length).toBeGreaterThan(0);
  const offset=new THREE.Vector3(0,.05,0);
  expect(new THREE.Raycaster(origin.clone().add(offset),new THREE.Vector3(0,0,1)).intersectObject(frame).length).toBeGreaterThan(0);
 }
});
