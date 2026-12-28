import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {coastNatureGround} from '../src/coast-nature';
import {COAST_DISTRICTS} from '../src/coast-layout';
import {FARM_PLOTS,FARM_SCARECROWS,FARM_ZONES,farmPlotsInChunk} from '../src/coast-farm-layout';
const track=coastWorkerRoad().track;
it('owns every field exactly once, outside housing, wholly inside a streamed chunk and on the coastal plain',()=>{
 const ids=Array.from({length:11},(_,i)=>farmPlotsInChunk(i*1000,(i+1)*1000)).flat().map(p=>p.id);
 expect(new Set(ids).size).toBe(FARM_PLOTS.length);expect(ids.length).toBe(FARM_PLOTS.length);
 for(const p of FARM_PLOTS){
  expect(Math.floor(p.start/1000)).toBe(Math.floor((p.end+1.3)/1000));expect(p.right).toBeLessThanOrEqual(p.kind==='rice'?252:340);
  expect(COAST_DISTRICTS.some(z=>p.start<z.end&&p.end>z.start)).toBe(false);
  for(let d=p.start;d<=p.end;d+=4){const start=Math.floor(d/1000)*1000,y=coastNatureGround(track.sample,d,p.left,start,start+1000),across=coastNatureGround(track.sample,d,p.right,start,start+1000),forward=coastNatureGround(track.sample,d+1,p.left,start,start+1000);
   expect(Math.abs(across-y)/(p.right-p.left),`crossfall of plot ${p.id} at ${d}`).toBeLessThan(.035);
   expect(Math.abs(forward-y),`grade of plot ${p.id} at ${d}`).toBeLessThan(.035);
  }
 }
 expect(FARM_SCARECROWS.length).toBeGreaterThanOrEqual(3);
 for(const s of FARM_SCARECROWS){const plot=FARM_PLOTS.find(p=>s.d>=p.start&&s.d<p.end&&s.x>p.left&&s.x<p.right)!;expect(plot).toBeDefined();expect(Math.abs(s.x-(plot.left+plot.right)/2)).toBeLessThan(1);expect(s.d-plot.start).toBeGreaterThan(40);expect(plot.end-s.d).toBeGreaterThan(40);expect(s.x-plot.left).toBeGreaterThan(10);}
 for(const z of FARM_ZONES)for(const kind of ['rice','flowers'] as const)expect(FARM_SCARECROWS.some(s=>s.d>=z[kind][0]&&s.d<z[kind][1])).toBe(true);
 expect(FARM_ZONES).toHaveLength(5);expect(Math.max(...FARM_PLOTS.map(p=>p.right))).toBeGreaterThan(240);
});
it('ships the requested scarecrow and two small derived rice LODs, without runtime external URLs',()=>{
 const glb=(name:string)=>{const b=readFileSync(`public/assets/coast-farm/${name}.glb`);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());};
 const triangles=(g:any)=>g.meshes.flatMap((m:any)=>m.primitives).reduce((n:number,p:any)=>n+g.accessors[p.indices??p.attributes.POSITION].count/3,0);
 // Near uses individual grains on six plants. Mid keeps its simplified envelope.
 const near=glb('rice-near').meshes[0].primitives;
 expect(near).toHaveLength(1);expect(near[0].indices).toBeDefined();
 expect(triangles(glb('rice-near'))).toBeLessThanOrEqual(2400);expect(triangles(glb('rice-mid'))).toBeLessThanOrEqual(90);expect(triangles(glb('scarecrow'))).toBe(430);
 for(const name of ['rice-near','rice-mid']){const g=glb(name),a=g.accessors[g.meshes[0].primitives[0].attributes.POSITION];expect(a.max[0]-a.min[0]).toBeGreaterThan(2.5);expect(a.max[2]-a.min[2]).toBeGreaterThan(1.7);expect(a.max[1]-a.min[1]).toBeGreaterThan(1.2);expect(a.max[1]).toBeLessThan(1.5);}
 for(const name of ['rice-near','rice-mid','scarecrow']){const g=glb(name);expect(g.buffers.every((b:any)=>!b.uri)).toBe(true);expect(g.images??[]).toHaveLength(0);}
});
