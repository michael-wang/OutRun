import {expect,it} from 'vitest';
import * as T from 'three';
import {createArcadeRival,arcadeRivalPaints} from '../src/arcade-rival';
import {createArcadePlayerCar} from '../src/car';
import {distantRoadster} from '../src/city/distant-roadster.mjs';
import {roadsterCasterGeometry,installRoadsterCaster} from '../src/city/vehicle-shadow.mjs';

it('keeps both copies of an instanced part at their real position in the far model',()=>{
 const car=new T.Group();
 const trim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),2);
 trim.setMatrixAt(0,new T.Matrix4().makeTranslation(-3,0,0));
 trim.setMatrixAt(1,new T.Matrix4().makeTranslation(3,0,0));
 car.add(trim);const result=distantRoadster(car);
 const bounds=new T.Box3().setFromObject(result);
 expect(bounds.min.x).toBeCloseTo(-3.5);expect(bounds.max.x).toBeCloseTo(3.5);
 expect(result.children[0].geometry.attributes.position.count).toBe(72);
});

it('retains the playing model and a single bounded moving sun caster across both rival LODs',()=>{
 const {model}=createArcadeRival(arcadeRivalPaints[0]),base=new T.Box3().setFromObject(model,true);
 const far=distantRoadster(model);expect(far).toBeTruthy();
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
});

it('builds a fixed-roof rival with no hero occupants, and keeps matching road wheel locations',()=>{
 const {model}=createArcadeRival(arcadeRivalPaints[0]),hero=createArcadePlayerCar();
 const roof=model.getObjectByName('rival-fastback-body-and-roof') as T.Mesh;
 const gloss=model.getObjectByName('rival-opaque-cabin-glass') as T.Mesh;
 expect(roof).toBeTruthy();expect((gloss.material as T.Material).transparent).toBe(false);
 expect(new T.Box3().setFromObject(roof).max.y).toBeGreaterThan(1.40);
 for(const name of ['driver','passenger','left-hand-drive-steering-wheel'])expect(model.getObjectByName(name)).toBeUndefined();
 expect(hero.getObjectByName('driver')).toBeTruthy();expect(hero.getObjectByName('passenger')).toBeTruthy();
 let rivalTris=0,heroTris=0,rivalMeshes=0,heroMeshes=0;
 model.traverse(o=>{if(o instanceof T.Mesh){rivalMeshes++;rivalTris+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;}});
 hero.traverse(o=>{if(o instanceof T.Mesh){heroMeshes++;heroTris+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;}});
 expect(rivalTris).toBeLessThan(heroTris*.25);expect(rivalMeshes).toBeLessThan(heroMeshes*.5);
 for(const name of ['front-wheel-1','front-wheel--1','rear-wheel-1','rear-wheel--1'])expect(model.getObjectByName(name)!.position.toArray()).toEqual(hero.getObjectByName(name)!.position.toArray());
 hero.userData.motion.dispose();
});
