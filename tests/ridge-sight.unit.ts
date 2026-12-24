import * as T from 'three';
import {describe,expect,it} from 'vitest';
import {behindRidge,hillsideView,skipHiddenRig} from '../src/wild-ridge-h1/sight';

describe('Wild Ridge mobile hillside visibility',()=>{
 it.each([[1,0],[-1,0],[0,1],[0,-1]])('keeps openings and tall crowns visible along (%i,%i)',(x,z)=>{
  const grid={height:new Float32Array(51*51),step:10,x0:-250,z0:-250,nx:51,nz:51};
  const eye=new T.Vector3(0,10,0);
  const box=new T.Box3().setFromCenterAndSize(new T.Vector3(180*x,10,180*z),new T.Vector3(30,4,30));
  const ridge=(i:number)=>(25+4*z+i*x)*51+25+4*x+i*z;
  expect(behindRidge(grid,eye,box)).toBe(false);
  for(let i=-25;i<=25;i++)grid.height[ridge(i)]=17;
  expect(behindRidge(grid,eye,box)).toBe(true);
  grid.height[ridge(0)]=8;
  expect(behindRidge(grid,eye,box)).toBe(false);
  grid.height[ridge(0)]=17;
  box.max.y=50;
  expect(behindRidge(grid,eye,box)).toBe(false);
 });
 it('only suppresses an occluded caster during the active eye pass, then reveals it after a jump',()=>{
  const grid={height:new Float32Array(51*51),step:10,x0:-250,z0:-250,nx:51,nz:51,at:()=>0};
  grid.height.fill(25,21*51,22*51);
  const eye=new T.PerspectiveCamera(60,1,.1,500),other=eye.clone();
  eye.position.set(0,10,0);
  const group=new T.Group(),g=new T.BoxGeometry(),m=new T.MeshBasicMaterial();
  const stand=new T.InstancedMesh(g,m,2),surface=new T.Mesh(g,m);
  for(let i=0;i<2;i++)stand.setMatrixAt(i,new T.Matrix4().makeTranslation(i,10,-180));
  stand.castShadow=true;surface.position.set(0,10,-180);group.add(stand,surface);
  const sight=hillsideView(grid,[group]);
  const draw=(camera:T.Camera,count:number)=>{
   stand.onBeforeRender(null!,null!,camera,g,m,null!);
   expect(stand.count).toBe(count);
   stand.onAfterRender(null!,null!,camera,g,m,null!);
   expect(stand.count).toBe(2);
  };
  sight.update(eye);
  expect(surface.visible).toBe(false);
  expect(stand.visible&&stand.castShadow).toBe(true);
  expect(stand.count).toBe(2);
  draw(other,2);draw(eye,0);
  sight.restore();draw(eye,2);
  eye.position.z=-80;sight.update(eye);
  expect(surface.visible).toBe(true);draw(eye,2);
 });
 it('keeps transforms through a camera jump and shares plant buffers without sharing instance bindings',()=>{
  const grid={height:new Float32Array(51*51),step:10,x0:-250,z0:-250,nx:51,nz:51,at:()=>0};
  const scene=new T.Scene(),group=new T.Group(),material=new T.MeshBasicMaterial();
  const shape=new T.PlaneGeometry(2,3);
  shape.setAttribute('profile',new T.Float32BufferAttribute(new Float32Array(12),3));
  shape.setDrawRange(0,3);
  const trees=[0,1].map(i=>{
   const mesh=new T.InstancedMesh(shape,material,1);
   mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(i*5,0,0));
   mesh.position.y=6;mesh.visible=false;group.add(mesh);
   return mesh;
  });
  scene.add(group);group.position.set(2,4,-50);
  const sight=hillsideView(grid,[group]),eye=new T.PerspectiveCamera(60,1,.1,500);
  expect(trees[0].geometry).not.toBe(trees[1].geometry);
  for(const t of trees){
   expect(t.geometry.attributes.position).toBe(shape.attributes.position);
   expect(t.geometry.attributes.profile).toBe(shape.attributes.profile);
   expect(t.geometry.index).toBe(shape.index);
   expect(t.geometry.drawRange).toEqual(shape.drawRange);
   t.visible=true;
  }
  eye.position.set(0,10,-80);sight.update(eye);
  expect(trees.every(t=>!t.visible)).toBe(true);
  eye.position.z=0;sight.restore();sight.update(eye);
  scene.updateMatrixWorld(true);
  for(const t of trees){
   expect(t.visible).toBe(true);
   expect(new T.Vector3().setFromMatrixPosition(t.matrixWorld).toArray()).toEqual([2,10,-50]);
  }
 });
 it('resumes a hidden traffic rig and its moving children before the first draw',()=>{
  const scene=new T.Scene(),model=new T.Group(),wheel=new T.Group();
  scene.add(model);model.add(wheel);skipHiddenRig(model);
  model.position.x=3;wheel.position.y=1;scene.updateMatrixWorld();
  const pose=()=>new T.Vector3().setFromMatrixPosition(wheel.matrixWorld).toArray();
  expect(pose()).toEqual([3,1,0]);
  model.visible=false;model.position.x=-80;wheel.position.y=2;
  scene.updateMatrixWorld(true);
  expect(pose()).toEqual([3,1,0]);
  expect(model.parent).toBe(scene);
  model.visible=true;scene.updateMatrixWorld();
  expect(pose()).toEqual([-80,2,0]);
 });
});
