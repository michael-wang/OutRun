import {expect,it} from 'vitest';
import * as T from 'three';
import {CoastVisibleInstances} from '../src/coast-visible-instances';
import {WheelContactPatch} from '../src/wheel-contact-patch';

it('keeps every visible instance when reversing the camera and restores the full shadow batch',()=>{
 const geometry=new T.BoxGeometry(),m=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),4);
 for(const [i,x] of [-100,-5,5,100].entries())m.setMatrixAt(i,new T.Matrix4().makeTranslation(x,0,0));
 const original=(m.instanceMatrix.array as Float32Array).slice();
 const set=new CoastVisibleInstances(m,original);
 const cam=new T.PerspectiveCamera(60,1,1,35);
 function look(x:number){cam.position.set(x,0,14);cam.lookAt(x,0,0);cam.updateMatrixWorld();
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));}
 function positions(){return Array.from({length:m.count},(_,i)=>m.instanceMatrix.array[i*16+12]);}
 const center=look(0);set.update(center,false);expect(positions()).toEqual([-5,5]);
 set.update(look(100),false);expect(positions()).toEqual([100]);
 set.update(look(400),false);expect(m.count).toBe(0);
 set.update(look(-100),false);expect(positions()).toEqual([-100]);
 set.update(center,true);expect(positions()).toEqual([-100,-5,5,100]);expect(m.instanceMatrix.array).toEqual(original);

 // A hidden suffix must not retain its partial scale when the camera turns back.
 const entering=new CoastVisibleInstances(m,original,100);
 entering.update(center,true,140);
 expect(positions()).toEqual([-100,-5,5,100]);
 expect(m.instanceMatrix.array[48]).toBeGreaterThan(0);
 expect(m.instanceMatrix.array[48]).toBeLessThan(1);
 entering.update(look(-100),false,200);
 expect(positions()).toEqual([-100]);
 entering.update(center,true,200);
 expect(m.instanceMatrix.array).toEqual(original);
 const version=m.instanceMatrix.version;
 entering.update(center,true,205);
 expect(m.instanceMatrix.version).toBe(version);
});

it('reuses immutable wheel faces and detects changed buffered geometry at the same station',()=>{
 const geo=new T.PlaneGeometry(6,6).rotateX(-Math.PI/2),m=new T.Mesh(geo,new T.MeshBasicMaterial());
 m.userData.chunkIndex=0;m.userData.rayRanges=[{start:0,end:4,offset:0,count:6}];
 const group=new T.Group();group.add(m);const patch=new WheelContactPatch(true);
 const ray=new T.Raycaster(new T.Vector3(.4,4,.6),new T.Vector3(0,-1,0),0,12);
 const height=()=>{expect(patch.prepare([group],2)).toBe(true);expect(patch.intersect(ray)).toBe(true);return patch.point.y;};
 expect(height()).toBeCloseTo(0);expect(height()).toBeCloseTo(0);
 geo.translate(0,.7,0);expect(height()).toBeCloseTo(.7);
 group.remove(m);expect(patch.prepare([group],2)).toBe(true);expect(patch.intersect(ray)).toBe(false);
});
