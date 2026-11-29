import * as THREE from 'three';
import apronUrl from './assets/coast-line-02.glb?url';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

import {coastBeachX} from './coast-layout';
import {coastBeachHeight} from './scenery-cross-section';
import type {createTrack} from './track';

type Sample=ReturnType<typeof createTrack>['sample'];
const sat=(x:number)=>Math.min(1,Math.max(0,x));
const soft=(x:number)=>{const t=sat(x);return t*t*(3-2*t);};
const polyHavenApronTiles=[6086,6134,6176,6219,6269,6318,6354,6394,6440,6488,6536,6585,6629,6676,6722,6770,6816,6861,6908,6955,6984].map((at,i)=>({
 at,along:.93+.2*Math.sin(i*5.3),across:1.28+.37*Math.cos(i*2.2),inset:(at>6460?.55:.34)+.22*Math.sin(i*2.7),relief:1.2+.32*Math.sin(i*1.7),reverse:i%3===0?-1:1
}));
type Tile=(typeof polyHavenApronTiles)[number];

/** Keep the scan's UV and cliff relief; dress the existing tidal beach
 * instead of adding a flat ocean plane. Patch edges sink into the coast. */
export function placeApronPoint(sample:Sample,tile:Tile,source:THREE.Vector3){
 const along=source.x*tile.reverse,d=tile.at+along*tile.along;
 const shore=coastBeachX(-26,d),inset=tile.inset*(-15-shore)+source.z*tile.across*tile.reverse;
 const x=shore+inset,pose=sample(d),p=pose.position.clone().addScaledVector(pose.right,x);
 const land=coastBeachHeight(x,pose.position.y,pose.right.y,d);
 const taper=soft((22.9-Math.abs(source.x))/5)*soft((12.45-Math.abs(source.z))/4);
 const relief=(source.y+.38)*tile.relief;
 p.y=land-.64+taper*(relief+.85);
 return {d,x,inset,terrain:land,point:p};
}


/** Poly Haven Coast Line 02 (CC0). One local reduced mesh and 1k atlas.
 * Fit the scan to the waterline once, two metres between guide samples.
 * Spread preparation over frames; the main race does not wait for this art. */
export async function prepareTidalApron(scene:THREE.Scene,sample:Sample,signal:AbortSignal){
 const gltf=await new GLTFLoader().loadAsync(apronUrl);
 let src:THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>|undefined;
 gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh)src=o;});
 if(!src||Array.isArray(src.material))throw Error('Missing CC0 shore geometry');
 const material=src.material,source=src.geometry;
 const tiles:{mesh:THREE.Mesh;at:number}[]=[];
 material.emissiveMap=material.map;material.emissive.setRGB(.18,.15,.12);
 let position=-Infinity;
 const update=(d:number)=>{position=d;for(const {mesh,at} of tiles)mesh.visible=d>at-350&&d<at+74;};
 const uv=source.attributes.position,one=new THREE.Vector3();
 async function build(){
  for(const tile of polyHavenApronTiles){
   if(signal.aborted)break;
   const xs=26,zs=15,grid:THREE.Vector3[]=[];
   for(let iz=0;iz<=zs;iz++)for(let ix=0;ix<=xs;ix++){
    grid.push(placeApronPoint(sample,tile,one.set(-26+ix*2,0,-15+iz*2)).point);
   }
   const g=source.clone(),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=uv.getX(i),z=uv.getZ(i),u=Math.max(0,Math.min(xs-.00001,(x+26)/2)),v=Math.max(0,Math.min(zs-.00001,(z+15)/2));
    const j=Math.floor(u),k=Math.floor(v),fu=u-j,fv=v-k,at=k*(xs+1)+j;
    const a=grid[at],b=grid[at+1],c=grid[at+xs+1],e=grid[at+xs+2];
    one.set(0,0,0).addScaledVector(a,(1-fu)*(1-fv)).addScaledVector(b,fu*(1-fv)).addScaledVector(c,(1-fu)*fv).addScaledVector(e,fu*fv);
    one.y+=uv.getY(i)*tile.relief*soft((22.9-Math.abs(x))/5)*soft((12.45-Math.abs(z))/4);
    p.setXYZ(i,one.x,one.y,one.z);
   }
   p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
   const mesh=new THREE.Mesh(g,material);mesh.name='coast-tidal-apron';
   scene.add(mesh);tiles.push({mesh,at:tile.at});update(position);
   await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
  }
  source.dispose();
  if(signal.aborted&&!tiles.length){material.map?.dispose();material.dispose();}
 }
 void build();
 return {update};
}
