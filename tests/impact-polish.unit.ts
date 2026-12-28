import {it,expect} from 'vitest';
import * as THREE from 'three';
import {ImpactSparks,warmImpactSparks} from '../src/impact-sparks';
import {EngineSound} from '../src/sound';
it('vehicle sparks burst once and fade, while guardrails retain continuous contact emission',()=>{
 const scene=new THREE.Scene(),p=new THREE.Vector3(),r=new THREE.Vector3(1,0,0),t=new THREE.Vector3(0,0,1),sparks=new ImpactSparks(scene,true);
 sparks.burst(0,p,r,t,.2);sparks.update(.01,p,r,t,1);const small=sparks.inspect().particles;expect(small).toBe(43);expect(sparks.inspect().flash).toBe(true);
 sparks.clear();sparks.burst(0,p,r,t,1);sparks.update(.01,p,r,t,1);expect(sparks.inspect().particles).toBeGreaterThan(small);
 for(let i=2;i<100;i++)sparks.update(i/60,p,r,t,1);expect(sparks.inspect().particles).toBe(0);expect(sparks.inspect().flash).toBe(false);sparks.dispose();
 const rail=new ImpactSparks(scene);for(let i=0;i<100;i++)rail.update(i/60,p,r,t,1);expect(rail.inspect().particles).toBeGreaterThan(0);rail.clear();expect(rail.inspect().particles).toBe(0);rail.dispose();expect(scene.children).toHaveLength(0);
});
it('surface audio follows wheel contact and speed without skid or audio unlock',()=>{
 const audio=new EngineSound();audio.update(60,0,true);for(let i=0;i<60;i++)audio.surface(60,0,1/60);expect(audio.inspect().gravelLevel).toBe(0);
 for(let i=0;i<60;i++)audio.surface(60,2,1/60);expect(audio.inspect().gravelLevel).toBeGreaterThan(.15);expect(audio.inspect().skidIntensity).toBe(0);
 for(let i=0;i<60;i++)audio.surface(60,0,1/60);expect(audio.inspect().gravelLevel).toBeLessThan(.0001);audio.impact(1,'vehicle');expect(audio.inspect().lastImpact).toBe('vehicle');audio.impact(1);expect(audio.inspect().lastImpact).toBe('guardrail');audio.pause();expect(audio.inspect().gravelLevel).toBe(0);
});

it('prerolls the actual particle and flash buffers, invisibly, without creating a contact',()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),fx=new ImpactSparks(scene,true,true);
 fx.clear();
 const mesh=scene.getObjectByName('vehicle-sparks') as THREE.Points;
 const flash=scene.getObjectByName('vehicle-impact-flash') as THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
 let draws=0;
 const renderer={render(drawScene:THREE.Scene,drawCamera:THREE.Camera){
  expect(drawScene).toBe(scene);expect(drawCamera).toBe(camera);
  expect(mesh.visible).toBe(true);expect(flash.visible).toBe(true);
  expect(mesh.geometry.attributes.alpha.getX(0)).toBe(0);expect(flash.material.uniforms.alpha.value).toBe(0);draws++;
 }} as THREE.WebGLRenderer;
 warmImpactSparks(renderer,scene,camera,fx);
 expect(draws).toBe(1);expect(mesh.visible).toBe(false);expect(fx.inspect()).toMatchObject({particles:0,flash:false});fx.dispose();
});
