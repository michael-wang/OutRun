import {playerHalf} from '../player-footprint';
import {h3Pile,h3PileRing,h3LaneRock,h3LaneRockRing,map,obstacles,point} from './canyon-road';

type Obstacle=(typeof obstacles)[number];
type XZ=readonly [number,number];
const cedarSlabs=new WeakMap<import('three').Object3D,import('three').Mesh>();
export const bindCedarLaneRock=(world:import('three').Object3D,mesh:import('three').Mesh)=>cedarSlabs.set(world,mesh);
export const cedarLaneRockMesh=(world:import('three').Object3D)=>cedarSlabs.get(world);
const restingOffset={x:0,y:0,z:0} as const;

// The loose Cedar slab (not the hillside pile or riverbed monoliths).
// Integrate a short skidding reaction; the mesh, warning and swept footprint
// all translate by this same vector. A restart creates a fresh slide state.
export const CEDAR_ROCK_SKID_TIME=.62;
export const createCedarRockSlide=()=>({age:-1,travel:0,strength:0,offset:restingOffset as {x:number;y:number;z:number}});
type CedarRockSlide=ReturnType<typeof createCedarRockSlide>;
export const cedarRockRetention=(overlap:number)=>.84-.16*overlap;
export function bumpCedarRock(slide:CedarRockSlide,speed:number,overlap:number){
 if(slide.age>=0)return false;
 slide.age=0;
 slide.strength=Math.min(1,Math.max(.12,speed/65))*(.55+.45*overlap);
 return true;
}
export function stepCedarRock(slide:CedarRockSlide,dt:number){
 if(slide.age<0||slide.age>=CEDAR_ROCK_SKID_TIME)return;
 slide.age=Math.min(CEDAR_ROCK_SKID_TIME,slide.age+dt);
 slide.travel=1-(1-slide.age/CEDAR_ROCK_SKID_TIME)**3;
 const t=slide.travel*slide.strength;
 if(rest&&settled)slide.offset={x:(settled[0]-rest[0])*t,y:(settled[1]-rest[1])*t,z:(settled[2]-rest[2])*t};
}
const rest=h3LaneRock&&point(h3LaneRock.at,h3LaneRock.u);
const settled=h3LaneRock&&point(h3LaneRock.at+2.35,h3LaneRock.u-2.35);
export const cedarRockOffset=(slide:CedarRockSlide)=>slide.offset;
export const usesFordFootprint=(o:Obstacle)=>o===h3Pile || o===h3LaneRock || 'contact' in o&&o.contact==='footprint';

// The widest ring is the Blender silhouette for each of the three stones.
// Use actual world X/Z, not a road-aligned box spanning all three stones.
function footprints(o:Obstacle):XZ[][]{
 if(o===h3Pile||o===h3LaneRock)return [(o===h3Pile?h3PileRing:h3LaneRockRing).map(([s,u])=>{const [x,,z]=point(o.at+s,o.u+u);return [x,z] as const;})];
 return map.fordBoulderPieces.map(([ds,du,rs,ru],i)=>Array.from({length:7},(_,j)=>{
  const a=o.z+i+j*Math.PI*2/7;
  const [x,,z]=point(o.at+(ds+rs*Math.cos(a))*o.span,o.u+(du+ru*Math.sin(a))*o.width);
  return [x,z] as const;
 }));
}
const foot=new Map(obstacles.filter(usesFordFootprint).map(o=>[o,footprints(o)]));

// Continuous SAT: clip the translation of the car's oriented plan-view
// rectangle against the polygon's axes and the two chassis axes.
function sweep(p:readonly XZ[],x0:number,z0:number,x1:number,z1:number,c:number,s:number){
 let enter=0,exit=1;
 for(let j=-2;j<p.length;j++){
  const a=p[j],b=p[(j+1)%p.length];
  const nx=j===-2?c:j===-1?s:b[1]-a[1],nz=j===-2?-s:j===-1?c:a[0]-b[0];
  let lo=Infinity,hi=-Infinity;
  for(const [x,z] of p){const v=nx*x+nz*z;lo=Math.min(lo,v);hi=Math.max(hi,v);}
  const r=playerHalf.x*Math.abs(nx*c-nz*s)+playerHalf.z*Math.abs(nx*s+nz*c);
  lo-=r;hi+=r;
  const from=x0*nx+z0*nz,d=(x1-x0)*nx+(z1-z0)*nz;
  if(Math.abs(d)<1e-8){if(from<lo||from>hi)return;continue;}
  const t=(lo-from)/d,u=(hi-from)/d;
  enter=Math.max(enter,Math.min(t,u));exit=Math.min(exit,Math.max(t,u));
  if(enter>exit)return;
 }
 return enter;
}

export function fordFootprintHit(o:Obstacle,from:number,left:number,to:number,right:number,yaw:number,
 fromOffset?:{x:number;z:number},toOffset=fromOffset){
 if(to<o.at-o.span*.5-3||from>o.at+o.span*.5+3+(toOffset?3:0))return;
 const shapes=foot.get(o);
 if(!shapes)return;
 const [x0,,z0]=point(from,left),[x1,,z1]=point(to,right);
 const c=Math.cos(yaw),s=Math.sin(yaw);
 let first:number|undefined;
 for(const p of shapes){
  const t=sweep(p,x0-(fromOffset?.x??0),z0-(fromOffset?.z??0),
   x1-(toOffset?.x??0),z1-(toOffset?.z??0),c,s);
  if(t!==undefined)first=Math.min(first??1,t);
 }
 return first;
}
