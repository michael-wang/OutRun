import * as T from 'three';
import {describe,it,expect} from 'vitest';
import {actors} from '../src/homeward/traffic';
import {newDrive} from '../src/homeward/drive';
import {access,cycleway} from '../src/homeward/network';

describe('回帆線的一天',()=>{
 const scene=new T.Scene(),traffic=actors(scene);
 const at=(s:number)=>traffic.pool.find(a=>a.at===s)!;
 function models(s:number){
  const a=at(s);
  const lod=(a.frame??a.obj).children[0] as T.LOD;
  const near=lod.levels[0].object.children[0] as T.Mesh;
  const far=lod.levels[1].object as T.Mesh;
  return {near,far};
 }
 it('keeps the original encounters, with the two local delivery routes and signed buses',()=>{
  expect(at(4100).obj.name).toContain('海青 1200');
  expect(at(448).obj.name).toBe('晴川 1600');
  expect(at(225).frame?.name).toBe('小滿 125');
  expect(at(882).obj.name).toContain('山海便當');
  expect(at(3860).obj.name).toContain('白帆鮮魚');
  expect(traffic.pool.filter(a=>a.type==='bus').map(a=>a.obj.name))
   .toEqual(['潮聲 62 · 海風國小','潮聲 62 · 山海車站','潮聲 62 · 白燈港']);
 });
 it('shares one finish, keeps the wheels round and uses inexpensive silhouettes at distance',()=>{
  const material=models(225).near.material;
  for(const s of [225,1550,882,3860]){
   const {near,far}=models(s);
   expect(near.material).toBe(material);
   expect(far.material).toBe(material);
   expect(far.geometry.index!.count/3).toBeLessThan(200);
   expect(near.geometry.index!.count/3).toBeLessThan(9500);
   const bounds=new T.Box3().setFromObject(near);
   expect(Math.abs(.048+bounds.min.y)).toBeLessThan(.02);
  }
  const a=models(225).near.geometry.attributes,b=models(260).near.geometry.attributes;
  expect(a.position).toBe(b.position);
  expect(a.color).not.toBe(b.color);
  expect(models(2780).near.geometry.index).toBe(models(3860).near.geometry.index);
 });
 it('retains the scooter jacket and helmet through a fall, and resets rain gear',()=>{
  const scooter=at(225),seated=scooter.rider!.children[0] as T.Mesh;
  const torso=scooter.airborne(true)!.body.children[0] as T.Mesh;
  expect(seated.visible).toBe(false);
  expect(torso.material).toBe(seated.material);
  expect(torso.geometry.index!.count).toBeLessThan(seated.geometry.index!.count);
  expect(seated.geometry.index!.count/3).toBeLessThan(2500);
  traffic.reset(false);
  expect(seated.visible).toBe(true);
  expect(at(14300).cape!.visible).toBe(false);
  traffic.reset(true);
  expect(at(14300).cape!.visible).toBe(true);
 });
 it('keeps the waiting area outside both lanes and hides distant stops',()=>{
  const stop=scene.getObjectByName('62 · 海風國小站') as T.Mesh;
  const fish=scene.getObjectByName('白帆鮮魚 · 漁港取貨口')!;
  const v=stop.geometry.attributes.position;
  for(let i=0;i<v.count;i++)if(v.getY(i)<2.12){
   const x=15.48+v.getX(i);
   expect(x>access(1482,1)!+2.37&&x<cycleway(1482)-1.37).toBe(true);
  }
  for(const [s,a,b] of [[1460,true,false],[3400,false,true],[4100,false,false]] as const){
   traffic.reset();traffic.update(newDrive(s),1/60);
   expect([stop.visible,fish.visible]).toEqual([a,b]);
  }
 });
});
