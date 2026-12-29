import {expect,it} from 'vitest';
import * as T from 'three';
import {createArcadeRival,arcadeRivalPaints,createCompetitionRival,rivalBodyFade} from '../src/arcade-rival';
import {distantRoadster} from '../src/city/distant-roadster.mjs';
import {roadsterCasterGeometry,installRoadsterCaster} from '../src/city/vehicle-shadow.mjs';

it('keeps both copies of an instanced part at their real position in the far model',()=>{
 const car=new T.Group();
 const trim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),2);
 trim.setMatrixAt(0,new T.Matrix4().makeTranslation(-3,0,0));
 trim.setMatrixAt(1,new T.Matrix4().makeTranslation(3,0,0));
 car.add(trim);const result=distantRoadster(car);
 if(!result||!(result.children[0] instanceof T.Mesh))throw new Error("Missing distant car mesh");
 const bounds=new T.Box3().setFromObject(result);
 expect(bounds.min.x).toBeCloseTo(-3.5);expect(bounds.max.x).toBeCloseTo(3.5);
 expect(result.children[0].geometry.attributes.position.count).toBe(72);
});

it('retains the playing model and a single bounded moving sun caster across both rival LODs',()=>{
 const {model}=createArcadeRival(arcadeRivalPaints[0]),base=new T.Box3().setFromObject(model,true);
 const far=distantRoadster(model);if(!far)throw new Error("Missing rival LOD");
 const shape=roadsterCasterGeometry(model);
 shape.computeBoundingBox();const box=shape.boundingBox!;
 for(const key of ['x','y','z'] as const){
  expect(box.min[key]).toBeCloseTo(base.min[key],0);expect(box.max[key]).toBeCloseTo(base.max[key],0);
 }
 expect(shape.getAttribute('position').count/3).toBeLessThan(1400);
 const root=new T.Group();root.add(model,far);
 const depthOnly=new T.MeshBasicMaterial({depthWrite:false,colorWrite:false});
 installRoadsterCaster(root,shape,depthOnly);
 for(const farVisible of [false,true,false]){
  model.visible=!farVisible;far.visible=farVisible;
  const casters:T.Object3D[]=[];root.traverseVisible(o=>{if(o.castShadow)casters.push(o);});
  expect(casters.map(o=>o.name)).toEqual(['mobile-roadster-sun-caster']);
 }
 expect(model.userData.motion).toBeTruthy();model.userData.motion.dispose();
});

it('keeps the sequential rival livery live in the far mesh during handoff',()=>{
 const {model,paints,setPaint}=createArcadeRival(arcadeRivalPaints[0]);
 const distant=distantRoadster(model,paints);
 expect(distant).not.toBeNull();
 const body=distant!.children.find(child=>child instanceof T.Mesh&&paints.has(child.material)) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
 expect(body.material.color.getHex()).toBe(arcadeRivalPaints[0]);
 setPaint(arcadeRivalPaints[1]);
 expect(body.material.color.getHex()).toBe(arcadeRivalPaints[1]);
 expect(body.material.emissive.getHex()).toBe(arcadeRivalPaints[1]);
 expect(body.material.emissiveIntensity).toBeLessThan(.2);
 for(const hex of arcadeRivalPaints){
  const {r,g,b}=new T.Color(hex);
  expect(.2126*r+.7152*g+.0722*b).toBeGreaterThan(.56);
 }
 expect(model.userData.brakeLights.inspect().braking).toBe(false);
 model.userData.brakeLights.set(true);expect(model.userData.brakeLights.inspect().emissiveIntensity).toBe(1);
 model.userData.motion.dispose();
 for(const slot of [0,1,2]){
  const car=createCompetitionRival(slot);
  const far=distantRoadster(car.model,car.paints)!;
  const parts=far.children as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[];
  const glass=car.model.getObjectByName('curved-windows') as T.Mesh;
  const brake=car.model.getObjectByName('rival-brake-lamps') as T.Mesh;
  expect(parts.length).toBeLessThanOrEqual(6);
  expect(parts.some(p=>p.material===glass.material)).toBe(true);
  expect(parts.some(p=>p.material===brake.material)).toBe(true);
  const fade=rivalBodyFade(car.model,far);
  for(const opacity of [.5,1]){
   fade(opacity);
   expect(parts.every(p=>p.material.opacity===opacity)).toBe(true);
   car.model.traverse(o=>{if(o instanceof T.Mesh)expect(o.material.opacity).toBe(opacity);});
  }
 }
});
