import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {localDawnHumidity,setWildRidgeDawn} from '../src/mountain/wr-dawn';

it('can reuse the same fog materials on repeated trips without stacking dawn shaders',()=>{
 const material=new T.MeshStandardMaterial(),original=vi.fn(),key=()=> 'body';
 material.onBeforeCompile=original;
 material.customProgramCacheKey=key;
 const source='mix(base,fog,f*.93)';
 const terrain=new T.ShaderMaterial({fragmentShader:source});
 for(let i=0;i<3;i++){
  const scene=new T.Scene(),owner=new AbortController();
  scene.add(new T.Mesh(undefined,[material,terrain]),new T.Mesh(undefined,material));
  setWildRidgeDawn(scene,owner.signal);
  setWildRidgeDawn(scene,owner.signal);
  const shader={vertexShader:'#include <fog_vertex>',fragmentShader:'#include <fog_fragment>',uniforms:{}};
  material.onBeforeCompile(shader as T.WebGLProgramParametersWithUniforms,{} as T.WebGLRenderer);
  expect(original).toHaveBeenCalledTimes(i+1);
  expect(material.customProgramCacheKey()).toBe('body|wr-dawn-1');
  expect(shader.vertexShader.match(/varying float vWrDawnY/g)).toHaveLength(1);
  expect(shader.fragmentShader.match(/float wrWetDepth/g)).toHaveLength(1);
  expect(terrain.uniforms.wrLocalHumidity).toBe(localDawnHumidity);
  owner.abort();
  expect(material.onBeforeCompile).toBe(original);
  expect(material.customProgramCacheKey).toBe(key);
  expect(terrain.fragmentShader).toBe(source);
  expect(terrain.uniforms.wrLocalHumidity).toBeUndefined();
 }
});
