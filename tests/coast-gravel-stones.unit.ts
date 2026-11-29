import {expect,it} from 'vitest';
import {Matrix4,Vector3} from 'three';
import {CoastGravelStones} from '../src/coast-gravel-stones';
import {readCoastRoadSurfaces} from '../src/coast-surface-profile';

it('places real pebbles on the streamed road triangles only where the authored gravel is',()=>{
 const art=new CoastGravelStones();
 const sections=readCoastRoadSurfaces({schemaVersion:1,coordinateSpace:'absolute-road-meters',
  sections:[{id:'moved-to-test',material:'gravel',start:414,end:426,blend:2}]});
 const road=new Float32Array([-8,1,410,8,3,410,-8,3,430,8,5,430]);
 const uv=new Float32Array([-2,102.5,2,102.5,-2,107.5,2,107.5]);
 const merged={positions:new Float32Array([-11,1,410,-8,1,410,-11,3,430,-8,3,430,...road]),
  uvs:new Float32Array([-2.75,102.5,-2,102.5,-2.75,107.5,-2,107.5,...uv]),
  indices:new Uint32Array([0,1,2,1,3,2,4,5,6,5,7,6]),
  rayRanges:[{start:410,end:430,offset:0,count:6},{start:410,end:430,offset:6,count:6}]};
 const [mesh]=art.buildRoad(merged,sections);
 const [band]=art.prepareRoad(merged,sections);
 const [matrices,colors]=[band.matrices.buffer as ArrayBuffer,band.colors.buffer as ArrayBuffer];
 const transported=structuredClone(band,{transfer:[matrices,colors]});
 const attached=art.attachBand(transported);
 expect(matrices.byteLength).toBe(0);
 expect(attached.instanceMatrix.array).toEqual(mesh.instanceMatrix.array);
 expect(attached.instanceColor!.array).toEqual(mesh.instanceColor!.array);
 expect(attached.boundingSphere).toEqual(mesh.boundingSphere);
 expect(attached.userData).toEqual(mesh.userData);
 attached.dispose();
 expect(mesh.count).toBeGreaterThan(400);
 expect(mesh.count).toBeLessThan(900);
 const pose=new Matrix4(),point=new Vector3();
 const heights=mesh.geometry.getAttribute('position');
 expect(heights.count).toBe(54);
 expect(Array.from({length:heights.count},(_,i)=>heights.getY(i))).toContainEqual(expect.closeTo(.89,4));
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,pose);point.setFromMatrixPosition(pose);
  expect(point.z).toBeGreaterThan(411.9);
  expect(point.z).toBeLessThan(428.1);
  expect(point.y).toBeCloseTo(2+(point.x/8)+(point.z-410)*.1-.003,4);
 }
 expect(art.build(road,uv,[])).toBeUndefined();
 const other=art.build(road,uv,sections)!;
 expect(other.instanceMatrix.array).toEqual(mesh.instanceMatrix.array);
 mesh.dispose();other.dispose();art.dispose();
});

it('keeps longer gravel stretches in short batches without adding or losing stones at the seams',()=>{
 const art=new CoastGravelStones(),positions:number[]=[],uvs:number[]=[],indices:number[]=[];
 const sections=readCoastRoadSurfaces({schemaVersion:1,coordinateSpace:'absolute-road-meters',
  sections:[{id:'long-test',material:'gravel',start:405,end:495,blend:4}]});
 for(let i=0;i<=40;i++){
  const d=400+i*2.5;
  positions.push(-8,0,d,8,0,d);uvs.push(-2,d/4,2,d/4);
  if(i<40){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const p=new Float32Array(positions),uv=new Float32Array(uvs);
 const batches=art.buildRoad({positions:p,uvs:uv,indices:new Uint32Array(indices),
  rayRanges:[{start:400,end:500,offset:0,count:indices.length}]},sections);
 expect(batches).toHaveLength(3);
 const whole=art.build(p,uv,sections)!;
 expect(batches.flatMap(mesh=>Array.from(mesh.instanceMatrix.array))).toEqual(Array.from(whole.instanceMatrix.array));
 batches.forEach(mesh=>{expect(mesh.userData.gravelBand.to-mesh.userData.gravelBand.from).toBeLessThanOrEqual(40);mesh.dispose();});
 whole.dispose();art.dispose();
});