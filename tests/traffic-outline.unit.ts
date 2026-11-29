import {expect,it} from 'vitest';
import * as THREE from 'three';
import {Traffic,trafficRecipe,TRAFFIC_LIMIT} from '../src/traffic';
import {roadHidesVehicle,trafficOutlineGeometry,trafficOutlineRadius,trafficOutlineStrength,TRAFFIC_OUTLINE,TRAFFIC_OUTLINE_COLOR,TRAFFIC_CREST_RISK_COLOR} from '../src/traffic-outline';

const eye=new THREE.Vector3(0,3.6,-8),aim=new THREE.Vector3(0,1.5,220);
const road=(height:(d:number)=>number,x=0)=>(d:number)=>({position:new THREE.Vector3(x,height(d),d),right:new THREE.Vector3(1,0,0)});
it('traffic outline geometry stays a bounded hull for every vehicle type',()=>{
 for(let type=0;type<4;type++){
  const geometry=trafficOutlineGeometry(type);
  geometry.computeBoundingBox();
  expect(geometry.getAttribute('position').count).toBeGreaterThan(0);
  expect(geometry.boundingBox!.max.y).toBeGreaterThan(1.5);
  expect(geometry.boundingBox!.min.y).toBeGreaterThanOrEqual(.19);
  geometry.dispose();
 }
});
it('outline rim grows with viewing distance without an unbounded world-space halo',()=>{
 expect(trafficOutlineRadius(150,47,412)).toBeGreaterThan(trafficOutlineRadius(30,47,412));
 expect(trafficOutlineRadius(1000,47,412)).toBe(TRAFFIC_OUTLINE.maximumMeters);
 expect(trafficOutlineRadius(1,47,412)).toBe(TRAFFIC_OUTLINE.minimumMeters);
});
it('keeps the thin rim proportional and bounded on mobile',()=>{
 expect(TRAFFIC_OUTLINE.pixels).toBe(1.0);
 expect(TRAFFIC_OUTLINE.maximumMeters).toBe(.52);
 const expected=2*Math.tan(47*Math.PI/360)*200/412*TRAFFIC_OUTLINE.pixels;
 expect(trafficOutlineRadius(200,47,412)).toBeCloseTo(expected);
 expect(trafficOutlineRadius(600,47,412)).toBe(.52);
});
it('red risk rims are wider than ordinary chartreuse without changing green thickness',()=>{
 const distant=trafficOutlineRadius(190,47,412);
 expect(TRAFFIC_OUTLINE.pixels).toBe(1);
 expect(TRAFFIC_OUTLINE.crestRimScale).toBeGreaterThan(1);
 expect(distant*TRAFFIC_OUTLINE.crestRimScale).toBeGreaterThan(distant*1.5);
});
it('distant outline rim fades to zero before the car becomes a near obstacle',()=>{
 expect(trafficOutlineStrength(-10)).toBe(0);
 expect(trafficOutlineStrength(TRAFFIC_OUTLINE.nearCutoffMeters)).toBe(0);
 expect(trafficOutlineStrength((TRAFFIC_OUTLINE.nearCutoffMeters+TRAFFIC_OUTLINE.fullStrengthMeters)/2)).toBeCloseTo(.5);
 expect(trafficOutlineStrength(TRAFFIC_OUTLINE.fullStrengthMeters)).toBe(1);
 expect(trafficOutlineStrength(1000)).toBe(1);
});
it('crest hints cover only 20–220m of road-hidden traffic, not distant vehicles',()=>{
 const half=()=>7;
 const hill=(d:number)=>8*Math.exp(-(((d-35)/12)**2));
 const target=(d:number)=>new THREE.Vector3(0,1.5,d);
 expect(TRAFFIC_OUTLINE.crestFar).toBe(220);
 expect(TRAFFIC_OUTLINE.crestRimScale).toBe(1.65);
 expect(TRAFFIC_OUTLINE.nearCutoffMeters).toBe(90); // visible rim still disappears at 90m
 expect(roadHidesVehicle(road(()=>0),half,0,140,eye,target(140))).toBe(false);
 for(const distance of [70,90,91,130,149,150,180,200,219,220]){
  expect(roadHidesVehicle(road(hill),half,0,distance,eye,target(distance))).toBe(true);
 }
 expect(roadHidesVehicle(road(hill,55),half,0,130,eye,target(130))).toBe(false);
 for(const distance of [19,221,300]){
  expect(roadHidesVehicle(road(hill),half,0,distance,eye,target(distance))).toBe(false);
 }
});
it('red crest hazard triggers when the roof is visible but the lower car is still hidden',()=>{
 const hill=(d:number)=>2.5*Math.exp(-(((d-75)/15)**2));
 const sample=road(hill),low=new THREE.Vector3(0,.45,130),roof=new THREE.Vector3(0,2.65,130);
 expect(TRAFFIC_OUTLINE.crestStep).toBe(12);
 expect(roadHidesVehicle(sample,()=>7,0,130,eye,roof)).toBe(false);
 expect(roadHidesVehicle(sample,()=>7,0,130,eye,low)).toBe(true);
 const scene=new THREE.Scene(),recipe=trafficRecipe(1,69000)[0],player=recipe.distance-130;
 const hillCenter=player+75;
 const track=(d:number)=>({...road(q=>2.5*Math.exp(-(((q-hillCenter)/15)**2)))(d),
  tangent:new THREE.Vector3(0,0,1),roadHeading:0,curvature:0});
 const traffic=new Traffic(scene,track as any,()=>7,69000,1);
 const camera=new THREE.PerspectiveCamera(47,915/412,1,1400);
 camera.position.set(0,3.6,player-8);
 traffic.update(0,player,0,0,camera,412);
 const state=traffic.inspect();
 expect(state.crestHints).toBeGreaterThan(0);
 expect(state.crestRimInstances.reduce((n,count)=>n+count,0)).toBe(state.crestHints);
 const visibleRed=scene.getObjectByName('vehicle-crest-rim-car') as THREE.InstancedMesh;
 expect((visibleRed.material as THREE.MeshBasicMaterial).color.getHexString()).toBe(TRAFFIC_CREST_RISK_COLOR.slice(1));
 expect((scene.getObjectByName('vehicle-crest-hint-0') as THREE.LineSegments).visible).toBe(true);
 expect((scene.getObjectByName('vehicle-crest-hint-0') as THREE.LineSegments).material).toBeDefined();
 traffic.reset();
 expect(traffic.inspect().crestRimInstances.every(count=>count===0)).toBe(true);
 traffic.dispose();
});

it('can keep distant civilian bodies natural without disabling the traffic simulation',()=>{
 const scene=new THREE.Scene(),flat=(d:number)=>({...road(()=>0)(d),tangent:new THREE.Vector3(0,0,1),roadHeading:0,curvature:0});
 const traffic=new Traffic(scene,flat as any,()=>7,69000,1,undefined,[],undefined,true,false,false,0,undefined,false);
 const camera=new THREE.PerspectiveCamera(47,915/412,.1,1400);camera.position.set(0,3.6,492);
 traffic.update(0,500,0,0,camera,412);
 const state=traffic.inspect();
 expect(state.actors.some(a=>a.visible&&trafficOutlineStrength(a.distance-500)>0)).toBe(true);
 expect(state.outlineInstances.every(count=>count===0)).toBe(true);
 traffic.dispose();
});

it('traffic reuses four outline instances and resets all optional crest hints',()=>{
 const scene=new THREE.Scene(),flat=(d:number)=>({...road(()=>0)(d),tangent:new THREE.Vector3(0,0,1),roadHeading:0,curvature:0}),traffic=new Traffic(scene,flat as any,()=>7,69000,1);
 const camera=new THREE.PerspectiveCamera(47,915/412,.1,1400);camera.position.set(0,3.6,492);
 traffic.update(0,500,0,0,camera,412);
 const outlines=scene.children.filter(o=>o.name.startsWith('vehicle-outline-')) as THREE.InstancedMesh[];
 expect(outlines).toHaveLength(4);
 expect((outlines[0].material as THREE.MeshBasicMaterial).color.getHexString()).toBe('d7ff00');
 expect(outlines.reduce((sum,m)=>sum+m.count,0)).toBeGreaterThan(0);
 const initial=traffic.inspect();
 expect(outlines.reduce((sum,m)=>sum+m.count,0)).toBe(
  initial.actors.filter(a=>a.visible&&trafficOutlineStrength(a.distance-500)>0).length
 );
 // Near traffic keeps its unmodified model, while farther cars remain highlighted.
 camera.position.set(0,3.6,742);traffic.update(.1,750,0,0,camera,412);
 const approaching=traffic.inspect();
 expect(approaching.actors.some(a=>a.visible&&a.distance-750<=TRAFFIC_OUTLINE.nearCutoffMeters)).toBe(true);
 expect(approaching.outlineInstances.reduce((sum,n)=>sum+n,0)).toBe(
  approaching.actors.filter(a=>a.visible&&trafficOutlineStrength(a.distance-750)>0).length
 );
 expect(scene.children.filter(o=>o.name.startsWith('vehicle-crest-hint')&&o.visible)).toHaveLength(0);
 traffic.reset();expect(outlines.every(m=>m.count===0)).toBe(true);
 traffic.dispose();expect(outlines.every(m=>m.parent===null)).toBe(true);
});

it('crest hint pool stays silent beyond 220m then reveals a hidden car at 190m',()=>{
 const scene=new THREE.Scene(),first=trafficRecipe(1,69000)[0];
 const humpAt=first.distance-35;
 const sample=(d:number)=>({...road(q=>9*Math.exp(-(((q-humpAt)/14)**2)))(d),tangent:new THREE.Vector3(0,0,1),roadHeading:0,curvature:0});
 const traffic=new Traffic(scene,sample as any,()=>7,69000,1),camera=new THREE.PerspectiveCamera(47,915/412,.1,1400);
 const farPlayer=first.distance-245;
 camera.position.set(0,3.6,farPlayer-8);traffic.update(0,farPlayer,0,0,camera,412);
 expect(traffic.inspect().crestHints).toBe(0);
 const nearPlayer=first.distance+first.speed*.2-190;
 camera.position.set(0,3.6,nearPlayer-8);traffic.update(.2,nearPlayer,0,0,camera,412);
 expect(traffic.inspect().crestHints).toBeGreaterThan(0);
 const active=scene.children.filter(o=>o.name.startsWith('vehicle-crest-hint')&&o.visible) as THREE.LineSegments[];
 expect(active).toHaveLength(traffic.inspect().crestHints);
 expect((active[0].material as THREE.LineBasicMaterial).depthFunc).toBe(THREE.GreaterDepth);
 traffic.reset();expect(active.every(l=>!l.visible)).toBe(true);
 traffic.dispose();
});
it('near-outline cutoff never interrupts the driving loop or hill warning checks',()=>{
 const scene=new THREE.Scene(),sample=(d:number)=>({
  ...road(q=>9*Math.exp(-(((q-570)/25)**2)))(d),
  tangent:new THREE.Vector3(0,0,1),roadHeading:0,curvature:0,
 });
 const traffic=new Traffic(scene,sample as any,()=>7,69000,1);
 const camera=new THREE.PerspectiveCamera(47,915/412,.1,1400);
 const first=trafficRecipe(1,69000)[0].distance;
 let sawFar=false,sawNear=false;
 // The first traffic group passes through the visible-outline range and the 220m crest window.
 for(let frame=0;frame<240;frame++){
  const time=frame/20,player=first-270+time*60;
  camera.position.set(0,3.6,player-8);
  expect(()=>traffic.update(time,player,0,60,camera,412)).not.toThrow();
  const report=traffic.inspect(),car=report.actors.find(a=>a.id===0);
  expect(report.actors.length).toBeLessThanOrEqual(TRAFFIC_LIMIT);
  expect(report.crestHints).toBeLessThanOrEqual(
   report.actors.filter(a=>a.visible&&a.distance-player>TRAFFIC_OUTLINE.crestNear&&a.distance-player<=TRAFFIC_OUTLINE.crestFar).length
  );
  // A car with a red crest warning does not also occupy the green pool.
  const green=report.outlineInstances.reduce((sum,n)=>sum+n,0);
  const red=report.crestRimInstances.reduce((sum,n)=>sum+n,0);
  const candidates=report.actors.filter(a=>a.visible&&trafficOutlineStrength(a.distance-player)>0).length;
  expect(green+red).toBeGreaterThanOrEqual(candidates);
  expect(green+red).toBeLessThanOrEqual(report.actors.filter(a=>a.visible).length);
  expect(red).toBe(report.crestHints);
  if(car?.visible){
   if(car.distance-player>=TRAFFIC_OUTLINE.fullStrengthMeters)sawFar=true;
   if(car.distance-player<=TRAFFIC_OUTLINE.nearCutoffMeters)sawNear=true;
  }
 }
 expect(sawFar).toBe(true);
 expect(sawNear).toBe(true);
 traffic.dispose();
});

it('uses permanent chartreuse silhouette and leaves the separate crest material unchanged',()=>{
 const scene=new THREE.Scene();
 const sample=(d:number)=>({...road(()=>0)(d),tangent:new THREE.Vector3(0,0,1),roadHeading:0,curvature:0});
 const traffic=new Traffic(scene,sample as any,()=>7,69000,1);
 const outline=scene.getObjectByName('vehicle-outline-car') as THREE.InstancedMesh;
 const crest=scene.getObjectByName('vehicle-crest-hint-0') as THREE.LineSegments;
 const material=outline.material as THREE.MeshBasicMaterial;
 const crestColor=(crest.material as THREE.LineBasicMaterial).color.getHexString();
 expect(TRAFFIC_OUTLINE_COLOR).toBe('#d7ff00');
 expect(material.color.getHexString()).toBe('d7ff00');
 expect(traffic.inspect().outlineColor).toBe('#d7ff00');
 traffic.reset();
 expect(material.color.getHexString()).toBe('d7ff00');
 expect((crest.material as THREE.LineBasicMaterial).color.getHexString()).toBe(crestColor);
 traffic.dispose();
});
