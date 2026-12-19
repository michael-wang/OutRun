import {it,expect} from 'vitest';
import * as THREE from 'three';
import {ImpactSparks,warmImpactSparks} from '../src/impact-sparks';
import {EngineSound} from '../src/sound';
import {Traffic} from '../src/traffic';
import {TireEffects} from '../src/tire-effects';
it('compact smoke fills high-speed wheel travel at 30 FPS without exceeding its pool',()=>{
 const scene=new THREE.Scene(),fx=new TireEffects(scene);let z=0;
 for(let i=0;i<60;i++){z+=4.5;fx.update((i+1)/30,78,1,['rear-wheel--1','rear-wheel-1','front-wheel--1','front-wheel-1'].map((name,j)=>({name,gap:0,onRoad:true,surface:[j%2?1:-1,0,z+(j>1?5:0)]})),1);}
 expect(fx.inspect().emittedByWheel.every(n=>n>180)).toBe(true);expect(fx.inspect().particles).toBeLessThanOrEqual(192);fx.dispose();
});
it('vehicle sparks burst once and fade, while guardrails retain continuous contact emission',()=>{
 const scene=new THREE.Scene(),p=new THREE.Vector3(),r=new THREE.Vector3(1,0,0),t=new THREE.Vector3(0,0,1),sparks=new ImpactSparks(scene,true);
 sparks.burst(0,p,r,t,.2);sparks.update(.01,p,r,t,1);const small=sparks.inspect().particles;expect(small).toBe(43);expect(sparks.inspect().flash).toBe(true);
 sparks.clear();sparks.burst(0,p,r,t,1);sparks.update(.01,p,r,t,1);expect(sparks.inspect().particles).toBeGreaterThan(small);
 for(let i=2;i<100;i++)sparks.update(i/60,p,r,t,1);expect(sparks.inspect().particles).toBe(0);expect(sparks.inspect().flash).toBe(false);sparks.dispose();
 const rail=new ImpactSparks(scene);for(let i=0;i<100;i++)rail.update(i/60,p,r,t,1);expect(rail.inspect().particles).toBeGreaterThan(0);rail.clear();expect(rail.inspect().particles).toBe(0);rail.dispose();expect(scene.children).toHaveLength(0);
});
it('fans hot metal above and below contact, falls under gravity and fades',()=>{
 const scene=new THREE.Scene(),p=new THREE.Vector3(2,.65,6),r=new THREE.Vector3(1,0,0),t=new THREE.Vector3(0,.4,1).normalize(),fx=new ImpactSparks(scene,true,true);
 fx.update(1,p,r,t,0);fx.burst(1,p,r,t,1,'metal',45,1);fx.update(1.16,p,r,t,0,45);
 const mesh=scene.getObjectByName('vehicle-sparks') as THREE.Points<THREE.BufferGeometry,THREE.ShaderMaterial>;
 const positions=mesh.geometry.attributes.position,alpha=mesh.geometry.attributes.alpha;
 expect(fx.inspect().particles).toBe(62);
 expect(mesh.geometry.attributes.style.getX(0)).toBe(3);
 expect(mesh.material.depthTest).toBe(true);
 expect(mesh.material.vertexShader).toContain('4.,21.');
 expect(mesh.material.vertexShader).toContain('1.,5.'); // nonmetal footprint stays unchanged
 const heights=[];
 for(let i=0;i<positions.count;i++) if(alpha.getX(i)>0){
  heights.push(positions.getY(i));
  expect(positions.getY(i)).toBeGreaterThan(p.y-.44);
  expect(positions.getY(i)).toBeLessThanOrEqual(p.y+.4);
  expect(positions.getZ(i)).toBeGreaterThan(p.z);
  expect(positions.getZ(i)).toBeLessThan(p.z+45*.1); // head always trails the car
 }
 expect(Math.max(...heights)).toBeGreaterThan(.8);expect(Math.min(...heights)).toBeLessThan(.6);
 fx.update(1.30,p,r,t,0);expect(fx.inspect().particles).toBe(62);expect(alpha.getX(0)).toBeGreaterThan(.6);
 const prevZ=positions.getZ(0);fx.update(1.31,p,r,t,0,0);expect(positions.getZ(0)).toBeLessThan(prevZ);
 fx.burst(1.31,p,r,t,1,'concrete');fx.burst(1.31,p,r,t,1,'stone');fx.update(1.32,p,r,t,0);
 expect(mesh.geometry.attributes.style.getX(62)).toBe(1);
 expect(mesh.geometry.attributes.style.getX(71)).toBe(2);
 expect(mesh.geometry.attributes.style.getX(0)).toBe(3); // another collision cannot recolor the older sparks
 fx.update(1.67,p,r,t,0);expect(fx.inspect().particles).toBe(41); // dust and old metal gone, stone remains
 fx.update(1.83,p,r,t,0);expect(fx.inspect().particles).toBe(0);fx.dispose();
});
it('surface audio follows wheel contact and speed without skid or audio unlock',()=>{
 const audio=new EngineSound();audio.update(60,0,true);for(let i=0;i<60;i++)audio.surface(60,0,1/60);expect(audio.inspect().gravelLevel).toBe(0);
 for(let i=0;i<60;i++)audio.surface(60,2,1/60);expect(audio.inspect().gravelLevel).toBeGreaterThan(.15);expect(audio.inspect().skidIntensity).toBe(0);
 for(let i=0;i<60;i++)audio.surface(60,0,1/60);expect(audio.inspect().gravelLevel).toBeLessThan(.0001);audio.impact(1,'vehicle');expect(audio.inspect().lastImpact).toBe('vehicle');audio.impact(1);expect(audio.inspect().lastImpact).toBe('guardrail');audio.pause();expect(audio.inspect().gravelLevel).toBe(0);
});
it('traffic contact shadows are distance invariant, grade aligned and bounded',()=>{
 const scene=new THREE.Scene(),sample=(d:number)=>({position:new THREE.Vector3(0,.1*d,d),right:new THREE.Vector3(1,0,0),tangent:new THREE.Vector3(0,.1,1).normalize(),roadHeading:0,curvature:0}),traffic=new Traffic(scene,sample,()=>7,69000,1);
 traffic.update(0,350);const a=traffic.inspect().actors.find(a=>a.id===0)!;let previous:number[]|undefined;
 for(const gap of [200,100,50,25]){traffic.update(0,a.distance-gap);const info=traffic.inspect(),shadows=scene.getObjectByName('traffic-contact-shadows') as THREE.InstancedMesh,index=info.actors.findIndex(b=>b.id===a.id),m=new THREE.Matrix4();shadows.getMatrixAt(index,m);expect(shadows.count).toBe(info.actors.filter(a=>a.visible).length);expect(m.elements[13]).toBeCloseTo(a.distance*.1+.035,3);if(previous)expect(m.elements).toEqual(previous);previous=[...m.elements];expect(info.shadowCasting).toBe(false);}
 traffic.reset();expect(traffic.inspect().contactShadows).toBe(0);traffic.dispose();expect(scene.children).toHaveLength(0);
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
