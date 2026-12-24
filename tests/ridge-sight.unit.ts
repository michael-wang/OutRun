import * as T from 'three';
import {describe,expect,it} from 'vitest';
import {behindRidge,hillsideView} from '../src/wild-ridge-h1/sight';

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
});
