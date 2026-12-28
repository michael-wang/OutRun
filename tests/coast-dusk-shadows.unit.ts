import {coastBeachX} from '../src/coast-layout';
import {it,expect} from 'vitest';
import * as THREE from 'three';
import {buildCoastGroundShadows} from '../src/coast-dusk-shadows';
import {MobileCarShadow} from '../src/mobile-car-shadow';
import {straightRoad} from './fixtures/straight-road';

const sample=straightRoad(4);

it('keeps the mobile car footprint on banked asphalt, clipped at its edge, and reuses it at rest',()=>{
 const scene=new THREE.Scene(),shadow=new MobileCarShadow(scene);
 const bank=(d:number)=>({position:new THREE.Vector3(0,d*.025,d),
  right:new THREE.Vector3(1,.09,0),tangent:new THREE.Vector3(0,.025,1).normalize()});
 try{
  shadow.update(bank,()=>8,500,150,7.8);
  const pos=shadow.mesh.geometry.attributes.position as THREE.BufferAttribute;
  for(let i=0;i<pos.count;i++){
   expect(Math.abs(pos.getX(i))).toBeLessThanOrEqual(8);
   expect(pos.getY(i)).toBeCloseTo(pos.getZ(i)*.025+pos.getX(i)*.09+.021,4);
  }
  const version=pos.version;
  shadow.update(bank,()=>8,500,150,7.8);expect(pos.version).toBe(version);
  shadow.update(bank,()=>8,500,151,7.8);expect(pos.version).toBeGreaterThan(version);
 }finally{shadow.dispose();}
 expect(scene.children).toHaveLength(0);
});

it('does not draw ghost silhouettes for beach props omitted by scenery height gates',()=>{
 const built=buildCoastGroundShadows(sample,[
  {d:1000,x:coastBeachX(-21,1000),width:4,length:16,kind:'umbrella'},
  {d:1005,x:coastBeachX(-22,1005),width:.8,length:5,kind:'visitor'},
  {d:1010,x:coastBeachX(-22,1010),width:2.8,length:9,kind:'bench'},
 ],10000,()=>8.75);
 try{
  expect(built.accepted).toBe(0);
  expect(built.geometry.getIndex()!.count).toBe(0);
 }finally{built.geometry.dispose();}
});

it('removes early phantom asphalt shadows from every non-barrier decal kind',()=>{
 const built=buildCoastGroundShadows(sample,
  (['home','shop','rock','umbrella','visitor','bench','lamp'] as const)
   .map((kind,i)=>({d:900+i*30,x:21,width:7,length:75,kind})),
  10000,()=>8.75);
 try{
  const pos=built.geometry.getAttribute('position');
  const alpha=built.geometry.getAttribute('shadowAlpha');
  let checked=0;
  for(let i=0;i<pos.count;i++)if(Math.abs(pos.getX(i))<=10.2){
   expect(alpha.getX(i)).toBe(0);
   checked++;
  }
  expect(checked).toBeGreaterThan(0);
 }finally{built.geometry.dispose();}
});
