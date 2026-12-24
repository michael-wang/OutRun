import * as T from 'three';
import {describe,expect,it} from 'vitest';
import {behindRidge} from '../src/wild-ridge-h1/sight';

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
});
