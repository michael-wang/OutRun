import {wildRidgeLocalQuery} from './wr-local-query';
import type * as T from 'three';
import baked from '../../content/stages/mountain/wr-final-crest-stock.json';
import {mountConiferReplacements} from './wr-ap06-conifer-swap';
// @ts-expect-error Node evidence helper and browser use the same geometry signature.
import {snapshotStock,sameStamp} from './wr-residual-stock.mjs';
type Stamp={vertices:number;positions:string;topology:string;matrix:number[]};
type Plan=NonNullable<Parameters<typeof mountConiferReplacements>[4]>;
// The bridge-approach silhouette is two rooted trees in three post-canopy streams.
// Each range is one stem or a group of crowns on one of those two axes.
const bridgeTreeStreams=[
  {name:'Forest_mass_420_0',vertices:3440,count:2130,ranges:[[310,20],[420,10]],
   positions:'317363e7cd37e95baf6e50e5934b66d736196932c5e3e7c1a467e5306b89ac2d',topology:'dfe6bc301578e8800f910f1bc460739084735b6a012d5e2822327a6e23137919'},
  {name:'Forest_mass_420_1',vertices:3435,count:2190,ranges:[[290,10],[390,20]],
   positions:'2b6c9449ccb3a71bef183a87b0fc1e1b3c1369a1bf5ca09c8f73efe5ac462eb6',topology:'6f7177b9dd3f69435b2eac042ee83340f9e8c2acffc04cbe55d2e8a49e01057f'},
  {name:'Forest_mass_420_2',vertices:2280,count:1728,ranges:[[240,12],[324,12]],
   positions:'69f0e184c592def4e415398a76049210acedf48fa1a48485c3359d0327faf725',topology:'59e3f56743f7bbd05b7c0f10b7c1594cf21b0301430652c70188728c5aa96fa6'}
] as const;
async function withBridgeTree(site:T.Object3D,base:typeof baked.plan,signal:AbortSignal):Promise<typeof baked.plan>{
 const live=await snapshotStock(site,'crest',3,baked.glbSha,bridgeTreeStreams.map(s=>s.name));
 signal.throwIfAborted();
 const extraEdits:Record<string,(typeof baked.plan.edits)[keyof typeof baked.plan.edits]>={};
 for(const s of bridgeTreeStreams){
  const stamp=live.meshes[s.name];
  if(stamp.indices.length!==s.count||!sameStamp({...s,matrix:baked.siteMatrix},stamp))
   throw Error('Bridge approach cedar source changed: '+s.name);
  extraEdits[s.name]={vertices:s.vertices,count:s.count,remove:s.ranges.flatMap(([first,length])=>Array.from({length},(_,i)=>first+i))};
 }
 const planting=base.planting.concat(
  {x:-25.122337341308594,y:232.41192626953125,z:474.7100067138672,height:15.7,span:6.95,yaw:.32,tint:.5},
  {x:-26.076455116271973,y:232.88229370117188,z:474.83216857910156,height:11.85,span:5.1,yaw:-1.1,tint:.44},
 );
 return {edits:{...base.edits,...extraEdits},planting};
}
export async function mountWrFinalCrestStock(site:T.Object3D,signal:AbortSignal) {
 let plan=baked.plan;
 const names=Object.keys(plan.edits),stamps=baked.stamps as Record<string,Stamp>;
 if(baked.mode!==3||baked.region!=='crest'||!names.length)return;
 const live=await snapshotStock(site,'crest',3,baked.glbSha,names);
 signal.throwIfAborted();
 if(!live.siteMatrix.every((n:number,i:number)=>n===baked.siteMatrix[i])||names.some(n=>!sameStamp(stamps[n],live.meshes[n]))){
  console.info('WR final crest stock retained original: native mesh or active face order differs');return;
 }
 const query=wildRidgeLocalQuery();
 if(import.meta.env.DEV&&query.get('wrR11Banks')==='3'&&query.get('wrR11Skyline')==='1'&&query.get('wrR11BridgeTree')!=='0'){
  try{plan=await withBridgeTree(site,plan,signal);}
  catch(e){signal.throwIfAborted();console.warn('WR bridge cedar retained',e);}
 }
 await mountConiferReplacements(site,site,6,'crest',plan as unknown as Plan);
 signal.throwIfAborted();
}
