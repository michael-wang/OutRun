import {afterEach,expect,it} from 'vitest';
import {setBeachMacro,setSunsetRoute,setSunSide,setBeachVista,setBeachFlow,setCoastClose,setBeachPlan,setBeachLife} from '../src/beach-macro';
import {setBeach2,BEACH2,beach2Heading} from '../src/beach2-profile';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastBeachHeight} from '../src/scenery-cross-section';
import {coastBeachX} from '../src/coast-layout';
import {COAST_SUN} from '../src/coast-sun-direction';
import {addBeach2Macro} from '../src/beach2-macro';
import * as THREE from 'three';
function setup(){setBeachMacro('right');setSunsetRoute(true);setSunSide('left');setBeachVista(true);setBeachFlow(true);setCoastClose(true);setBeachPlan(true);setBeachLife(true);}
afterEach(()=>{setBeach2(false);setBeachMacro('none');setSunsetRoute(false);setSunSide(null);setBeachVista(false);setBeachFlow(false);setCoastClose(false);setBeachPlan(false);setBeachLife(false);});
it('preserves the complete outer route, sun, distance contract and five lanes',()=>{
 setup();const old=coastWorkerRoad(),sun=COAST_SUN.toArray();setBeach2(true);const next=coastWorkerRoad();
 expect(next.track.length).toBe(old.track.length);expect(COAST_SUN.toArray()).toEqual(sun);
 for(let d=350;d<=14550;d+=10){const a=old.track.sample(d),b=next.track.sample(d);expect(next.halfAt(d)).toBe(8.75);if(d<=BEACH2.start||d>=BEACH2.end){expect(b.position.toArray()).toEqual(a.position.toArray());expect(b.tangent.toArray()).toEqual(a.tangent.toArray());}}
});
it('joins without position or slope steps and removes the redundant left nose turn',()=>{
 setup();const baseline=coastWorkerRoad().track;setBeach2(true);const t=coastWorkerRoad().track;
 for(const d of [4800,4850,5150,5550,5850,6020,6250,6800]){expect(t.sample(d+.01).position.distanceTo(t.sample(d-.01).position)).toBeLessThan(.035);expect(t.sample(d+.01).tangent.angleTo(t.sample(d-.01).tangent)).toBeLessThan(.003);}
 for(let d=4801;d<6800;d+=2){const a=t.sample(d);expect(a.right.y).toBe(baseline.sample(d).right.y);expect(Math.abs(a.tangent.y)).toBeLessThan(.09);expect(Math.abs(a.curvature)).toBeLessThan(.012);expect(a.position.toArray().every(Number.isFinite)).toBe(true);}
 expect(Math.abs((beach2Heading(300)-beach2Heading(0))*180/Math.PI)).toBeLessThan(4);
});
it('uses the same real waterline for terrain and mask, with immersed swimmers and connected tower',()=>{
 setup();setBeach2(true);const t=coastWorkerRoad().track;
 const y=(d:number,x:number)=>{const p=t.sample(d);return coastBeachHeight(x,p.position.y,p.right.y,d);};
 for(let d=4800;d<=6800;d+=5){const shore=coastBeachX(-26,d);expect(y(d,shore)).toBeCloseTo(-5,6);expect(y(d,shore-5)).toBeLessThan(-5);}
 const root=addBeach2Macro(new THREE.Scene(),t.sample);
 const actors=root.userData.waterActors as {water:number;depth:number;pose:string;bounds:THREE.Box3}[];
 expect(actors).toHaveLength(29);
 for(const actor of actors){
  expect(actor.bounds.min.y).toBeLessThan(actor.water);
  expect(actor.bounds.max.y).toBeGreaterThan(actor.water+.1);
  if(actor.pose==='wade')expect(Math.abs(actor.bounds.min.y-(actor.water-actor.depth))).toBeLessThan(.15);
 }
 expect(root.userData.poses).toMatchObject({lookout:3,'sand-keep':2,build:2,pat:2});
 expect(root.getObjectByName('instanced-beach-activity')?.children.every(c=>c instanceof THREE.InstancedMesh)).toBe(true);
 for(const p of root.userData.swimmers){expect(p.depth).toBeGreaterThan(.7);expect(p.depth).toBeLessThan(2);}
 for(const p of root.userData.shoreActivity.placements)if(!p.water)expect(p.ground).toBeGreaterThan(-4.5);
 // Reclaimed HUD4.80–5.15km must remain low, connected, genuinely dry shore.
 for(let d=5150;d<=5500;d+=5){const shore=coastBeachX(-26,d);expect(-10-shore).toBeGreaterThan(20);for(let x=shore+1;x<=-12;x+=2){expect(y(d,x)).toBeGreaterThan(-5);expect(y(d,x)).toBeLessThan(1);}}
 expect(root.userData.tower.ground).toBeCloseTo(5,4);
 for(const d of [6020,6050,6100])expect(y(d,-35)).toBeGreaterThan(4);
});
