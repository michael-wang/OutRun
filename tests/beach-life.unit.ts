import {it,expect,afterEach} from 'vitest';
import * as THREE from 'three';
import {setBeachMacro,setSunsetRoute,setSunSide,setBeachVista,setBeachFlow,setCoastClose,setBeachPlan,setBeachLife,beachRailHidden} from '../src/beach-macro';
import {coastDriveBounds,coastBeachX} from '../src/coast-layout';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastBarrierShadowAnchors} from '../src/coast-dusk-shadows';
import {addCoastResort} from '../src/coast-resort';
function setup(){setBeachMacro('right');setSunsetRoute(true);setSunSide('left');setBeachVista(true);setBeachFlow(true);setCoastClose(true);setBeachPlan(true);}
afterEach(()=>{setBeachLife(false);setBeachPlan(false);setCoastClose(false);setBeachFlow(false);setBeachVista(false);setSunsetRoute(false);setSunSide(null);setBeachMacro('none');});
it('removes only beach sea-side visual barriers and their shadows, never physical limits or route/shore',()=>{
 setup();const before=coastWorkerRoad().track,stations=[4000,4850,5200,5800,6050,6450,8000],bounds=stations.map(d=>coastDriveBounds(d,8.75)),shore=stations.map(d=>coastBeachX(-26,d));
 const old=new THREE.Scene(),a=addCoastResort(old,before.sample,()=>8.75,5100,5200);setBeachLife(true);const after=coastWorkerRoad().track,newScene=new THREE.Scene(),b=addCoastResort(newScene,after.sample,()=>8.75,5100,5200);
 expect(b.instances).toBeLessThan(a.instances);expect(beachRailHidden(5300,-1)).toBe(true);expect(beachRailHidden(5300,1)).toBe(false);expect(beachRailHidden(6450,-1)).toBe(false);
 stations.forEach((d,i)=>{expect(coastDriveBounds(d,8.75)).toEqual(bounds[i]);expect(coastBeachX(-26,d)).toBe(shore[i]);});
 for(let d=350;d<=14550;d+=25){expect(after.sample(d).position.toArray()).toEqual(before.sample(d).position.toArray());}
 expect(coastBarrierShadowAnchors(6600,()=>8.75).filter(a=>a.x<0&&a.d>4860&&a.d<6040&&['rail','rail-beam','concrete'].includes(a.kind??''))).toHaveLength(0);
});
