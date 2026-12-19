import {describe,expect,it} from 'vitest';
import {Box3,Group,InstancedMesh,LOD,Matrix4,Mesh,Object3D,Scene} from 'three';
import {actors,traffic,trafficLine} from '../src/homeward/traffic';
import {deliveries,haiching} from '../src/homeward/haiching';
import {newDrive} from '../src/homeward/drive';

function count(root:Object3D){
 let calls=0,facets=0;
 root.traverse(o=>{
  if(!(o instanceof Mesh))return;
  const g=o.geometry;
  calls++;
  facets+=(g.index?.count??g.attributes.position.count)/3*(o instanceof InstancedMesh?o.count:1);
 });
 return {calls,facets};
}
describe('海青 1200',()=>{
 it('keeps the four existing traffic slots, speed, lanes and collision envelope on retry',()=>{
  const world=actors(new Scene()),pickups=world.pool.filter(a=>a.type==='pickup');
  expect(pickups.map(a=>[a.at,a.d,a.v])).toEqual([[4100,-2.86,15],[6970,6.5,13],[9180,7.25,18],[12890,7.28,17]]);
  expect(deliveries.map(d=>d.at)).toEqual(traffic.filter(a=>a[3]==='pickup').map(a=>a[0]));
  for(const a of pickups){
   const id=a.obj.uuid,drive=newDrive(a.at-190);
   world.reset();
   world.update(drive,1/120);
   expect(a.obj.visible).toBe(true);
   expect(a.s).toBeCloseTo(a.at-190*a.v/79+a.v/120);
   expect(a.x).toBe(trafficLine(a,a.s));
   expect([a.halfX,a.halfZ]).toEqual([1,2.33]);
   world.reset();
   expect(a.obj.visible).toBe(false);
   world.update(drive,0);
   expect(a.obj.uuid).toBe(id);
  }
 });
 it('shares the cab, wheel and materials but keeps the delivery geometry distinct',()=>{
  const make=haiching();
  const fleet=deliveries.map(d=>make(d.at));
  const cabs=new Set(),rims=new Set(),loads=new Set(),paints=new Set();
  for(const {obj,roll} of fleet){
   const lod=obj.children[0] as LOD,near=lod.levels[0].object as Group,far=lod.levels[1].object;
   expect(lod.getObjectForDistance(50)).toBe(near);
   expect(lod.getObjectForDistance(110)).toBe(far);
   const [cab,glass,cargo,tyres]=near.children as Mesh[];
   cabs.add(cab.geometry);rims.add(tyres.geometry);loads.add(cargo.geometry);
   paints.add(cab.material);paints.add(cargo.material);
   const wheels=tyres as InstancedMesh;
   const first=new Matrix4(),second=new Matrix4();
   wheels.getMatrixAt(0,first);roll(.25);wheels.getMatrixAt(0,second);
   expect(first.equals(second)).toBe(false);
   expect(first.elements.slice(12)).toEqual(second.elements.slice(12));
   const bounds=new Box3();
   for(const o of [cab,glass,cargo,wheels])bounds.expandByObject(o);
   // Only the folding mirrors project past the one-metre collision half-width.
   expect(Math.max(bounds.max.x,-bounds.min.x)).toBeLessThan(1.14);
   expect(Math.max(bounds.max.z,-bounds.min.z)).toBeLessThanOrEqual(2.33);
   expect(bounds.max.y).toBeLessThan(2.25);
   expect(count(near).calls).toBeLessThanOrEqual(5);
   expect(count(near).facets).toBeLessThan(20000);
   expect(count(far).calls).toBe(1);
   expect(count(far).facets).toBeLessThan(400);
  }
  expect([cabs.size,rims.size,paints.size,loads.size]).toEqual([1,1,1,4]);
 });
});
