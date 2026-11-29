import * as T from 'three';
import {expect,it} from 'vitest';
import {COAST_FARM_BASIN_SPANS,COAST_FARM_PUDDLES,COAST_PAVEMENT_RAIN,CoastFarmSuspension,coastPuddleAt,farmBasinHeight,farmPuddleLevel,readFarmPuddles} from '../src/coast-farm-puddles';
import {CoastFarmSpray,sweptPuddle} from '../src/coast-farm-spray';
import {coastVehicleRide} from '../src/coast-surface-profile';
import {decodeFarmProbe,farmProbeBoxDirection,farmProbeZones} from '../src/coast-farm-probes';
import {CoastGravelStones} from '../src/coast-gravel-stones';
import {COAST_FARM_MIRRORS} from '../src/coast-farm-puddles';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {COAST_SUN} from '../src/coast-sun-direction';
import {configureKentingCoast} from '../src/beach-macro';
import {arcadeChase} from '../src/arcade/chase-rig';
import {coastPoleLinks} from '../src/coast-roadside-layout';
import {coastWirePoint,coastWireSpanRenderable} from '../src/coast-roadside-geometry';
import {createArrival,stepArrival} from '../src/arcade/arrival';
import {prepareRoadChunk} from '../src/road-chunk';

it('leaves separate mirror pools across eleven differently spaced farm road segments',()=>{
 const pools=COAST_FARM_PUDDLES;
 expect(pools).toHaveLength(13);
 expect(new Set(pools.map(p=>p[2])).size).toBeGreaterThan(8);
 expect(COAST_FARM_MIRRORS).toEqual(COAST_FARM_PUDDLES);
 for(const [d,x,r,w,k] of COAST_FARM_PUDDLES){
  expect(farmProbeZones.filter(z=>z.puddles.includes(d))).toHaveLength(1);
  expect(2*r).toBeGreaterThan(14);
  expect(2*r).toBeLessThan(31);
  expect(2*w).toBeGreaterThan(2.2);
  for(let u=-.78;u<=.78;u+=.065)
   expect(coastPuddleAt(d+u*r,x+u*r*k)).toBeGreaterThan(.9);
  expect(coastPuddleAt(d,x+w*.65)).toBeGreaterThan(.8);
  for(const u of [-.86,.86]){
   const at=d+u*r,axis=x+u*r*k;
   expect(coastPuddleAt(at,axis+w*.54)).toBe(0);
   expect(coastPuddleAt(at,axis-w*.54)).toBe(0);
  }
  expect(coastPuddleAt(d,x+w*1.35)).toBe(0);
 }
 for(const [d,x,r] of COAST_FARM_PUDDLES.filter(p=>[9261,9308,9662].includes(p[0]))){
  const bypass=x<0?2.2:-2.2;
  for(let a=d-r;a<d+r;a++)for(const side of [-1,1])expect(coastPuddleAt(a,bypass+side*.83)).toBe(0);
 }
});
it('tessellates the paired ruts once, with a dry divider and a wet wheel on a centered line',()=>{
 const pair=COAST_FARM_PUDDLES.filter(p=>[9772,9779].includes(p[0])), [left,right]=pair;
 expect(COAST_FARM_BASIN_SPANS).toHaveLength(11);
 expect(COAST_FARM_BASIN_SPANS.find(s=>s.rows.includes(left))?.rows).toEqual(pair);
 expect(right[0]-left[0]).toBeGreaterThan(4);
 expect(left[2]-right[2]).toBeGreaterThan(3);
 for(let at=9772;at<=9782;at+=.5)expect(coastPuddleAt(at,-.40)).toBe(0);
 expect(coastPuddleAt(right[0],.83)).toBeGreaterThan(.35);
 expect(coastPuddleAt(left[0],left[1])).toBe(1);
 expect(()=>readFarmPuddles({schemaVersion:1,coordinateSpace:'absolute-road-meters',puddles:[[9772,-2,12,1.8,0],[9779,-1,8,1.7,0]]})).toThrow('Overlapping farm puddles');
});

it('frames an actual overhead utility span from the normal chase line on the field side',()=>{
 for(const row of COAST_FARM_PUDDLES.filter(p=>p[0]===9308)){
 const [d]=row,{track}=coastWorkerRoad(),sample=track.sample;
 const chase=arcadeChase(24,0,0,0),base=sample(d),level=farmPuddleLevel(row,sample);
 const along=base.tangent.clone().setY(0).normalize(),right=base.right.clone().setY(0).normalize();
 const wires=coastPoleLinks(d-25,d+180).filter(link=>coastWireSpanRenderable(sample,link.from,link.to));
 let visible=0;
 for(const gap of [8,10,12,15,18,20,23,26,29]){
  const eye=sample(d-gap-chase.behind).position.clone().add(new T.Vector3(0,chase.eyeHeight,0));
  let points=0;
  for(const link of wires)for(let s=link.start;s<link.end;s+=1){
   const p=new T.Vector3(...coastWirePoint(sample,link.from,link.to,0,s));
   const f=(eye.y-level)/(eye.y+p.y-2*level);
   const hit=eye.clone().lerp(p,f).sub(base.position);
   if(f>0&&f<1&&coastPuddleAt(d+hit.dot(along),hit.dot(right))>.8)points++;
  }
  visible=Math.max(visible,points);
 }
 expect(visible, "utility span at "+d).toBeGreaterThanOrEqual(6);
 }
});

it('frames the actual sunset in the established two seaward puddles from the normal chase line',()=>{
 configureKentingCoast();
 const sample=coastWorkerRoad().track.sample;
 for(const row of COAST_FARM_PUDDLES.filter(p=>[9261,9308].includes(p[0]))){
 const [d]=row,base=sample(d),level=farmPuddleLevel(row,sample);
 for(const speed of [27,55]){
  const chase=arcadeChase(speed,0,0,0);
  const along=base.tangent.clone().setY(0).normalize(),right=base.right.clone().setY(0).normalize();
  let seen=0;
  for(let gap=14;gap<=31;gap++){
   const frame=sample(d-gap-chase.behind);
   const eye=frame.position.clone().add(new T.Vector3(0,chase.eyeHeight,0));
   const hit=eye.clone().addScaledVector(COAST_SUN,(eye.y-level)/COAST_SUN.y).sub(base.position);
   if(coastPuddleAt(d+hit.dot(along),hit.dot(right),[row])>.86)seen++;
  }
  expect(seen, "sunset at "+d+", speed "+speed).toBeGreaterThan(6);
 }
 }
});

it('uses the sunset bend for two left ruts visible before turn-in and reachable on ordinary lines',()=>{
 configureKentingCoast();
 const rows=COAST_FARM_BASIN_SPANS.find(s=>s.rows[0][0]===9390)!.rows;
 const sample=coastWorkerRoad().track.sample;
 expect(rows).toHaveLength(2);
 for(const [i,row] of rows.entries()){
  const [d,x]=row,base=sample(d),level=farmPuddleLevel(row,sample);
  const along=base.tangent.clone().setY(0).normalize(),right=base.right.clone().setY(0).normalize();
  const lat=i===0?0:-2.8,chase=arcadeChase(49,lat,0,0);
  let reflected=0;
  for(let p=d-39;p<=d-12;p++){
   const frame=sample(p-chase.behind),eye=frame.position.clone().addScaledVector(frame.right,lat).add(new T.Vector3(0,chase.eyeHeight,0));
   const hit=eye.clone().addScaledVector(COAST_SUN,(eye.y-level)/COAST_SUN.y).sub(base.position);
   if(coastPuddleAt(d+hit.dot(along),hit.dot(right),[row])>.74)reflected++;
  }
  expect(reflected, 'sun at '+d).toBeGreaterThan(3);
  expect(Math.max(coastPuddleAt(d,lat+.83,[row]),coastPuddleAt(d,lat-.83,[row]))).toBeGreaterThan(.7);
  expect(coastPuddleAt(d,3.35)).toBe(0);
  expect(sample(d).curvature).toBeGreaterThan(.004);
  expect(x).toBeLessThan(0);
 }
});

it('cuts level pockets below the cross-slope and both ends on the real farm road',()=>{
 const {track,halfAt,weightsAt,stage}=coastWorkerRoad();
 const sample=track.sample, h=(d:number,x:number)=>sample(d).position.y+sample(d).right.y*x;
 const surfaces=prepareRoadChunk(sample,halfAt,weightsAt,9195,10210,10400,
  false,true,[],()=>({left:4,right:4}),undefined,true,undefined,stage.scenerySections);
 for(const row of COAST_FARM_PUDDLES){
  const [d,x,r,w,k]=row,level=farmPuddleLevel(row,sample),base=h(d,x);
  expect(base-level).toBeGreaterThan(.04);
  expect(base-level).toBeLessThan(.32);
  for(const sign of [-1,1]){
   expect(h(d,x+sign*w*1.65)).toBeGreaterThan(level+.01);
   expect(h(d+sign*r*1.2,x+sign*r*1.2*k)).toBeGreaterThan(level+.01);
   expect(farmBasinHeight(d,x+sign*w*2.6,row,h(d,x+sign*w*1.85),level)).toBe(h(d,x+sign*w*1.85));
  }
  let levelVertices=0;
  for(const m of surfaces.filter(m=>m.kind==='asphalt')){
   for(let i=0;i<m.uvs.length/2;i++)if(Math.abs(m.uvs[2*i+1]*4-d)<r&&Math.abs(m.uvs[2*i]*4-x)<w*.6&&
    Math.abs(m.positions[3*i+1]-level)<.0001)levelVertices++;
  }
  expect(levelVertices).toBeGreaterThan(3);
 }
});

it('blends the cut over a broad side apron and closes at the pavement seam',()=>{
 const row=COAST_FARM_PUDDLES.find(p=>p[0]===9308)!, [d,x,,w]=row;
 const y=(lateral:number)=>farmBasinHeight(d,lateral,row,.20,0,8.75);
 expect(y(x+w*.9)).toBeCloseTo(0,3);
 expect(y(x+w*1.5)).toBeLessThan(.15);
 expect(y(8.75)).toBe(.20);
 let steepest=0;
 for(let a=x+w*.9;a<=8.70;a+=.05)steepest=Math.max(steepest,(y(a+.05)-y(a))/.05);
 expect(steepest).toBeLessThan(.19);
});

it('box projection preserves the capture origin and shifts a nearby reflection as the sample moves',()=>{
 const center=new T.Vector3(),half=new T.Vector3(10,12,25);
 const ray=new T.Vector3(1,.15,.9).normalize();
 expect(farmProbeBoxDirection(center,ray,center,half).distanceTo(ray)).toBeLessThan(1e-6);
 const a=farmProbeBoxDirection(new T.Vector3(-4,0,-2),ray,center,half);
 const b=farmProbeBoxDirection(new T.Vector3(4,0,2),ray,center,half);
 expect(a.distanceTo(b)).toBeGreaterThan(.1);
 expect(farmProbeBoxDirection(new T.Vector3(12,0,0),ray,center,half)).toEqual(ray);
 expect(farmProbeZones[0].puddles).toHaveLength(3);
 expect(farmProbeZones.filter(z=>z.size===192)).toHaveLength(3);
 const cube=decodeFarmProbe(new Uint8Array(96),2);
 expect(cube.isCubeTexture).toBe(true);
 expect(cube.images).toHaveLength(6);
 expect(()=>decodeFarmProbe(new Uint8Array(95),2)).toThrow();
 cube.dispose();
});

it('places projected dry gravel and exposed wet stones on the dense puddle road',()=>{
 const {track,halfAt,weightsAt,stage}=coastWorkerRoad();
 const art=new CoastGravelStones();
 for(const [d,,r] of COAST_FARM_PUDDLES){
  const surfaces=prepareRoadChunk(track.sample,halfAt,weightsAt,d-r-10,d+r+10,10400,
   false,true,[],()=>({left:4,right:4}),undefined,true,undefined,stage.scenerySections);
  const batches=surfaces.filter(m=>m.kind==='asphalt').flatMap(m=>art.buildRoad(m));
  const pocket=batches.filter(m=>m.userData.gravelBand.from<d+r&&m.userData.gravelBand.to>d-r);
  expect(pocket.reduce((n,m)=>n+m.userData.exposedWet,0)).toBeGreaterThan(0);
  expect(pocket.reduce((n,m)=>n+m.count,0)).toBeGreaterThan(25);
 }
 art.dispose();
});

it('keeps the finish stripe dry and lets the centered arrival cross a separate wet rut',()=>{
 const line=10150;
 for(let d=line-3;d<=line+3;d++)for(let x=-8;x<=8;x+=.25)expect(coastPuddleAt(d,x)).toBe(0);
 expect(coastPuddleAt(10131,.83)).toBeGreaterThan(.9);
 const arrival=createArrival(45,600);
 let contact=false;
 while(arrival.age<arrival.duration){
  const s=stepArrival(arrival,1/120);
  if(s.speed>5&&coastPuddleAt(line+s.offset,-.83)>.7)contact=true;
 }
 expect(contact).toBe(true);
 expect(stepArrival(arrival,0)).toEqual({offset:50,speed:0,stopped:true});
 expect(coastPuddleAt(10200,0)).toBe(0);
});

it('leaves the three shallow asphalt mirrors outside suspension, spray contact and mesh cuts',()=>{
 expect(COAST_PAVEMENT_RAIN.puddles).toHaveLength(3);
 const sus=new CoastFarmSuspension();
 for(const [d,x,r] of COAST_PAVEMENT_RAIN.puddles){
  expect(COAST_FARM_BASIN_SPANS.some(s=>s.from<d+r&&s.to>d-r)).toBe(false);
  expect(sweptPuddle({distance:d-r,x},{distance:d+r,x}).water).toBe(0);
  sus.update(d,x,50,1/60);expect(sus.heave).toBe(0);
 }
});

it('shares authored puddle extents between reflection and tyre contact',()=>{
 for(const [d,x,r,w] of COAST_FARM_PUDDLES){
  expect(coastPuddleAt(d,x)).toBe(1);
  expect(coastPuddleAt(d-r*1.4,x)).toBe(0);
  expect(coastPuddleAt(d,x+w*1.4)).toBe(0);
  const catchup=sweptPuddle({distance:d-r*1.2,x},{distance:d+r*1.2,x});
  expect(catchup.water).toBe(1);
 }
 expect(coastPuddleAt(9050,0)).toBe(0);
 expect(()=>readFarmPuddles({schemaVersion:1,coordinateSpace:'absolute-road-meters',puddles:[[6400,0,4,1,0]]})).toThrow();
});
it('sprays from the wet tyre only, expires, and clears on replay',()=>{
 const scene=new T.Scene(),spray=new CoastFarmSpray(scene,()=>({right:new T.Vector3(1,0,0),tangent:new T.Vector3(0,0,1)}));
 const [distance,x]=COAST_FARM_PUDDLES[0];
 const hit={distance,x,surface:[1,0,1],side:1,speed:56};
 spray.wheel('player-right',0,{...hit,x:x+6});
 spray.update(0,720);expect(spray.inspect().particles).toBe(0);
 spray.wheel('player-left',.1,{...hit,speed:1});expect(spray.inspect().bursts).toBe(0);
 spray.wheel('player-right',.2,hit);
 spray.update(.27,720);
 expect(spray.inspect().particles).toBeGreaterThanOrEqual(20);
 const mesh=scene.getObjectByName("coast-farm-wheel-spray") as T.Points;
 const positions=mesh.geometry.getAttribute("position");
 spray.update(.34,720);
 const scatter=Array.from({length:spray.inspect().particles},(_,i)=>positions.getX(i));
 expect(Math.max(...scatter)).toBeGreaterThan(hit.surface[0]+1.5);
 expect(Math.min(...scatter)).toBeLessThan(hit.surface[0]-.6);
 expect(spray.inspect().bursts).toBe(1);

 spray.update(.43,720);expect(spray.inspect().particles).toBeGreaterThan(0);
 spray.update(1.2,720);expect(spray.inspect().particles).toBe(0);
 spray.clear();expect(spray.inspect().bursts).toBe(0);
});
it('settles continuously into standing water and recovers on dry gravel',()=>{
 const [at,x]=COAST_FARM_MIRRORS.find(p=>p[0]===9261)!,suspension=new CoastFarmSuspension();
 for(let i=0;i<40;i++)suspension.update(at,x,42,1/60);
 expect(suspension.heave).toBeCloseTo(-.086,2);
 expect(suspension.pitch).toBeCloseTo(0);
 for(let i=0;i<40;i++)suspension.update(at+170,0,42,1/60);
 expect(suspension.heave).toBeCloseTo(0);
 suspension.update(at,x,42,1/60);
 expect(suspension.heave).toBeLessThan(0);
 suspension.reset();expect(suspension.heave).toBe(0);
});
it('gives moving road users visual heave and pitch on gravel without moving stationary cars',()=>{
 expect(coastVehicleRide(8900,0,55)).toEqual({heave:0,pitch:0});
 expect(coastVehicleRide(9241,0,0)).toEqual({heave:0,pitch:0});
 const rides=Array.from({length:20},(_,i)=>coastVehicleRide(9241+i*.7,0,45));
 expect(Math.max(...rides.map(r=>r.heave))).toBeGreaterThan(.014);
 expect(Math.min(...rides.map(r=>r.heave))).toBeLessThan(-.014);
 expect(Math.max(...rides.map(r=>r.pitch))).toBeGreaterThan(.004);
});
