import {allowsBeachLeisure} from '../src/coast-folds';
import {coastBeachX} from '../src/coast-layout';
import {it,expect} from 'vitest';
import * as THREE from 'three';
import {CoastDuskShadows,coastShadowOffset,coastShadowLength,coastBeachShadowAnchors,coastBarrierShadowAnchors,buildCoastGroundShadows} from '../src/coast-dusk-shadows';
import {COAST_SUN} from '../src/coast-dusk';
import {MobileCarShadow} from '../src/mobile-car-shadow';
import {COAST_BEACHES,COAST_ROCKS,coastBarrierStyle,coastBarrierStoneAt} from '../src/coast-layout';

const sample=(d:number)=>({
 position:new THREE.Vector3(0,4,d),right:new THREE.Vector3(1,0,0),
 tangent:new THREE.Vector3(0,0,1),
});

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

it('makes one terrain-following beach/road shadow batch plus a dynamic sunset car shadow',()=>{
 const projection=coastShadowOffset(12);
 expect(projection.x*COAST_SUN.x+projection.z*COAST_SUN.z).toBeLessThan(0);
 const scene=new THREE.Scene();
 const shadow=new CoastDuskShadows(scene,sample,10000,()=>8.75,804);
 try{
  expect(shadow.stats).toMatchObject({drawBatches:2,playerShadows:1,shadowMaps:0});
  expect(shadow.anchorCount).toBeGreaterThan(200);
  expect(shadow.stats.barrierCandidates).toBeGreaterThan(300); // fewer silhouettes after removing almost all sea rails
  expect(shadow.beach.geometry.getAttribute('position').count).toBeGreaterThan(shadow.anchorCount*6);
  const player=new THREE.Vector3(0,4,500);
  shadow.update(player,3.8);
  expect(shadow.player.position.y).toBeCloseTo(3.885);
  const offset=shadow.player.position.clone().sub(player);
  expect(offset.x*COAST_SUN.x+offset.z*COAST_SUN.z).toBeLessThan(0);
  expect(scene.children.filter(m=>m.name.includes('shadow'))).toHaveLength(2);
 }finally{shadow.dispose();}
 expect(scene.children).toHaveLength(0);
});

it('grounds visible beach props and lets their shadows follow wet-sand slopes',()=>{
 const built=buildCoastGroundShadows(sample,[
  {d:1000,x:coastBeachX(-17.3,1000),width:4,length:16,kind:'umbrella'},
  {d:1005,x:coastBeachX(-17.75,1005),width:.8,length:5,kind:'visitor'},
 ],10000,()=>8.75);
 try{
  expect(built.accepted).toBe(2);
  const pos=built.geometry.getAttribute('position'),alpha=built.geometry.getAttribute('shadowAlpha');
  expect(Math.min(...Array.from({length:pos.count},(_,i)=>pos.getY(i)))).toBeLessThan(-4.05);
  expect(Math.max(...Array.from({length:alpha.count},(_,i)=>alpha.getX(i)))).toBeGreaterThan(.45);
  expect(built.geometry.getIndex()!.count).toBeGreaterThan(100);
 }finally{built.geometry.dispose();}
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

it('follows the exact coast-resort 12m block/rail cadence and correct authored seed',()=>{
 const markers=coastBarrierShadowAnchors(1000,()=>8.75);
 const block=markers.find(x=>x.kind==='concrete');
 const seaRail=markers.find(x=>x.kind==='rail-beam'&&x.x<0);
 expect(block).toBeDefined();
 expect(seaRail).toBeDefined();
 expect(markers.filter(m=>m.kind==='rock'&&m.x<0)).toHaveLength(0);
 expect(markers.filter(m=>m.kind==='rail-beam'&&m.x<0).map(m=>m.d)).toEqual(
  Array.from({length:Math.ceil(1000/12)},(_,i)=>i*12).filter(d=>coastBarrierStyle(d,-1)==='rail'));
 expect(markers.some(m=>m.d===0&&coastBarrierStyle(0)==='opening')).toBe(false);
 const a=coastBeachShadowAnchors(804),b=coastBeachShadowAnchors(805);
 const first=COAST_BEACHES[0];
 const umbrellas=a.filter(x=>x.kind==='umbrella'&&Math.abs(x.d-first.distance)<first.radius);
 expect(umbrellas.length).toBeGreaterThan(1);
 // scenery.ts uses unseeded rand() for beach umbrella positions.
 const rand=(n:number)=>{const v=Math.sin(n*127.1+43.7)*43758.5453;return v-Math.floor(v);};
 const candidates=Array.from({length:23},(_,j)=>({d:first.distance-Math.min(370,first.radius*.7)+j*33+rand(j+first.distance)*15,x:-19-rand(j*11+first.distance)*17}));
 const earliest=candidates.find(v=>allowsBeachLeisure(v.d))!;
 const expectedFirstD=earliest.d,expectedFirstX=earliest.x;
 expect(umbrellas.every(a=>allowsBeachLeisure(a.d))).toBe(true);
 expect(umbrellas[0].d).toBeCloseTo(expectedFirstD,8);
 expect(umbrellas[0].x).toBeCloseTo(expectedFirstX,8);
 expect(a.find(x=>x.kind==='umbrella')?.d).toEqual(b.find(x=>x.kind==='umbrella')?.d);
 // Market visitors are different: scenery.ts seeds its random() per stage.
 const marketVisitor=(anchors:ReturnType<typeof coastBeachShadowAnchors>)=>anchors.find(x=>x.kind==='visitor'&&x.x>0);
 expect(marketVisitor(a)?.d).not.toEqual(marketVisitor(b)?.d);
});

it('projects intermittent seaward metal-rail shadows without dark boulder silhouettes',()=>{
 const markers=coastBarrierShadowAnchors(1000,()=>8.75);
 const rails=markers.filter(a=>(a.kind==='rail'||a.kind==='rail-beam')&&a.x<0&&a.d>=475&&a.d<680);
 expect(rails.length).toBeGreaterThan(4);
 expect(markers.some(a=>a.kind==='rock'&&a.x<0&&a.d<1000)).toBe(false);
 const projected=buildCoastGroundShadows(sample,rails.slice(0,4),1000,()=>8.75);
 try{
  expect(projected.accepted).toBe(4);
  expect(projected.ranges).toHaveLength(4);
  expect(projected.geometry.getAttribute('shadowAlpha').count).toBeGreaterThan(50);
 }finally{projected.geometry.dispose();}
});

it('scales rock, concrete, rail, umbrella and car shadows by the same sun height',()=>{
 const rock=coastBeachShadowAnchors().find(a=>a.kind==='rock')!;
 const first=COAST_ROCKS[0];
 expect(rock.length).toBeCloseTo(coastShadowLength(first.r*.82));
 expect(rock.length).toBeGreaterThan(coastShadowLength(.72)*4);
 const concrete=coastBarrierShadowAnchors(1000,()=>8.75).find(a=>a.kind==='concrete')!;
 expect(concrete.length).toBeGreaterThanOrEqual(coastShadowLength(.40));
 expect(concrete.length).toBeLessThanOrEqual(coastShadowLength(.47));
 expect(concrete.length).toBeLessThan(coastShadowLength(.72));
 const umbrella=coastBeachShadowAnchors().find(a=>a.kind==='umbrella')!;
 expect(umbrella.length).toBeCloseTo(coastShadowLength(3.5));
 expect(coastShadowLength(1.55)).toBeGreaterThan(concrete.length);
 expect(coastShadowLength(11.5)).toBeLessThanOrEqual(76);
});

it('keeps legacy shadow-anchor positions in exact agreement with stone placement',()=>{
 const anchors=coastBarrierShadowAnchors(2900,()=>8.75);
 const stone=anchors.find(a=>a.kind==='concrete'&&a.d>2450&&a.d<2570&&a.x<0);
 expect(stone).toBeDefined();
 const slot=Math.round(stone!.d/12)*12;
 const authored=coastBarrierStoneAt(slot,-1);
 expect(stone!.d).toBeCloseTo(authored.d,5);
 expect(stone!.length).toBeCloseTo(coastShadowLength(authored.height));
});

it('avoids fake home/shop shadow rectangles across the centre of the highway',()=>{
 const built=buildCoastGroundShadows(sample,[
  {d:3620,x:19,width:10,length:74,kind:'home'},
  {d:3650,x:21,width:5,length:44,kind:'shop'},
 ],10000,()=>8.75);
 try{
  const pos=built.geometry.getAttribute('position');
  const alpha=built.geometry.getAttribute('shadowAlpha');
  let onRoad=0,visibleOnLand=0;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),a=alpha.getX(i);
   if(Math.abs(x)<=8.9){onRoad++;expect(a).toBe(0);}
   else if(a>0)visibleOnLand++;
  }
  expect(onRoad).toBeGreaterThan(0);
  expect(visibleOnLand).toBeGreaterThan(0);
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
