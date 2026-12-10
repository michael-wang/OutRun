
import * as T from 'three';
import saved from '../../content/stages/mountain/wr-ranch-refine-bake.json';

function exactByteKey(parts: readonly ArrayBufferView[]):string{
 let h=2166136261;
 for(const part of parts){
  const bytes=new Uint8Array(part.buffer,part.byteOffset,part.byteLength);
  for(let i=0;i<bytes.length;i++)h=Math.imul(h^bytes[i],16777619);
 }
 return (h>>>0).toString(16);
}

/** Replay the fixed presentation-only vertical edits. Source mismatch keeps the original builder. */
export function installBakedRanchRefinement(world:T.Object3D,guide:{rows:unknown},closeSeams:boolean,original:()=>unknown,derivedRebuiltBySpur=false):void{
 if(import.meta.env.VITE_WR_RANCH_REFINE_BAKE!=='1'){original();return;}
 const trace=(name:string)=>{if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-ranch-refine-'+name);};
 trace('key-start');
 const terrain=world.getObjectByName('Terrain'),geometry=terrain instanceof T.Mesh?terrain.geometry:undefined;
 const p=geometry?.getAttribute('position'),index=geometry?.getIndex();
 if(!geometry||!(p instanceof T.BufferAttribute)||p.itemSize!==3||!(p.array instanceof Float32Array)||!index||
   exactByteKey([p.array,index.array,new TextEncoder().encode(JSON.stringify([guide.rows,closeSeams]))])!==saved.input){original();return;}
 trace('key-done');
 const beforeNormals=import.meta.env.VITE_WR_RANCH_NORMAL_CAPTURE==='1'?
  (geometry.getAttribute('normal')?.array as Float32Array|undefined)?.slice():undefined;
 const data=saved.changes;
 if(data.length%2||!data.length){original();return;}
 for(let k=0;k<data.length;k+=2){const j=data[k];if(!Number.isInteger(j)||j<0||j>=p.array.length||j%3!==1||!Number.isFinite(data[k+1])){original();return;}}
 if(import.meta.env.VITE_WR_MOBILE_VERIFY==='1'){
  const expected=p.array.slice();
  for(let k=0;k<data.length;k+=2)expected[data[k]]=data[k+1];
  original();
  for(let i=0;i<expected.length;i++)if(!Object.is(expected[i],p.array[i]))throw Error('WR Ranch baked refinement vertex differs at '+i);
  if(exactByteKey([p.array,geometry.getAttribute('normal').array])!==saved.output)throw Error('WR Ranch baked refinement normals differ');
 }else{
  for(let k=0;k<data.length;k+=2)p.array[data[k]]=data[k+1];
  trace('patch-done');
  // The integrated R8 path immediately reshapes the spur, refreshes the
  // bounds, then replaces Terrain normals in composeAlpine. Nothing in
  // between consumes the intermediate normals or bounds.
  if(derivedRebuiltBySpur&&import.meta.env.VITE_WR_RANCH_NORMAL_CAPTURE!=='1'){
   p.needsUpdate=true;
   trace('intermediate-derived-skipped');
   trace('baked-'+String(data.length/2));
   return;
  }
  p.needsUpdate=true;geometry.computeVertexNormals();trace('normals-done');
  geometry.computeBoundingBox();geometry.computeBoundingSphere();trace('bounds-done');
  if(import.meta.env.VITE_WR_RANCH_NORMAL_CAPTURE==='1'){
   const n=geometry.getAttribute('normal')?.array;
   const box=geometry.boundingBox,sphere=geometry.boundingSphere;
   if(!(n instanceof Float32Array)||!beforeNormals||n.length!==beforeNormals.length||!box||!sphere)
    throw Error('Missing comparable Ranch mesh for offline capture');
   const encode=(a:Float32Array)=>{
    const p=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),chunks:string[]=[];
    for(let i=0;i<p.length;i+=8192)chunks.push(String.fromCharCode(...p.subarray(i,i+8192)));
    return btoa(chunks.join(''));
   };
   Object.assign(globalThis,{__wrRanchNormalCapture:{
    key:saved.input,expectedOutput:saved.output,normalSource:encode(beforeNormals),normalResult:encode(n),
    observedOutput:exactByteKey([p.array,n]),normalInput:exactByteKey([beforeNormals]),
    bounds:[...box.min.toArray(),...box.max.toArray(),...sphere.center.toArray(),sphere.radius],
   }});
  }
 }
 if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-ranch-refine-baked-'+String(data.length/2));
}

/** QA-only proof after all Ranch terrain geometry steps have settled. */
export function ranchTerrainFingerprint(geometry:T.BufferGeometry){
 const position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal'),index=geometry.getIndex();
 const box=geometry.boundingBox,sphere=geometry.boundingSphere;
 if(!position||!normal||!index||!box||!sphere)throw Error('Missing final Ranch geometry');
 return {position:exactByteKey([position.array]),normal:exactByteKey([normal.array]),index:exactByteKey([index.array]),
  bounds:[...box.min.toArray(),...box.max.toArray(),...sphere.center.toArray(),sphere.radius],
  counts:[position.count,normal.count,index.count]};
}
