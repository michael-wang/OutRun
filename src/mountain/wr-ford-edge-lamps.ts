import * as T from 'three';
import { halfForSide, integration, map, point, sample, stationAtZ, worldYaw } from './canyon-road';
import { cedarGrassExtra } from './cedar-grass-shoulder';

export function fordEdgeLampSites(){
 if(!integration)return [];
 const start=stationAtZ(map.detour[0]),end=stationAtZ(map.detour[1]);
 const sites:{s:number;side:-1|1;lateral:number}[]=[];
 // Each matching pair marks the physical edge, NOT the vehicle-centre
 // clamp (which subtracts the half-width and increases it on rotation).
 for(let s=start+4;s<=end-4;){
  const road=sample(s);
  for(const side of [-1,1] as const){
   const half=halfForSide(road,side)+road.shoulder+cedarGrassExtra(road.z,side);
   sites.push({s,side,lateral:side*(half+.08)});
  }
  // Keep a stronger rhythm in the turns without extra markers on flats.
  s+=19-7*T.MathUtils.smoothstep(Math.abs(road.curve),.010,.050);
 }
 return sites;
}

/** Always-on amber work lights. Geometry only; neither collision nor scene
 * lighting changes. Only called as the Ford region is attached. */
export function mountFordEdgeLamps(host:T.Object3D,signal?:AbortSignal){
 signal?.throwIfAborted();
 const sites=fordEdgeLampSites();
 if(!sites.length)return 0;
 host.updateWorldMatrix(true,false);
 const inv=host.matrixWorld.clone().invert();
 const group=new T.Group();group.name='Ford | amber collision-edge lamps';
 const standGeo=new T.CylinderGeometry(.105,.19,1,6);
 const lensGeo=new T.CylinderGeometry(.48,.46,1,8);
 const standMat=new T.MeshBasicMaterial({fog:true});
 const lensMat=new T.MeshBasicMaterial({fog:true,toneMapped:false});
 const stands=new T.InstancedMesh(standGeo,standMat,sites.length*2);
 const lamps=new T.InstancedMesh(lensGeo,lensMat,sites.length*2);
 stands.name='Ford edge | weighted stand and reflective band';
 lamps.name='Ford edge | amber housing and luminous lens';
 const pose=new T.Object3D(),c=new T.Color();
 function shape(mesh:T.InstancedMesh,at:number,s:number,u:number,h:number,w:number,size:number,shade:number){
  const road=sample(s);
  pose.position.set(...point(s,u,h));pose.rotation.set(0,worldYaw(road.heading),0);
  pose.scale.set(w,size,w);pose.updateMatrix();
  mesh.setMatrixAt(at,pose.matrix.premultiply(inv));
  mesh.setColorAt(at,c.setHex(shade));
 }
 for(const [i,{s,lateral:u}] of sites.entries()){
  shape(stands,i*2,s,u,.17,1.7,.34,0x342924);
  shape(stands,i*2+1,s,u,.34,1.36,.12,0xffbd62);
  shape(lamps,i*2,s,u,.52,.55,.26,0xbd4e09);
  shape(lamps,i*2+1,s,u,.56,.565,.148,0xffcc53);
 }
 for(const mesh of [stands,lamps]){mesh.computeBoundingSphere();mesh.raycast=()=>{};}
 group.add(stands,lamps);host.add(group);
 signal?.addEventListener('abort',()=>{
  group.removeFromParent();
  stands.dispose();lamps.dispose();standGeo.dispose();lensGeo.dispose();standMat.dispose();lensMat.dispose();
 },{once:true});
 return sites.length;
}
