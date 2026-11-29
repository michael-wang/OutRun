import * as T from 'three';
import {startCheckpointRace,type Clock,type Gate} from './arcade/race-rules.mjs';
import type {createTrack} from './track';
import './coast-arcade.css';

// Absolute track stations. The timing allowance includes the grid launch;
// the common City rules carry at most six seconds and award at most four.
export const COAST_GATES:readonly Gate[]=[
 {at:2820,seconds:65},{at:3670,seconds:25},{at:5000,seconds:38},
 {at:7000,seconds:50},{at:8950,seconds:48},{at:10150,seconds:32},
];
export type CoastClockSave={next:number;deadline:number;won:string[]};
export function coastClock(entry:number,start:number,elapsed=0,saved?:CoastClockSave):Clock{
 const clock=startCheckpointRace(COAST_GATES,Math.max(start,Math.min(entry,COAST_GATES.at(-1)!.at-.01)),start);
 clock.deadline+=elapsed;
 if(saved&&saved.next===clock.next&&Number.isFinite(saved.deadline)&&saved.deadline>=elapsed&&
  saved.deadline-elapsed<=COAST_GATES[clock.next].seconds+10.1&&Array.isArray(saved.won)&&saved.won.length<=2&&
  saved.won.every(id=>typeof id==='string')&&new Set(saved.won).size===saved.won.length){
  clock.deadline=saved.deadline;clock.won=new Set(saved.won);clock.awards=saved.won.length*2;
 }
 return clock;
}

export function coastalGateMarkers(scene:T.Scene,sample:ReturnType<typeof createTrack>['sample'],halfAt:(d:number)=>number){
 const flag=new T.BufferGeometry(),vertices=[0,0,0, 1.45,.48,0, 1.60,3.1,0, 1.60,3.1,0, .46,4.15,0, 0,4.05,0, 0,4.05,0, 0,0,0, 1.60,3.1,0];
 flag.setAttribute('position',new T.Float32BufferAttribute(vertices,3));flag.computeVertexNormals();
 const mastGeometry=new T.CylinderGeometry(.056,.095,6.5,6);
 const mastMaterial=new T.MeshBasicMaterial({color:0xe8d6b1});
 const swatches=[0xed8556,0x467c78].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
 const stripeGeometry=new T.PlaneGeometry(1.22,.21),stripeMaterial=new T.MeshBasicMaterial({color:0xffe6b0,side:T.DoubleSide});
 const groups=COAST_GATES.slice(0,-1).map(({at})=>{
  const p=sample(at),group=new T.Group();group.name='coastal-checkpoint';
  for(const side of [-1,1]){
   const post=new T.Group();post.position.copy(p.position).addScaledVector(p.right,side*(halfAt(at)+3.65));
   post.rotation.y=Math.atan2(-p.tangent.x,-p.tangent.z);
   const shaft=new T.Mesh(mastGeometry,mastMaterial);shaft.position.y=3.12;post.add(shaft);
   const vane=new T.Mesh(flag,swatches[side<0?0:1]);vane.scale.x=-side;vane.position.y=2.35;post.add(vane);
   for(const h of [4.27,4.72]){const stripe=new T.Mesh(stripeGeometry,stripeMaterial);stripe.position.set(-side*.75,h,.035);stripe.rotation.z=-side*.19;post.add(stripe);}
   group.add(post);
  }
  scene.add(group);group.visible=false;return {at,group};
 });
 return (distance:number)=>{for(const {at,group} of groups)group.visible=distance>=at-420&&distance<at+55;};
}
