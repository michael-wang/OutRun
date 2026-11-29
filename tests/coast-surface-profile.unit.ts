import {expect,it} from 'vitest';
import * as THREE from 'three';
import {COAST_ROAD_SURFACES,readCoastRoadSurfaces,coastSurfaceAt,coastSurfaceRide} from '../src/coast-surface-profile';
import {EngineSound} from '../src/sound';
import {TireEffects} from '../src/tire-effects';
import {OVERSPEED_SAFETY_LIMIT} from '../src/arcade/flow-driving';
import {worldSpeed} from '../src/pace';
import {gravelRutAt} from '../src/coast-gravel-rut';

it('keeps every authored gravel section readable for more than five seconds at the overspeed limit',()=>{
 const gravel=COAST_ROAD_SURFACES.filter(s=>s.material==='gravel');
 expect(gravel.length).toBeGreaterThan(0);
 // Full material only: exclude both transition ramps and the irregular edge.
 for(const s of gravel)expect((s.end-s.start-2*s.blend-5)/worldSpeed(OVERSPEED_SAFETY_LIMIT)).toBeGreaterThan(5);
});
it('blends distinct surfaces with quiet asphalt between and keeps concrete joints spaced',()=>{
 const gravel=COAST_ROAD_SURFACES.find(s=>s.material==='gravel')!,concrete=COAST_ROAD_SURFACES.find(s=>s.material==='concrete')!;
 expect(coastSurfaceAt(gravel.start-1)).toEqual({gravel:0,concrete:0,joint:0});
 expect(coastSurfaceAt(gravel.start+gravel.blend/2).gravel).toBeCloseTo(.5);
 expect(coastSurfaceAt(gravel.start+45).gravel).toBe(1);
 expect(coastSurfaceAt(gravel.end+1)).toEqual({gravel:0,concrete:0,joint:0});
 expect(coastSurfaceAt(concrete.start+concrete.jointSpacing*3)).toEqual({gravel:0,concrete:1,joint:1});
 expect(coastSurfaceAt(concrete.start+concrete.jointSpacing*3.5).joint).toBe(0);
 expect(coastSurfaceRide(3301,0,1,0).heave).toBe(0);
 expect(Math.abs(coastSurfaceRide(3301,65,1,0).heave)).toBeGreaterThan(.004);
 expect(coastSurfaceRide(7202,60,0,1).heave).toBeCloseTo(.018);
});
it('crossfades the rolling bed by contact and material without duplicating it with shoulder noise',async()=>{
 const {tireRollMix}=await import('../src/arcade/tire-roll-audio');
 expect(tireRollMix(0,1,0,0,0)).toEqual({asphalt:0,concrete:0,stone:0,joint:0});
 expect(tireRollMix(60,0,0,0,0).asphalt).toBe(0);
 const stone=tireRollMix(65,1,1,0,0);
 expect(stone.stone).toBeGreaterThan(.10);expect(stone.asphalt).toBe(0);
 const seam=tireRollMix(65,1,0,.5,1);
 expect(seam.asphalt).toBeGreaterThan(0);expect(seam.concrete).toBeGreaterThan(0);expect(seam.joint).toBeGreaterThan(0);
 const sound=new EngineSound();sound.update(65,0,true);sound.surface(65,0,1/60,1,0,0);expect(sound.inspect().gravelLevel).toBe(0);
});
it('emits dirt from grounded on-road tires only when that surface calls for it',()=>{
 const effects=new TireEffects(new THREE.Scene(),'dust');
 const wheel={name:'rear-wheel--1',gap:0,surface:[0,0,0],onRoad:true};
 for(let i=1;i<8;i++)effects.update(i/30,55,0,[wheel],1);
 expect(effects.inspect().particles).toBe(0);
 for(let i=8;i<22;i++)effects.update(i/30,55,0,[{...wheel,roadDust:1}],1);
 expect(effects.inspect().particles).toBeGreaterThan(0);
 expect(effects.inspect().segments).toBe(0);
});

it('accepts relocated and additional data sections without editing effects or station code',()=>{
 const anchor={schemaVersion:1,coordinateSpace:'absolute-road-meters'};
 const sections=readCoastRoadSurfaces({...anchor,sections:[
  {id:'rural',material:'gravel',start:100,end:180,blend:10},
  {id:'quay',material:'concrete',start:400,end:520,blend:8,jointSpacing:10},
  {id:'maintenance',material:'gravel',start:600,end:650,blend:6}
 ]});
 expect(coastSurfaceAt(130,sections).gravel).toBe(1);
 expect(coastSurfaceAt(430,sections).joint).toBe(1);
 expect(coastSurfaceAt(434,sections).joint).toBe(0);
 expect(coastSurfaceAt(626,sections).gravel).toBe(1);
 expect(coastSurfaceAt(3280,sections).gravel).toBe(0);
 expect(()=>readCoastRoadSurfaces({...anchor,sections:[...sections,{id:'bad',material:'gravel',start:630,end:800,blend:8}]})).toThrow(/overlapping/);
});

it('uses clustered, bounded stone impacts instead of steady noise',async()=>{
 const {tireStoneSample}=await import('../src/arcade/tire-stone-audio');
 const pcm=tireStoneSample(24000);let energy=0,residual=0,peak=0;
 for(let i=1;i<pcm.length;i++){
  energy+=pcm[i]**2;residual+=(pcm[i]-pcm[i-1])**2;peak=Math.max(peak,Math.abs(pcm[i]));
 }
 expect(Math.sqrt(energy/pcm.length)).toBeGreaterThan(.02);
 expect(peak).toBeLessThan(1);
 expect(residual/energy).toBeGreaterThan(.012);
 expect(residual/energy).toBeLessThan(.15);
});

it('ends the pavement unevenly and holds the farm road through the end of the runout',()=>{
 for(const d of [9241,9600,10150,10200,10750])expect(coastSurfaceAt(d).gravel).toBe(1);
 for(const d of [3185,9025,9075])expect(coastSurfaceAt(d).gravel).toBe(0);
 const band=COAST_ROAD_SURFACES.find(s=>s.material==='gravel')!;
 const seam=band.start+band.blend*.4;
 expect(coastSurfaceAt(seam,undefined,9).gravel-coastSurfaceAt(seam,undefined,0).gravel).toBeGreaterThan(.3);
 expect(coastSurfaceAt(seam,undefined,-9).gravel).not.toBeCloseTo(coastSurfaceAt(seam,undefined,9).gravel);
});
it('varies rut wear longitudinally and leaves the outer verge untracked',()=>{
 const samples=Array.from({length:70},(_,i)=>gravelRutAt(9210+i*1.13,.38));
 expect(Math.min(...samples.map(s=>s.track))).toBeLessThan(.03);
 expect(Math.max(...samples.map(s=>s.track))).toBeGreaterThan(.6);
 expect(Math.max(...samples.map(s=>s.lip))).toBeGreaterThan(.5);
 expect(gravelRutAt(0,11.3)).toEqual({track:0,lip:0});
});
