import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {finishSupporters,type ExtraSpectator,type Frame} from '../arcade/finish-supporters';

export const CITY_PLAZA={
 pavementAt:56,roadEnd:68,stopRailAt:72,farWallAt:139,minWidth:32,
} as const;
const cheers=[0xfb6457,0xf8bc55,0x438c8c,0x5caad1,0xad609c,0xeee0a5];
const chest=[0xf4806f,0x3ba3a3,0xeaac46,0xc67bb2,0x718cc2,0xeecea1,0xc85f55];
export const CITY_PLAZA_SPECTATORS:readonly ExtraSpectator[]=[
 ...[-1,1].flatMap(side=>[9,23,42,58,78,98].flatMap((at,i)=>[
  {at:at+side*.88,x:side*(14.6+(i%3)*.58),role:'fan' as const,facing:side*.23},
  {at:at+2.68,x:side*(15.4+(i%2)*.61),role:'fan' as const,facing:side*-.10},
  {at:at+4.40,x:side*(17.0+(i%2)*.38),role:'fan' as const,facing:side*.52},
 ])),
 ...[-1,1].flatMap(side=>[83,90,97,104,112].map((at,i)=>({at,x:side*(4.1+i*1.34),role:'fan' as const,facing:side*1.54})))
];
export function cityFinishPlaza(scene:T.Scene,finish:number,sample:(d:number)=>Frame,edge:(d:number,side:number)=>number){
 const showCrowd=finishSupporters(scene,finish,sample,{
  spectator:(at,side,i)=>side*(edge(at,side)+2.9+(i%3===0?.68:0)),
  rail:(at,side)=>side*(edge(at,side)+1.80),
  // Native walk is .24 high. The plaza pavers skirt the walk and meet it flush.
  ground:(_x,frame)=>frame.position.y+.24,
  shirts:chest,prefix:'city',extras:CITY_PLAZA_SPECTATORS,
 });
 const root=new T.Group(),frame=sample(finish);root.name='city-finish-festival-plaza';
 root.position.copy(frame.position);root.rotation.y=Math.atan2(frame.tangent.x,frame.tangent.z);
 scene.add(root);
 const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.5,1,6);
 const ball=new T.IcosahedronGeometry(.5,1),shape=new T.BufferGeometry();
 ball.setIndex(Array.from({length:ball.getAttribute('position').count},(_,i)=>i));
 shape.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,-1,0],3));
 shape.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));
 shape.setIndex([0,2,1]);
 const parts:T.BufferGeometry[]=[],tmp=new T.Object3D(),color=new T.Color();
 const emit=(g:T.BufferGeometry,tint:number)=>{
  tmp.updateMatrix();const p=g.clone().deleteAttribute('uv').applyMatrix4(tmp.matrix);
  const a=new Float32Array(p.getAttribute('position').count*3);color.setHex(tint);
  for(let i=0;i<a.length;i+=3)color.toArray(a,i);
  p.setAttribute('color',new T.BufferAttribute(a,3));parts.push(p);
 };
 const place=(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,tint:number,rx=0,ry=0,rz=0)=>{
  tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);emit(g,tint);
 };
 const block=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,ry=0,rz=0)=>
  place(box,x,y,z,w,h,d,tint,0,ry,rz);
 const a=new T.Vector3(),b=new T.Vector3(),delta=new T.Vector3(),up=new T.Vector3(0,1,0);
 const rod=(A:number[],B:number[],width:number,tint:number)=>{
  a.fromArray(A);b.fromArray(B);const len=delta.subVectors(b,a).length();
  tmp.position.copy(a).lerp(b,.5);tmp.quaternion.setFromUnitVectors(up,delta.multiplyScalar(1/Math.max(.001,len)));
  tmp.scale.set(width,len,width);emit(pole,tint);
 };
 // Warm large stone pavers, recessed joints and a coloured inlay surrounding the paved arrival.
 const stones=[0xc5b698,0xb6a991,0xc9bca6,0xcab894,0xbdb3a3,0xd4c4a5];
 for(let z=6;z<143;z+=4)for(let x=-32;x<=32;x+=4){
  if(z<69&&Math.abs(x)<16)continue;
  const k=Math.abs((x*71+z*13+(Math.abs(x+3)*33)%17)%stones.length);
  block(x,.178,z,3.945,.124,3.945,stones[k]);
 }
 for(const side of [-1,1]){
  for(const z of [16,34,52,70,88,106,124]){
   block(33.7*side,.71,z,1.34,1.43,17.45,0xa49c88);
   block(33.7*side,1.48,z,1.54,.13,17.58,0xdcccb0);
   block(32.22*side,.44,z,1.60,.88,8.9,0xb09473);
   block(32.22*side,.89,z,1.68,.12,9.1,0x8f6556);
  }
  for(const z of [14,39,64,91,118]){
   const x=30.4*side;
   block(x,.44,z,3.95,.89,3.7,0xcaab86);
   rod([x,.65,z],[x,4.6,z],.25,0x73554a);
   for(const [u,y,v] of [[0,4.23,0],[-.8,3.48,-.2],[.85,3.75,.36]])
    place(ball,x+u,y,z+v,3.6,2.47,3.8,0x4c7b64);
  }
 }
 // A continuous low far wall closes the open-air forecourt, with two festive gate openings.
 for(const [x,w] of [[-29,9],[-13,14],[0,10],[13,14],[29,9]]){
  block(x,.80,139,w,1.60,1.55,0xa49c88);
  block(x,1.62,139,w+.15,.16,1.75,0xd9c5a3);
 }
 // Buffered barrier 22 m beyond the end of the automatic brake, with red/white barricade faces.
 for(let x=-8.9;x<=9;x+=1.97){
  block(x,.70,72,1.84,1.16,.42,0xe4dfcc);
  for(const u of [-.51,.17,.81])block(x+u,.73,71.777,.28,1.02,.025,0xd6574d,0,-.37);
 }
 for(const side of [-1,1]){
  const sign=side;
  for(const z of [21,38,58,86,106,123]){
   const x=sign*(z%3===1?24.2:23),roof=cheers[(z+3+sign)%cheers.length];
   for(const dz of [-2.7,2.7])for(const u of [-2.95,2.95])rod([x+u,.22,z+dz],[x+u,3.25,z+dz],.115,0xf3e7c9);
   block(x+1.4*sign,.80,z,3.4,1.17,4.7,0x975e4c);
   block(x+1.4*sign,1.41,z,3.75,.15,5.04,0xe2c4a4);
   for(let i=-3;i<=3;i++){
    const dz=i*.88;
    block(x-1.5,3.77,z+dz,3.4,.14,.859,i%2===0?roof:0xf3e0ad,0,.31);
    block(x+1.5,3.77,z+dz,3.4,.14,.859,i%2===0?roof:0xf3e0ad,0,-.31);
   }
   block(x,2.99,z-3.12,6.38,.45,.14,roof);
   block(x,2.99,z+3.12,6.38,.45,.14,roof);
  }
 }
 for(const z of [15,38,62,89,113]){
  for(const side of [-1,1])rod([side*19.6,.24,z],[side*19.6,8.85,z],.185,0x45575a);
  const pos=(x:number)=>[x,7.15+1.7*(x/19.6)**2,z+x*.067];
  for(let x=-18,i=0;x<19;x+=2.55,i++){
   const m=pos(x);
   rod(pos(x-1.26),pos(x+1.30),.055,0x6b5750);
   place(shape,m[0],m[1],m[2]-.06,1.69,.92,1,cheers[(i+z)%cheers.length],.27,.04,0);
  }
 }
 // The far focal point is an open bandstand instead of a building occupying the roadway.
 block(0,.60,122,20,1.14,8.6,0x68514b);
 block(0,.39,116.77,21,.55,1.75,0xae8a70);
 block(0,1.21,121.9,20.45,.17,8.92,0xe2b28f);
 for(const x of [-9.5,9.5]){
  rod([x,1.20,117.85],[x,7.48,117.85],.32,0x355563);
  rod([x,1.20,126.2],[x,6.38,126.2],.28,0x355563);
  for(let i=0;i<3;i++)block(x*.85,1.86+i*1.08,118.2,1.24,1.02,.98,0x293c49);
 }
 place(box,0,6.94,122,20.36,.26,9.41,0xc64a50,.13);
 block(0,7.46,117.52,19.95,1.04,.20,0xb84952);
 for(let i=0;i<13;i++)place(ball,-9.4+i*1.55,7.05,117.42,.33,.33,.33,cheers[i%cheers.length]);
 // The supports stay baked into the plaza. One wheel mesh and one instanced
 // cabin mesh keep the attraction moving without a draw call per gondola.
 const radius=12.2,cabinCount=12,wheelYaw=-Math.atan2(.33,.944);
 const cx=21.15,cy=14.3,cz=125;
 for(const side of [-1,1])
  rod([cx,cy,cz],[cx+side*5.8,.33,cz+side*4.2],.58,0x517980);
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const bake=()=>{
  const shapes=parts.splice(0),geometry=mergeGeometries(shapes)!;
  for(const p of shapes)p.dispose();
  return geometry;
 };
 root.add(new T.Mesh(bake(),material));
 const rim=(angle:number,r:number)=>[Math.cos(angle)*r,Math.sin(angle)*r,0];
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
  rod(rim(a,radius),rim(b,radius),.31,cheers[Math.floor(i/4)]);
  rod(rim(a,11.4),rim(b,11.4),.17,0xe5c18f);
  if(i%2===0)rod([0,0,0],rim(a,radius),.105,0x6f9b9b);
 }
 const wheelFrame=new T.Group();
 wheelFrame.position.set(cx,cy,cz);
 wheelFrame.rotation.y=wheelYaw;
 root.add(wheelFrame);
 const wheel=new T.Mesh(bake(),material);
 wheel.name='city-ferris-wheel-rim';
 wheelFrame.add(wheel);
 rod([0,0,0],[0,-1.32,0],.13,0x819aaa);
 block(0,-1.72,0,1.76,1.05,1.40,0xffffff);
 block(0,-.95,0,1.67,.48,1.32,0x354b51);
 block(0,-.66,0,1.85,.21,1.51,0xfff0d5);
 const cabins=new T.InstancedMesh(bake(),material,cabinCount);
 cabins.name='city-ferris-wheel-cabins';
 cabins.instanceMatrix.setUsage(T.DynamicDrawUsage);
 // The cabin instances orbit within the already distance-gated wheel frame.
 cabins.boundingSphere=new T.Sphere(new T.Vector3(),radius+3);
 wheelFrame.add(cabins);
 for(let i=0;i<cabinCount;i++)
  cabins.setColorAt(i,color.setHex(cheers[(i+1)%cheers.length]).lerp(new T.Color(0xffffff),.37));
 const poseCabins=(angle:number)=>{
  tmp.rotation.set(0,0,0);
  tmp.scale.set(1,1,1);
  for(let i=0;i<cabinCount;i++){
   const p=angle+i*2*Math.PI/cabinCount;
   tmp.position.set(Math.cos(p)*radius,Math.sin(p)*radius,0);
   tmp.updateMatrix();
   cabins.setMatrixAt(i,tmp.matrix);
  }
  cabins.instanceMatrix.needsUpdate=true;
 };
 poseCabins(0);
 for(const g of [box,pole,ball,shape])g.dispose();
 root.visible=false;
 return (distance:number,time:number)=>{
  root.visible=distance>=finish-600;
  if(root.visible){
   wheel.rotation.z=time*.14;
   poseCabins(wheel.rotation.z);
  }
  showCrowd(distance,time);
 };
}
