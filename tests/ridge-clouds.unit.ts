import {describe,it,expect,vi} from 'vitest';
import * as T from 'three';
import {cloudNoise} from '../src/wild-ridge-h1/clouds';
import {daybreak} from '../src/wild-ridge-h1/daybreak';
import {morningSky} from '../src/wild-ridge-h1/morning';
import {disposeScene} from '../src/dispose-scene';

describe('Wild Ridge mobile cloud field',()=>{
 it('keeps the four cell weights and one bounded texture across changes of station',()=>{
  const noise=cloudNoise(),scene=new T.Scene();
  const sky=daybreak(noise),render=morningSky(sky);
  scene.add(new T.Mesh(new T.SphereGeometry(),render));
  const {width,height,data}=noise.image;
  expect([width,height,data.byteLength]).toEqual([2048,2048,4*1024*1024]);
  expect(noise.format).toBe(T.RedFormat);
  expect([noise.minFilter,noise.magFilter]).toEqual([T.LinearFilter,T.LinearFilter]);
  expect(noise.generateMipmaps).toBe(false);
  expect([noise.wrapS,noise.wrapT]).toEqual([T.RepeatWrapping,T.RepeatWrapping]);
  // R8 samples of the original single-precision hash on either side of zero.
  const at=(x:number,z:number)=>data[(z+512)*width+x+512];
  expect([at(0,0),at(1,1),at(-1,-1),at(-100,153),at(1352,8)]).toEqual([0,215,254,200,230]);
  const original=daybreak();
  expect(original.uniforms.cloudNoise.value).toBeUndefined();
  for(const s of [1460,6100,7900,11240,0,6100]){
   sky.at(s);original.at(s);
   expect(sky.weather.equals(original.weather)&&sky.sun.equals(original.sun)).toBe(true);
   expect(render.uniforms.cloudNoise.value).toBe(noise);
   expect(render.uniforms.weather.value).toBe(sky.weather);
  }
  const dispose=vi.fn();
  noise.addEventListener('dispose',dispose);
  disposeScene(scene);
  expect(dispose).toHaveBeenCalledTimes(1);
 });
});
