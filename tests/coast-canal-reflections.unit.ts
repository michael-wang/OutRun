import {it,expect} from 'vitest';
import * as THREE from 'three';
import {buildCoastRoadsideWater} from '../src/coast-roadside-geometry';
import {coastWorkerRoad} from '../src/content/coast-worker-road';

it('keeps the rendered water downhill through bank unwind and continuous across a chunk boundary',()=>{
 const {sample}=coastWorkerRoad().track;
 for(const [from,to] of [[670,735],[4800,4840]]){
  const water=buildCoastRoadsideWater(sample,from,to)!;
  try{
   const positions=water.getAttribute('position'),stations=water.getAttribute('uv');
   let checked=0;
   for(let j=2;j<positions.count;j+=2){
    const a=stations.getY(j-2),b=stations.getY(j);
    if(sample(b).position.y-sample(a).position.y>=-.001*(b-a))continue;
    expect(positions.getY(j)).toBeLessThanOrEqual(positions.getY(j-2)+.0001);
    checked++;
   }
   expect(checked).toBeGreaterThan(1);
  }finally{water.dispose();}
 }
 const west=buildCoastRoadsideWater(sample,900,1000)!,east=buildCoastRoadsideWater(sample,1000,1100)!;
 try{
  const a=west.getAttribute('position'),b=east.getAttribute('position');
  for(let side=0;side<2;side++)expect(new THREE.Vector3().fromBufferAttribute(a,a.count-2+side))
   .toEqual(new THREE.Vector3().fromBufferAttribute(b,side));
 }finally{west.dispose();east.dispose();}
});
