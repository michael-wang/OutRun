import * as T from 'three';
import {expect,it} from 'vitest';
import {CITY_PLAZA,CITY_PLAZA_SPECTATORS,cityFinishPlaza} from '../src/city/finish-plaza';
import {createArrival,stepArrival} from '../src/arcade/arrival';
import {edge,length} from '../src/city/route.mjs';
import {layout} from '../src/city/city-data.mjs';

it('keeps the plaza and crowds out of the braking route',()=>{
 const a=createArrival(83.34,220),end=stepArrival(a,10).offset;
 expect(end).toBe(50);
 expect(CITY_PLAZA.pavementAt).toBeGreaterThan(end);
 expect(CITY_PLAZA.roadEnd).toBeGreaterThan(CITY_PLAZA.pavementAt);
 expect(CITY_PLAZA.stopRailAt-end).toBeGreaterThan(20);
 expect(CITY_PLAZA.farWallAt).toBeGreaterThan(CITY_PLAZA.stopRailAt+60);
 for(const {at,x} of CITY_PLAZA_SPECTATORS)expect(at>CITY_PLAZA.stopRailAt+3||Math.abs(x)>edge(length+at,Math.sign(x))+4).toBe(true);
 expect(layout().every(p=>p.at+p.width*.5<=7070)).toBe(true);
});
it('batches the architecture, rim and cabins in three draws; animates only near finish',()=>{
 const scene=new T.Scene(),sample=(d:number)=>({position:new T.Vector3(0,16,d),right:new T.Vector3(1,0,0),tangent:new T.Vector3(0,0,1)});
 const update=cityFinishPlaza(scene,length,sample,edge);
 const plaza=scene.getObjectByName('city-finish-festival-plaza')!;
 const crowd=scene.getObjectByName('finish-supporters')!;
 const rim=plaza.getObjectByName('city-ferris-wheel-rim') as T.Mesh;
 const cabins=plaza.getObjectByName('city-ferris-wheel-cabins') as T.InstancedMesh;
 const draws:T.Object3D[]=[];
 plaza.traverse(node=>{if((node as T.Mesh).isMesh)draws.push(node);});
 expect(draws).toHaveLength(3);
 expect(cabins.count).toBe(12);
 expect(crowd.children).toHaveLength(3);
 expect(crowd.userData.people).toBe(93);
 expect((plaza.children[0] as T.Mesh).geometry.index!.count/3).toBeLessThan(25000);
 update(length-700,1);expect(plaza.visible).toBe(false);expect(crowd.visible).toBe(false);
 update(length+45,2);expect(plaza.visible).toBe(true);expect(crowd.visible).toBe(true);
 const before=new T.Matrix4(),after=new T.Matrix4();
 cabins.getMatrixAt(0,before);
 const angle=rim.rotation.z;
 update(length+45,4);
 cabins.getMatrixAt(0,after);
 expect(rim.rotation.z).toBeGreaterThan(angle);
 expect(after.elements.slice(0,12)).toEqual(before.elements.slice(0,12)); // Cabins stay upright.
 expect(after.elements.slice(12,15)).not.toEqual(before.elements.slice(12,15));
 expect(after.elements[12]).toBeCloseTo(12.2*Math.cos(rim.rotation.z));
 expect(after.elements[13]).toBeCloseTo(12.2*Math.sin(rim.rotation.z));
 update(length-700,5);expect(rim.rotation.z).toBeCloseTo(4*.14);
 update(0,0);expect(plaza.visible).toBe(false);expect(crowd.visible).toBe(false);
});
