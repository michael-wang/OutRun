import * as T from 'three';
import {shuttle} from '../player-footprint';
import {Kit} from './kit';
import type {teamCoach} from './family-wagon';
import {duration,interval,team,walk,type practiceTrip} from './practice-trip';
import type {schoolDrive} from './town-drive';
import type {Drive} from './drive';
import {practicePoint,drop} from './practice-road';
import {point,sample} from './route';
import {origin,stop} from './town-road';

const orange=0xf6832f,cream=0xffedc6,teal=0x164c54;
type Trip=ReturnType<typeof practiceTrip>;

// Share a single instance batch between the school and the dugout.
export function ballTeam(scene:T.Scene,trip:Trip,bus:ReturnType<typeof teamCoach>){
 const parts:number[][]=[];
 for(let i=0;i<team;i++){
  const k=new Kit(v=>parts.push(v)),cap=i===2?orange:teal;
  k.box(cream,0,.812,0,.42,.596,.33);
  k.box(teal,0,.629,0,.441,.08,.343);
  k.orb(0xc48b67,0,1.247,0,.34,.366,.345);
  k.orb(cap,0,1.383,0,.403,.239,.403);k.box(cap,0,1.325,.17,.38,.048,.274);
  k.box(0xb06432,0,.876,-.186,.346,.376,.184);
  for(const side of [-1,1]){
   k.box(cream,side*.102,.478,0,.167,.289,.199);
   k.box(teal,side*.102,.221,0,.119,.262,.134);
   k.box(0xfdecd0,side*.102,.078,.036,.161,.151,.272);
   k.box(cap,side*.227,.955,0,.133,.233,.224);
   k.box(0xd99d74,side*.231,.758,.049,.113,.213,.139);
  }
 }
 const material=new T.MeshLambertMaterial();
 const meshes=[new T.InstancedMesh(new T.BoxGeometry(),material,parts.length),
  new T.InstancedMesh(new T.IcosahedronGeometry(.53,1),material,2*team)];
 const n=parts.length/team,matrices=parts.map(p=>{
  return new T.Matrix4().makeScale(p[5],p[6],p[7]).setPosition(p[2],p[3],p[4]);
 });
 for(const mesh of meshes){
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;scene.add(mesh);
 }
 const tint=parts.map(p=>new T.Color(p[1]));
 const door=new T.Vector3(),pos=new T.Vector3(),matrix=new T.Matrix4(),out=new T.Matrix4();
 return ()=>{
  const {phase,riders,seconds}=trip.read(),time=trip.walkingTime();
  const slide=trip.dwelling()?T.MathUtils.smoothstep(Math.min(seconds,duration-seconds),0,interval):0;
  const leaving=phase==='unloading'?Math.max(0,Math.ceil(time/interval)):0;
  bus.show(leaving?team:riders,leaving,slide);
  const school=phase==='pickup'||phase==='boarding';
  for(const mesh of meshes){mesh.count=0;mesh.visible=school||phase==='unloading'||phase==='arrived';}
  if(!meshes[0].visible)return;
  door.set(-shuttle.halfX-.02,.02,shuttle.doorZ).applyQuaternion(bus.coach.quaternion).add(bus.coach.position);
  for(let i=0;i<team;i++){
   const f=T.MathUtils.clamp((time-i*interval)/walk,0,1);
   if(school?f>=1:f<=0)continue;
   const at=school?point(stop-3+i*1.16,11.25,.09):practicePoint(drop-3+i*1.25,9.4+i%2*1.4);
   if(!school)at.y+=.16;
   pos.lerpVectors(at,door,school?f:1-f);
   if(f>0&&f<1)pos.y+=.084*Math.abs(Math.sin(f*14));
   const h=school?sample(stop).h:origin.h-Math.PI/2;
   matrix.makeRotationY(-h+(school?-1.2:1.05)).setPosition(pos);
   for(let j=0;j<n;j++){
    const index=i*n+j,mesh=meshes[parts[index][0]===2?1:0],slot=mesh.count++;
    mesh.setColorAt(slot,tint[index]);mesh.setMatrixAt(slot,out.multiplyMatrices(matrix,matrices[index]));
   }
  }
  for(const mesh of meshes){
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 };
}

// Only move the chase camera while the doors are open at a standstill.
// Ease back before departure. At the last stop look across the coach to
// the infield, keeping the door and the children in the same shot.
export function stopView(d:Drive,branch:ReturnType<typeof schoolDrive>,eye:T.Vector3,aim:T.Vector3){
 const trip=branch.trip!;
 if(!trip.dwelling()&&!trip.finished)return;
 const {phase,seconds}=trip.read();
 if(phase==='boarding'){
  const f=T.MathUtils.smoothstep(Math.min(seconds,duration-seconds),0,1.48);
  eye.lerp(point(d.s-7.6,d.m.lateral+5.8,2.55),f);
  aim.lerp(point(d.s+.95,d.m.lateral+.55,1.01),f);
 }else if(phase==='unloading'||phase==='arrived'){
  const {t,x}=branch.streetCar!;
  const f=T.MathUtils.smoothstep(seconds,0,5.4),angle=f*2.17,range=12+8*f;
  const from=practicePoint(t-range*Math.cos(angle),x-range*Math.sin(angle));
  const to=practicePoint(t+10*Math.cos(angle),x+10*Math.sin(angle));
  from.y+=4.4+12*f;to.y+=1.1;
  const blend=T.MathUtils.smoothstep(seconds,0,1.53);
  eye.lerp(from,blend);aim.lerp(to,blend);
 }
}
