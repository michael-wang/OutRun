import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';
import {Box3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import payload from '../src/homeward/d12/payload.js';
import digests from '../content/homeward-d12/sha256.json';
import {playerHalf,playerEdgeReach,playerProjectedHalfWidth} from '../src/player-footprint';
import {sweptVehicleContact} from '../src/traffic-impact';
import {newDrive,tick} from '../src/homeward/drive';
import {rim} from '../src/homeward/network';

it('fits the approved road shell in chassis coordinates with 10 cm of contact give',async()=>{
 const {file,bytes,sha256,outlet}=payload.car;
 expect(file).toBe('Swallow62-Riviera-road.glb');
 const data=readFileSync('content/homeward-d12/'+file);
 expect(data.length).toBe(bytes);
 expect(createHash('sha256').update(data).digest('hex')).toBe(sha256);
 expect(digests).toMatchObject({[file]:sha256});
 const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
 scene.rotation.y=Math.PI;
 scene.updateMatrixWorld();
 const materialBounds=(prefix:string)=>new Box3().setFromObject(
  scene.children.find(o=>'material' in o && (o.material as {name:string}).name.startsWith(prefix))!,true);
 const body=materialBounds('01 |');
 for(const axis of ['x','z'] as const){
  expect(body.max[axis]-playerHalf[axis]).toBeCloseTo(.10,2);
  expect(-body.min[axis]-playerHalf[axis]).toBeCloseTo(.10,2);
 }
 const trim=materialBounds('20 |');
 const [x,y,z]=outlet;
 expect(trim.max.x-x).toBeCloseTo(.21,2);
 expect(trim.min.x+x).toBeCloseTo(-.21,2);
 expect((trim.min.y+trim.max.y)/2).toBeCloseTo(y,2);
 expect(Math.abs(trim.min.z-z)).toBeLessThan(.03);
});

it('distinguishes a narrow pass from a glancing hit and catches high-speed head-on sweeps',()=>{
 const {x,z}=playerHalf;
 const sweep=(offset:number)=>sweptVehicleContact(offset,-12,offset,12,x,z,0,1,2,0);
 for(const side of [-1,1]){
  expect(sweep(side*(x+1+.001))).toBeUndefined();
  expect(sweep(side*(x+1-.001))).toBeDefined();
 }
 expect(sweep(0)?.time).toBeCloseTo((12-z-2)/24,6);
 expect(playerEdgeReach(0)).toBe(x);
 expect(playerProjectedHalfWidth(Math.PI/2)).toBeCloseTo(z);
 expect(playerEdgeReach(-.4)).toBe(playerEdgeReach(.4));
});

it('clips both sides of the D12 narrow section at the same body edge, including during cooldown',()=>{
 for(const side of [-1,1]){
  const d=newDrive(19350);
  const edge=rim(d.s,side)-playerHalf.x;
  d.m.lateral=side*(edge-.01);
  tick(d,1/120,0,0,0);
  expect(d.impacts).toBe(0);
  for(let i=0;i<2;i++){
   d.m.lateral=side*(edge+.01);
   tick(d,1/120,0,0,0);
   expect(d.impacts).toBe(1);
   expect(Math.abs(d.m.lateral)).toBeLessThan(edge);
  }
 }
});
