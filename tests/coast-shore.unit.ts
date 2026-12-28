import {coastBeachX} from '../src/coast-layout';
import {afterAll,describe,it,expect} from 'vitest';
import * as THREE from 'three';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {COAST_STAGE} from '../src/content/coast-stage';
import {bakeCoastShore} from '../src/coast-shore';
import {packCoastShore,unpackCoastShore} from '../src/coast-shore-asset';
import {prepareRoadChunk} from '../src/road-chunk';
import {shoulderProfile} from '../src/road-profile';

const runtime=coastWorkerRoad(),track=runtime.track,stage=runtime.stage,shore=bakeCoastShore(track.sample,track.length);
afterAll(()=>shore.texture.dispose());
function field(x:number,z:number,channel=0){
 const {data,width,height}=shore.texture.image as {data:Uint16Array;width:number;height:number};
 const u=(x-shore.bounds.x)/shore.bounds.z*width-.5,v=(z-shore.bounds.y)/shore.bounds.w*height-.5;
 const i=Math.floor(u),j=Math.floor(v),tx=u-i,tz=v-j;
 const at=(a:number,b:number)=>THREE.DataUtils.fromHalfFloat(data[(Math.max(0,Math.min(height-1,b))*width+Math.max(0,Math.min(width-1,a)))*4+channel]);
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(i,j),at(i+1,j),tx),THREE.MathUtils.lerp(at(i,j+1),at(i+1,j+1),tx),tz);
}
describe('coastal road stays above a real beach',()=>{
 it('loads the precomputed mask losslessly and rejects stale or truncated data',()=>{
  const packed=packCoastShore(shore),loaded=unpackCoastShore(packed);
  try{
   const a=shore.texture.image.data as Uint16Array,b=loaded.texture.image.data as Uint16Array;
   expect(b.length).toBe(a.length);
   expect(b.every((v,i)=>v===a[i])).toBe(true);
   expect(loaded.bounds.toArray()).toEqual(shore.bounds.toArray());
   expect(()=>unpackCoastShore(packed.subarray(0,packed.length-1))).toThrow('Invalid coast mask data');
   const stale=packed.slice(),keyOffset=new TextDecoder().decode(stale.subarray(0,256)).indexOf('"key":"')+7;
   stale[keyOffset]^=1;
   expect(()=>unpackCoastShore(stale)).toThrow('Coast mask is out of date');
  }finally{loaded.texture.dispose();}
 });
 it('excludes every lane and the inland terrain from water on bends as well as straights',()=>{
  for(let d=350;d<=COAST_STAGE.road.startDistance+COAST_STAGE.road.length;d+=10){
   const p=track.sample(d);
   for(const x of [-7,0,7,30,80]){
    const v=p.position.clone().addScaledVector(p.right,x);
    expect(field(v.x,v.z)).toBeLessThan(-15);
   }
   const sea=p.position.clone().addScaledVector(p.right,coastBeachX(-45,d));
   expect(field(sea.x,sea.z)).toBeGreaterThan(10);
  }
 });
 it('leaves the asphalt geometry unchanged and joins beach chunks without a height seam',()=>{
  const build=(a:number,b:number,coast:boolean)=>prepareRoadChunk(track.sample,()=>7,()=>[1,0,0],a,b,track.length,false,true,[],d=>shoulderProfile(d,stage.seed),undefined,true,undefined,coast?stage.scenerySections:undefined);
  const a=build(2700,2800,true),b=build(2800,2900,true);
  const coastPaved=a.find(m=>m.kind==='asphalt')!,original=build(2700,2800,false).find(m=>m.kind==='asphalt')!;
  // Main *drivable* asphalt and raycast geometry remain byte-equivalent;
  // the coast deliberately adds a new narrow asphalt apron where tan
  // shoulders have been replaced with an adjacent U channel.
  // New apron is baked first; original five-lane surface remains the
  // final asphalt ribbon in the material-merged geometry.
  const vertexOffset=(coastPaved.positions.length-original.positions.length)/3;
  const indexOffset=coastPaved.indices.length-original.indices.length;
  expect(Array.from(coastPaved.positions.slice(vertexOffset*3)))
   .toEqual(Array.from(original.positions));
  expect(Array.from(coastPaved.indices.slice(indexOffset),i=>i-vertexOffset))
   .toEqual(Array.from(original.indices));
  expect(coastPaved.positions.length).toBeGreaterThan(original.positions.length);
  const sandA=a.find(m=>m.kind==='sand')!,sandB=b.find(m=>m.kind==='sand')!,stride=41*6;
  // At the seam, new runoff vertices collapse to the existing edge, so
  // mesh topology can differ without a step or tear. The first six legacy
  // strip edges still match point-for-point.
  const at=(m:typeof sandA,n:number)=>Array.from(m.positions.slice(n,n+3));
  for(let i=0;i<6;i++){
   expect(at(sandA,(i+1)*stride-6)).toEqual(at(sandB,i*stride));
   expect(at(sandA,(i+1)*stride-3)).toEqual(at(sandB,i*stride+3));
  }
 });
});
