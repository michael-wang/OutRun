import * as THREE from 'three';
import {kentingHero} from './assets/kenting-hero-kit';
import {coastBeachHeight} from './scenery-cross-section';

type Sample=(d:number)=>{position:THREE.Vector3;right:THREE.Vector3};

const footingMaterial=new THREE.MeshStandardMaterial({color:0x81766a,roughness:.91});

/** Reuse the beach gallery, masonry, lantern and roof at the surveyed harbour footing. */
export function addWorkingHarbourLighthouse(root:THREE.Group,sample:Sample,station:number,lateral:number){
 const road=sample(station);
 const ground=(d:number,x:number)=>{
  const r=sample(d);
  return coastBeachHeight(x,r.position.y,r.right.y,d);
 };
 const baseY=ground(station,lateral);
 const base=road.position.clone().addScaledVector(road.right,lateral).setY(baseY);
 const model=kentingHero('gallery-lighthouse');
 model.name='working-harbour-gallery-lighthouse';
 model.position.copy(base);
 model.rotation.y=-Math.atan2(-road.right.z,-road.right.x);
 root.add(model);

 // A small stone foundation joins the reused mesh to its rocky shoulder.
 // Sample the full footprint after the same terrain shaping used by the road.
 const radius=3.12;
 let lowest=baseY;
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12;
  lowest=Math.min(lowest,ground(station+radius*Math.cos(a),lateral+radius*Math.sin(a)));
 }
 const footingTop=baseY+.12,footingBottom=lowest-.55;
 const footing=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius+.14,footingTop-footingBottom,16),footingMaterial);
 footing.name='working-harbour-lighthouse-footing';
 footing.position.copy(base).setY((footingTop+footingBottom)/2);
 root.add(footing);

 return {station,lateral,base:base.toArray(),top:baseY+model.geometry.boundingBox!.max.y,
  footingTop,footingBottom,footprintGroundMin:lowest};
}
