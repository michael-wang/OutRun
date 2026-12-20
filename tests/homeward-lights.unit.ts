import {describe,expect,it} from 'vitest';
import {Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {beamDirection,beamGlare,beamLength,beamRadius} from '../src/homeward/beacon';
import {trafficSight} from '../src/homeward/traffic-sight';
import {newDrive} from '../src/homeward/drive';
import {falcon} from '../src/homeward/falcon';
import {PursuitCar} from '../src/homeward/rival';
import {trafficLights} from '../src/homeward/traffic-lights';
import {reflectionLayer} from '../src/homeward/shower';

describe('Homeward lighthouse',()=>{
 it('follows the rotating beam in azimuth and elevation, without autonomous flicker',()=>{
  const t=2.4,axis=beamDirection(t,new Vector3());
  expect(axis.length()).toBeCloseTo(1);
  expect(axis.y).toBeLessThan(0);
  expect(beamGlare(axis.dot(beamDirection(t,new Vector3())))).toBeCloseTo(1);
  expect(beamGlare(axis.dot(beamDirection(t+Math.PI/.74,new Vector3())))).toBe(0);
  const aperture=Math.atan2(beamRadius,beamLength);
  const below=axis.clone().applyAxisAngle(new Vector3().crossVectors(axis,new Vector3(0,-1,0)).normalize(),aperture*1.01);
  expect(beamGlare(axis.dot(below))).toBe(0);
  expect(beamGlare(Math.cos(aperture*.5))).toBeGreaterThan(0);
  expect(beamGlare(Math.cos(aperture*.5))).toBeLessThan(1);
 });
});

describe('Homeward phone running lights',()=>{
 it('separates risk, running lights and genuine braking, and restores the original GT',()=>{
  const car=falcon(),eye=new Vector3(0,3,50),d=newDrive(),r=new PursuitCar(0,30,0,'silver');
  car.finish(r.paint);d.m.speed=96;
  const material=(name:string)=>(car.root.getObjectByName(name) as Mesh).material as MeshStandardMaterial;
  const body=material('Body'),carbon=material('Carbon'),original=body.emissive.clone();
  const options={paint:true,risk:false,camera:true};
  const {update,lamps}=trafficSight([],car.root,options);
  update(d,r,.1,eye);
  expect(lamps.count).toBe(2);
  const day=body.emissive.r;
  expect(day).toBeGreaterThan(original.r);
  options.risk=true;update(d,r,.1,eye);
  expect(body.emissive.r).toBeGreaterThan(day);
  expect(carbon.emissive.r).toBeGreaterThan(0);
  expect(lamps.geometry.getAttribute('lamp').getZ(0)).toBe(0);
  options.risk=false;update(d,r,.1,eye,true);
  expect(lamps.geometry.getAttribute('lamp').getZ(0)).toBeGreaterThan(0);
  options.paint=false;update(d,r,.1,eye);
  expect(lamps.count).toBe(0);
  expect(body.emissive.equals(original)).toBe(true);
  expect(carbon.emissive.getHex()).toBe(0);
 });
 it('keeps paired lights at body height, changes end with the view and retains occlusion',()=>{
  const lights=trafficLights(5),vehicle=new Group();
  for(const kind of ['gt','car','pickup','van','bus']){
   for(const distance of [12,105,-50]){
    lights.begin();
    lights.add(kind,vehicle,new Vector3(0,2,distance));lights.finish();
    const {mesh}=lights;
    expect(mesh.count).toBe(2);
    const centres=[0,1].map(i=>{
     const matrix=new Matrix4();mesh.getMatrixAt(i,matrix);
     expect(Math.sign(mesh.geometry.getAttribute('lamp').getX(i))).toBe(Math.sign(distance));
     const p=new Vector3().setFromMatrixPosition(matrix);
     expect(Math.sign(p.z)).toBe(Math.sign(distance));
     expect(p.y).toBeGreaterThan(.3);expect(p.y).toBeLessThan(1.5);
     return p;
    });
    expect(centres[0].x).toBe(-centres[1].x);
    expect(centres[0].y).toBe(centres[1].y);
    expect(mesh.material.depthTest).toBe(true);
    expect(mesh.material.depthWrite).toBe(false);
    expect(mesh.layers.isEnabled(reflectionLayer)).toBe(true);
   }
  }
 });
 it('resets instances, follows the GT fade and only raises the brake colour at the rear',()=>{
  const lights=trafficLights(2),gt=new Group(),eye=new Vector3(0,3,50);
  lights.add('gt',gt,eye,.45,true);
  const state=lights.mesh.geometry.getAttribute('lamp');
  expect(state.getX(0)).toBeCloseTo(.45);
  expect(state.getZ(0)).toBeGreaterThan(0);
  lights.begin();lights.add('gt',gt,eye,1,false);
  expect(state.getZ(0)).toBe(0);
  lights.begin();gt.rotation.y=Math.PI;
  lights.add('gt',gt,eye,1,true);
  expect(state.getX(0)).toBeLessThan(0);
  expect(state.getZ(0)).toBe(0);
  lights.begin();lights.add('gt',gt,eye,0);
  lights.add('gt',gt,new Vector3(90,1,0));
  lights.add('car',gt,new Vector3(0,1,305));
  lights.add('scooter',gt,eye);gt.visible=false;lights.add('gt',gt,eye);lights.finish();
  expect(lights.mesh.count).toBe(0);
 });
});
