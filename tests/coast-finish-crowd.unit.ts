import * as THREE from 'three';
import {expect,it} from 'vitest';
import {coastCrowdSlots} from '../src/coast-finish-crowd';
import {coastBeachHeight} from '../src/scenery-cross-section';
import {COAST_DRAIN_X} from '../src/coast-roadside-layout';

const finish=10150,half=()=>8.75;
const sample=(d:number)=>({position:new THREE.Vector3(0,3,d),right:new THREE.Vector3(1,.01,0),tangent:new THREE.Vector3(0,0,1)});
it('places the inland cheering figures on the far bank, not in the concrete drain',()=>{
 const slots=coastCrowdSlots(finish,sample,half);
 expect(slots).toHaveLength(47);
 for(const slot of slots){
  expect(slot.side>0?slot.x:Math.abs(slot.x)).toBeGreaterThan(slot.side>0?COAST_DRAIN_X.rightLip+1:half()+2);
  expect(slot.p.y).toBeCloseTo(coastBeachHeight(slot.x,3,.01,slot.distance)+.035,8);
 }
});
