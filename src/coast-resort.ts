import * as THREE from 'three';
import {coastVisibleBarrierStyle,coastBarrierStyle,coastBarrierStoneAt,coastBarrierRockAt,coastBarrierClearance} from './coast-layout';
import {coastBeachHeight} from './scenery-cross-section';
import type {createTrack} from './track';

/** Single instanced batch per roadside kit; no per-piece materials. */
export function addCoastResort(scene:THREE.Scene,sample:ReturnType<typeof createTrack>['sample'],halfAt:(d:number)=>number,start:number,end:number){
 const matrices:{block:THREE.Matrix4[];rail:THREE.Matrix4[];rock:THREE.Matrix4[];fence:THREE.Matrix4[]}={block:[],rail:[],rock:[],fence:[]},dummy=new THREE.Object3D();
 function part(kind:keyof typeof matrices,d:number,side:-1|1,y:number,sx:number,sy:number,sz:number,roll=0,rockOffset?:number){
  const p=sample(d),x=side*(halfAt(d)+(kind==='rock'?(rockOffset??coastBarrierRockAt(d).offset):coastBarrierClearance(d,side)));
  dummy.position.copy(p.position).addScaledVector(p.right,x);
  dummy.position.y=coastBeachHeight(x,p.position.y,p.right.y,d)+y;
  dummy.rotation.set(0,Math.atan2(p.tangent.x,p.tangent.z)+roll,0);dummy.scale.set(sx,sy,sz);
  if((kind==='rail'||kind==='fence')&&sz>3){
   // Long beams must follow the actual sloped verge, not staircase as
   // horizontal 12m cantilevers. Keep posts upright and collision unchanged.
   const end=(at:number)=>{const q=sample(at),offset=side*(halfAt(at)+coastBarrierClearance(at,side));
    const v=q.position.clone().addScaledVector(q.right,offset);v.y=coastBeachHeight(offset,q.position.y,q.right.y,at)+y;return v;};
   const a=end(d-sz/2),b=end(d+sz/2),delta=b.clone().sub(a);
   dummy.position.copy(a).add(b).multiplyScalar(.5);
   dummy.rotation.set(-Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),Math.atan2(delta.x,delta.z),0,'YXZ');
   dummy.scale.z=delta.length();
  }
  dummy.updateMatrix();matrices[kind].push(dummy.matrix.clone());
 }
 for(let d=Math.ceil(start/12)*12;d<end;d+=12){
  for(const side of [-1,1] as const){
   const style=coastVisibleBarrierStyle(d,side);if(style==='opening'||style==='none'||style==='rock')continue;
   if(style==='farm-fence'){
    // One weathered rail on short timber stakes. Follow the same safe
    // lateral boundary without repeating the highway's double beam.
    for(const offset of [-4,0,4]){
     part('fence',d+offset,side,.46,.105,.135,4.08);
     const h=.62+.072*Math.sin((d+offset)*.301)-.028*Math.sin((d+offset)*.818);
     part('fence',d+offset-2,side,h*.46,.138,h,.172,Math.sin(d*.14+offset)*.20);
    }
   }else if(style==='block'||style==='stone-post'){
    const stone=coastBarrierStoneAt(d,side);
    part('block',stone.d,side,stone.height/2,.56,stone.height,stone.length);
    // Link seaward stones with a low continuous beam. No more invisible
    // wall between isolated bollards; keep ocean visible over the railing.
    if(side===-1&&style==='block')part('rail',d,side,.51,.15,.15,12.15);
   }else{
    // Slightly overlapping 12m modules close the old 1.2m visual gaps.
    for(const y of [.42,.70])part('rail',d,side,y,.12,.10,12.15);
    for(const offset of [-5,0,5])part('rail',d+offset,side,.36,.13,.72,.13);
   }
  }
 }
 // Sea-side natural rock clusters: one low-poly instanced draw batch, but
 // only where coastal scenery permits them; 33m irregular cadence, NOT rails.
 for(let d=Math.ceil(start/33)*33;d<end;d+=33){
  if(coastBarrierStyle(d,-1)!=='rock')continue;
  const b=coastBarrierRockAt(d);
  part('rock',b.d,-1,b.height*.41,b.width,b.height,b.length,b.yaw,b.offset);
 }
 for(const kind of ['block','rail','rock','fence'] as const){
  if(!matrices[kind].length)continue;
  const geo=kind==='rock'?new THREE.IcosahedronGeometry(1,1):new THREE.BoxGeometry(1,1,1);
  geo.name=kind==='rock'?'coast-ungarded-natural-rock':kind==='fence'?'coast-farm-timber-fence':'coast-'+kind;
  const mesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({
   color:kind==='block'?'#bbb6a5':kind==='rail'?'#8c9895':kind==='fence'?'#9b805d':'#858981',roughness:.95,
  }),matrices[kind].length);
  const shade=new THREE.Color();
  matrices[kind].forEach((m,i)=>{
   mesh.setMatrixAt(i,m);
   if(kind==='fence'){
    const grain=.78+.10*Math.sin(m.elements[12]*4.19+m.elements[14]*3.56)+(i%2?.13:.05);
    mesh.setColorAt(i,shade.setRGB(grain,grain*.94,grain*.83));
   }
  });
  mesh.userData.coastShadowGroup=kind==='rock'?'rocks':'barriers';scene.add(mesh);
 }
 const batches=Object.values(matrices);
 return {instances:batches.reduce((n,list)=>n+list.length,0),draws:batches.filter(list=>list.length).length};
}
