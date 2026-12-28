import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import {TireEffects,type TireContact} from '../src/tire-effects';
const contacts=(z:number,road=true):TireContact[]=>['rear','front'].flatMap(axle=>[-1,1].map(side=>({name:`${axle}-wheel-${side}`,gap:0,surface:[side,0,z],normal:[0,1,0],onRoad:road})));
describe('bounded contact-driven tire effects',()=>{
 it('emits player drift trails from grounded rear tires with no brake, burnout or audio skid input',()=>{
  const scene=new THREE.Scene(),fx=new TireEffects(scene);
  try{
   for(let i=1;i<=40;i++){
    const wheels=contacts(i*1.5);
    wheels[0].onRoad=i>20;
    fx.update(i/60,60,0,wheels,1,0,1);
    if(i===20)expect(fx.inspect().emittedByWheel[0]).toBe(0);
   }
   const [left,right,...front]=fx.inspect().emittedByWheel;
   expect(left).toBeGreaterThan(0);expect(right).toBeGreaterThan(left);
   expect(front).toEqual([0,0]);
   fx.update(2,60,0,contacts(180),1);
   expect(fx.inspect().particles).toBe(0);
  }finally{fx.dispose();}
 });
 it('requires meaningful slip, speed and real asphalt contact, then expires after grip returns',()=>{
  const scene=new THREE.Scene(),fx=new TireEffects(scene);
  for(let i=1;i<60;i++)fx.update(i/60,65,0,contacts(i),200);expect(fx.inspect().particles).toBe(0);expect(fx.inspect().segments).toBe(0);
  for(let i=60;i<90;i++)fx.update(i/60,65,1,contacts(i,false),200);expect(fx.inspect().particles).toBe(0);
  for(let i=90;i<150;i++)fx.update(i/60,65,1,contacts(i),200);expect(fx.inspect().particles).toBeGreaterThan(0);expect(fx.inspect().segments).toBeGreaterThan(0);
  const marks=scene.getObjectByName('tire-marks') as THREE.Mesh,p=marks.geometry.getAttribute('position');
  for(let i=0;i<fx.inspect().segments*6;i++)expect(p.getY(i)).toBeCloseTo(.014,5);
  for(let i=150;i<1400;i++)fx.update(i/60,65,0,contacts(i),200);expect(fx.inspect().particles).toBe(0);expect(fx.inspect().segments).toBe(0);expect(marks.visible).toBe(false);fx.dispose();expect(scene.children).toHaveLength(0);
 });
 it('reuses two geometries through ten minutes of drifting and resets without stale trails',()=>{
  const scene=new THREE.Scene(),fx=new TireEffects(scene),ids=scene.children.map(o=>(o as THREE.Mesh).geometry.uuid);
  for(let i=1;i<=36000;i++)fx.update(i/60,65,1,contacts(i),200);
  expect(fx.inspect()).toMatchObject({particleCapacity:192,segments:768,geometries:2});expect(fx.inspect().particles).toBeGreaterThan(100);expect(fx.inspect().particles).toBeLessThanOrEqual(192);expect(scene.children.map(o=>(o as THREE.Mesh).geometry.uuid)).toEqual(ids);
  fx.clear();expect(fx.inspect().particles).toBe(0);expect(fx.inspect().segments).toBe(0);expect(scene.children.every(o=>!o.visible)).toBe(true);
  fx.update(.016,65,1,contacts(999999),200);expect(fx.inspect().segments).toBe(0);fx.dispose();
 });
});

describe('R4c smoke drift in shared wind',()=>{
 it('lays two continuous rival trails through a bend and fades them without bridging lost contact',()=>{
  const scene=new THREE.Scene(),parent=new TireEffects(scene),rival=new TireEffects(scene,'smoke',parent);
  const geometry=(scene.children.filter(o=>o.name==='tire-smoke')[1] as THREE.Mesh).geometry;
  const span=geometry.getAttribute('trailSpan'),alpha=geometry.getAttribute('alpha');
  const wheels=(z:number)=>contacts(z).slice(0,2).map(c=>({...c,surface:[c.surface![0]+z*z*.001,0,z]}));
  try{
   for(let i=0;i<=60;i++)rival.update(i/60,65,1,wheels(i*1.5),1,0,1);
   const [left,right,frontLeft,frontRight]=rival.inspect().emittedByWheel;
   expect(left).toBeGreaterThanOrEqual(18);expect(right).toBe(left);
   expect(frontLeft+frontRight).toBe(0);
   const live=Array.from({length:span.count},(_,i)=>i).filter(i=>alpha.getX(i)>.01);
   expect(live.reduce((distance,i)=>distance+span.getZ(i),0)).toBeGreaterThan(140);
   expect(live.some(i=>span.getX(i)>.5)).toBe(true);
   rival.update(1.02,65,0,[],1);
   rival.update(1.04,65,1,wheels(400),1,0,1);
   for(let i=0;i<span.count;i++)expect(Math.abs(span.getZ(i))).toBeLessThan(8);
   rival.update(2.5,65,0,[],1);
   expect(rival.inspect()).toMatchObject({particles:0,particleCapacity:48,geometries:2});
   expect(rival.inspect().segments).toBeGreaterThan(0);
  }finally{rival.dispose();parent.dispose();}
 });
});
 
describe('R4d: heterogeneous stationary launch plumes',()=>{
 it('keeps fixed geometry and road marks while staggering rival smoke',()=>{
  const aScene=new THREE.Scene(),bScene=new THREE.Scene();
  const a=new TireEffects(aScene),b=new TireEffects(bScene);
  a.setEmitterSeed(1);b.setEmitterSeed(4);
  for(let i=1;i<=48;i++){
   const c=contacts(0);
   a.update(i/60,0,0,c,200,.5);
   b.update(i/60,0,0,c,200,.5);
  }
  const ca=a.inspect(),cb=b.inspect();
  expect(ca.particles).toBeGreaterThan(6);
  expect(ca.particles).toBeLessThan(60);
  expect(cb.particles).toBeGreaterThan(6);
  expect(cb.particles).toBeLessThan(60);
  expect(ca.particles).not.toBe(cb.particles);
  expect(ca.segments).toBe(0);expect(cb.segments).toBe(0);
  const centers=(scene:THREE.Scene)=>((scene.getObjectByName('tire-smoke') as THREE.Mesh).geometry.getAttribute('center'));
  expect(centers(aScene).getX(4)).not.toBe(centers(bScene).getX(4));
  expect(ca.geometries).toBe(2);
  a.dispose();b.dispose();
 });
});

describe('R4e: individual smoke cloud silhouette and emitter identity',()=>{
 it('keeps one shader program, two geometries, but gives rivals distinct tint and silhouette',()=>{
  const one=new THREE.Scene(),two=new THREE.Scene();
  const a=new TireEffects(one),b=new TireEffects(two);
  a.setEmitterSeed(1);b.setEmitterSeed(2);
  const input=contacts(0);
  for(let i=1;i<=70;i++){
   a.update(i/60,0,0,input,200,.7);
   b.update(i/60,0,0,input,200,.7);
  }
  const mesh=(scene:THREE.Scene)=>scene.getObjectByName('tire-smoke') as THREE.Mesh;
  const ma=mesh(one).material as THREE.ShaderMaterial;
  const mb=mesh(two).material as THREE.ShaderMaterial;
  expect(ma.fragmentShader).toBe(mb.fragmentShader);
  expect(ma.fragmentShader).toContain('float core=');
  expect(ma.fragmentShader).toContain('warmCool');
  const tonesA=mesh(one).geometry.getAttribute('tone');
  const tonesB=mesh(two).geometry.getAttribute('tone');
  expect(tonesA.getX(3)).not.toBe(tonesB.getX(3));
  expect(a.inspect().emitterTone).not.toBe(b.inspect().emitterTone);
  expect(a.inspect().particles).toBeGreaterThan(5);
  expect(b.inspect().particles).toBeGreaterThan(5);
  expect(a.inspect()).toMatchObject({geometries:2,particleCapacity:192});
  expect(b.inspect()).toMatchObject({geometries:2,particleCapacity:192});
  a.dispose();b.dispose();
 });
});
