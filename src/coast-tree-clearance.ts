import {Box3,Vector3,type BufferGeometry} from 'three';
import {landwardParcels,parcelOccupies} from './coast-inland-blocks';
import {FARM_HOMES,FARM_YARDS} from './coast-farm-layout';
import {COAST_VILLAGE_SITES} from './coast-village-layout';
import {COASTAL_COURTS,COASTAL_FRONTAGES,COAST_RURAL_HOUSES,INLAND_PLACES,ruralShowcaseReplacesFarmHome} from './coast-rural-layout';
import {buildCoastMill,buildCoastRuralHouse,buildCoastalFrontage,buildPaddyToolShed,inlandFrontage,landwardBlock} from './coast-rural-vignette';
import {coastHomeFacingYaw} from './coast-house-facing';
import {macroClearApproach,macroLandHeight} from './beach-macro';
import {coastBeachHeight} from './scenery-cross-section';
import {coastStaticStage,replacesLegacySite} from './content/stage-data';
import type {RoadSampler} from './content/static-props';

export interface CanopyFootprint {key:string;x:number;y:number;z:number;sin:number;cos:number;scale:number;bounds:Box3}
const grid=48,margin=.38;
const cell=(x:number)=>Math.floor(x/grid);
const key=(x:number,z:number)=>x+':'+z;
export function treeCanopyHits(tree:Vector3,height:number,radius:number,building:CanopyFootprint){
 const b=building.bounds,s=building.scale,dy=tree.y-building.y;
 if(dy> b.max.y*s+margin||dy+height<b.min.y*s-margin)return false;
 const dx=tree.x-building.x,dz=tree.z-building.z;
 const x=dx*building.cos-dz*building.sin,z=dx*building.sin+dz*building.cos;
 const outsideX=Math.max(b.min.x*s-x,x-b.max.x*s,0),outsideZ=Math.max(b.min.z*s-z,z-b.max.z*s,0);
 return outsideX*outsideX+outsideZ*outsideZ<(radius+margin)**2;
}
export class CoastTreeClearance{
 private cells=new Map<string,CanopyFootprint[]>();
 constructor(readonly buildings:readonly CanopyFootprint[]){
  for(const b of buildings){
   const box=b.bounds,extent=b.scale*Math.hypot(Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),Math.max(Math.abs(box.min.z),Math.abs(box.max.z)));
   for(let x=cell(b.x-extent);x<=cell(b.x+extent);x++)for(let z=cell(b.z-extent);z<=cell(b.z+extent);z++){
    const id=key(x,z),list=this.cells.get(id);if(list)list.push(b);else this.cells.set(id,[b]);
   }
  }
 }
 hit(tree:Vector3,height:number,radius:number){
  const reach=radius+margin;
  for(let x=cell(tree.x-reach);x<=cell(tree.x+reach);x++)for(let z=cell(tree.z-reach);z<=cell(tree.z+reach);z++)
   for(const b of this.cells.get(key(x,z))??[])if(treeCanopyHits(tree,height,radius,b))return b;
 }
}
type TreePart={position:readonly number[]};
const radii=new WeakMap<readonly TreePart[],number>();
export function coastTreeModelRadius(parts:readonly TreePart[]){
 const cached=radii.get(parts);if(cached!==undefined)return cached;
 let radiusSquared=0;
 for(const {position} of parts)for(let i=0;i<position.length;i+=3)radiusSquared=Math.max(radiusSquared,position[i]**2+position[i+2]**2);
 const radius=Math.sqrt(radiusSquared);radii.set(parts,radius);return radius;
}
const box=(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number)=>new Box3(new Vector3(x0,y0,z0),new Vector3(x1,y1,z1));
const shapes=new Map<string,Box3>();
function shape(id:string,make:()=>BufferGeometry){
 const existing=shapes.get(id);if(existing)return existing;
 const g=make();g.computeBoundingBox();const result=g.boundingBox!;g.dispose();shapes.set(id,result);return result;
}
const front=(i:number)=>shape('frontage'+i,()=>buildCoastalFrontage(COASTAL_FRONTAGES[i]));
const legacyHome=box(-6.4,-.4,-6.4,4.9,14.4,6.4),stall=box(-3.2,0,-3.3,3.2,4.5,3.3);
const staticBuildings:Record<string,Box3>={
 'taiwan-farmhouse':box(-8.3,-1,-11,8.1,10,11),
 'kenting-lifeguard':box(-3,0,-3,3,8,3),
 'kenting-rental':box(-7,0,-8,7,8,8),
};
const cache=new WeakMap<RoadSampler,Map<number,CoastTreeClearance>>();
/** Full-route footprint grid shared by both vegetation systems. It is not
 * built from the current chunk's mesh arrival order, so a crown across a
 * worker seam sees the same roof as one at the building's own station. */
export function coastTreeClearance(sample:RoadSampler,seed=804){
 let bySeed=cache.get(sample);if(!bySeed){bySeed=new Map();cache.set(sample,bySeed);}
 const existing=bySeed.get(seed);if(existing)return existing;
 const footprints:CanopyFootprint[]=[];
 const put=(id:string,d:number,x:number,angle:number,bounds:Box3,scale=1,y?:number)=>{
  const p=sample(d),base=p.position.clone().addScaledVector(p.right,x),yaw=-p.roadHeading+angle;
  footprints.push({key:id+'@'+Math.round(d),x:base.x,z:base.z,y:y??coastBeachHeight(x,p.position.y,p.right.y,d),sin:Math.sin(yaw),cos:Math.cos(yaw),scale,bounds});
 };
 const random=(n:number)=>{const v=Math.sin((n+seed)*127.1+43.7)*43758.5453;return v-Math.floor(v);};
 for(const [d,x,kind,scale,angle] of landwardParcels){
  const p=sample(d),ground=coastBeachHeight(x,p.position.y,p.right.y,d);
  let high=ground,low=ground;
  for(const end of [-1,1]){const ds=d+end*16*scale,q=sample(ds);for(const side of [-1,1]){
   const h=coastBeachHeight(x+side*7*scale,q.position.y,q.right.y,ds);high=Math.max(h,high);low=Math.min(h,low);
  }}
  if(high-low>2.85*scale)continue;
  const stagedBoat=kind==='boatworks'&&d===6926;
  put(kind,d,x,Math.PI+angle,shape(stagedBoat?'staged-boatworks':kind,()=>landwardBlock(kind,stagedBoat)),scale,high-.12);
 }
 for(const {d,x,angle,kind} of INLAND_PLACES){
  if(parcelOccupies(d,x))continue;
  const p=sample(d),ground=(u:number)=>coastBeachHeight(u,p.position.y,p.right.y,d);
  if(Math.abs(ground(x-4)-ground(x+4))<=1.25)put(kind,d,x,Math.PI+angle,shape('place-'+kind,()=>inlandFrontage(kind)));
 }
 for(const {d,x,yaw,profile} of COASTAL_COURTS)put('court',d,x,Math.PI+yaw,front(profile));
 for(const [i,{d,x,yaw,key:k,kind,rear}] of COAST_VILLAGE_SITES.entries()){
  if(parcelOccupies(d,x)||(x>13&&(macroClearApproach(d)||macroLandHeight(x,d)>0)))continue;
  if(kind==='home'){
   if(!rear&&i%3!==0)put(kind,d,x,Math.PI+yaw,front(2+Math.abs(k)%3));
   else put(kind,d,x,Math.PI+yaw+coastHomeFacingYaw(k,'village'),legacyHome);
  }else{
   put(kind,d,x,yaw+Math.PI+(random(k+73)-.5)*.24,stall);
   if(i%4===0)put('market-shop',d+3,53+random(k+55)*8,Math.PI+yaw*.7+coastHomeFacingYaw(k,'shop'),legacyHome);
  }
 }
 for(const {d,x,yaw} of FARM_YARDS)if(!macroClearApproach(d))
  put('shed',d,x,Math.PI+yaw,shape('tool-shed',buildPaddyToolShed));
 for(const site of [{d:1737,x:67,yaw:.4},{d:9664,x:68,yaw:-.32}])
  put('mill',site.d,site.x,Math.PI+site.yaw,shape('mill',buildCoastMill));
 const farmhouse=()=>shape('rural-farmhouse',()=>buildCoastRuralHouse('farmhouse'));
 for(const {d,x,yaw,key:k} of FARM_HOMES)if(!ruralShowcaseReplacesFarmHome(d)&&!macroClearApproach(d))
  put('farm',d,x,Math.PI+yaw+coastHomeFacingYaw(k,'farm'),k%3?farmhouse():legacyHome);
 for(const {d,x,yaw,kind} of COAST_RURAL_HOUSES)if(!replacesLegacySite(coastStaticStage,'coast-rural-house',d))
  put(kind,d,x,Math.PI+yaw,shape('rural-'+kind,()=>buildCoastRuralHouse(kind)));
 for(const item of coastStaticStage.staticProps){
  const bounds=staticBuildings[item.prefab];if(!bounds)continue;
  const p=sample(item.roadDistance),y=coastBeachHeight(item.lateral,p.position.y,p.right.y,item.roadDistance)+item.heightOffset;
  put(item.id,item.roadDistance,item.lateral,Math.PI+item.yaw,bounds,item.scale,y);
 }
 const index=new CoastTreeClearance(footprints);bySeed.set(seed,index);return index;
}
