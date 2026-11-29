import * as T from 'three';
import {expect,it} from 'vitest';
import {addCityAmbientPedestrians,cityAmbientPedestrians,CITY_AMBIENT_PEDESTRIAN_LIMIT} from '../src/city/ambient-pedestrians.mjs';
import {openMouth,roadsideEdge} from '../src/city/junctions.mjs';

it('populates both sidewalks outside junction mouths, bridge, and finish',()=>{
 const people=cityAmbientPedestrians();
 expect(people).toEqual(cityAmbientPedestrians());
 expect(people.length).toBeGreaterThan(100);
 for(const side of [-1,1])expect(people.filter(p=>p.side===side).length).toBeGreaterThan(40);
 for(const p of people){
  expect(p.across).toBeGreaterThan(.8);
  expect(p.across).toBeLessThan(3.1);
  expect(p.at<4150||p.at>5740).toBe(true);
  expect(p.at).toBeLessThan(7000);
  expect(openMouth(p.at,p.side)).toBe(false);
 }
});

it('moves walkers on the sidewalk with two bounded draw batches and hides distant people',()=>{
 const scene=new T.Scene();
 const update=addCityAmbientPedestrians({scene,physicalPos:(d:number,x:number,y:number)=>[x,y,d],grade:()=>0,pose:()=>[0,0,0]});
 expect(scene.children).toHaveLength(2);
 const still=scene.children[0] as T.InstancedMesh,walkers=scene.children[1] as T.InstancedMesh;
 const a=new T.Matrix4(),b=new T.Matrix4();
 update(310,0);
 expect(still.count+walkers.count).toBeGreaterThan(4);
 expect(still.count+walkers.count).toBeLessThanOrEqual(CITY_AMBIENT_PEDESTRIAN_LIMIT);
 walkers.getMatrixAt(0,a);
 update(310,3);
 walkers.getMatrixAt(0,b);
 expect(b.elements[14]).not.toBeCloseTo(a.elements[14]);
 expect(b.elements[13]).toBeGreaterThanOrEqual(.2399);
 expect(Math.abs(b.elements[12])-roadsideEdge(b.elements[14],Math.sign(b.elements[12]))).toBeGreaterThan(.9);
 update(4800,3);
 expect(still.count+walkers.count).toBe(0);
});
