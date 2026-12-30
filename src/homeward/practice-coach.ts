import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {axleSupport,playerHalf} from '../player-footprint';
import {Kit,type Label} from './kit';
import {model} from './world';
import {streetAtlas} from './tiles';
import {duration,interval,team,walk,type practiceTrip} from './practice-trip';
import type {schoolDrive} from './town-drive';
import type {Drive} from './drive';
import {practicePoint,drop} from './practice-road';
import {point,sample} from './route';
import {origin,stop} from './town-road';

const orange=0xf6832f,cream=0xffedc6,teal=0x164c54,dark=0x1e2e36;
type Trip=ReturnType<typeof practiceTrip>;

// The existing player rig is +Z forward, +X left. The cabin is sprung,
// the wheels and the contact patches remain on the road frame.
export function teamCoach(){
 const coach=new T.Group(),body=new T.Group();
 coach.add(body);coach.name='海風少棒';
 const shell=new T.MeshStandardMaterial({color:orange,roughness:.39,metalness:.14});
 const ivory=new T.MeshStandardMaterial({color:cream,roughness:.46});
 const glass=new T.MeshStandardMaterial({color:0x397481,roughness:.24,opacity:.36,transparent:true,depthWrite:false});
 const rear=new T.MeshStandardMaterial({color:0xba1c12,emissive:0xff230c,emissiveIntensity:.04});
 const front=new T.MeshStandardMaterial({color:cream,emissive:0xffedc6,emissiveIntensity:.38});
 function box(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
  const mesh=new T.Mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z);body.add(mesh);return mesh;
 }
 const {x:width,z:length}=playerHalf,axle=axleSupport();
 box(shell,0,.97,0,width*2,1.11,length*2,.13);
 box(ivory,0,2.68,0,2.14,.36,6.45,.145);
 box(glass,0,2,0,2.09,1.07,6.34,.12);
 const signs:Label[]=[];
 body.add(model(root=>{
  const k=new Kit(root.write,undefined,0,a=>signs.push(a));
  k.box(0x485659,0,1.53,0,2.07,.055,6.29);
  for(const side of [-1,1]){
   for(const z of [-3.08,-1.85,-.59,.67,1.94,3.08])k.box(dark,side*1.03,2,z,.067,1.09,.101);
   k.box(teal,side*1.077,1.23,0,.018,.24,6.28);
   k.box(cream,side*1.078,1.405,0,.018,.069,6.22);
   k.box(dark,side*1.057,2.5,0,.022,.08,6.26);
   k.box(cream,side*.83,2.345,-3.169,.31,.27,.04);
   k.box(orange,side*.81,2.68,-3.186,.28,.094,.06);
   k.box(teal,side*.838,.91,-3.232,.27,.72,.068);
   k.box(0xffbd53,side*.838,1.114,-3.279,.203,.127,.06);
   k.box(0xfff7d4,side*.838,.7,-3.279,.2,.092,.052);
   k.box(dark,side*1.16,2.37,2.81,.29,.05,.067);
   k.box(dark,side*1.3,2.2,2.81,.14,.39,.2);
   for(const z of [-axle,axle])k.orb(dark,side*1.056,.47,z,.069,1.08,1.13);
   box(rear,side*.838,.921,-3.272,.217,.215,.09,.048);
   box(front,side*.794,.929,3.245,.325,.22,.075,.035);
  }
  for(const y of [1.5,2.5])k.box(dark,0,y,-3.16,1.98,.071,.07);
  k.box(dark,0,2,-3.16,.052,1,.06);
  k.box(teal,0,1.23,-3.251,2.08,.24,.018);
  k.box(cream,0,1.405,-3.25,2.04,.069,.022);
  k.box(dark,0,.463,-3.194,2.16,.19,.21);
  k.box(0xdde1da,0,.556,-3.251,2.12,.076,.124);
  for(let j=0;j<4;j++)k.box(0x924522,0,1.06-j*.055,-3.254,1.28,.022,.023);
  k.sign('海風少棒',teal,0,1.255,-3.27,1.15,.29,Math.PI);
  k.sign('SUN 009',0x234244,0,.724,-3.28,.54,.178,Math.PI);
  k.box(0xede1c9,0,2.889,-.58,1.46,.14,1.66);
  for(let i=0;i<7;i++)k.box(0x879598,0,2.963,-1.13+.18*i,1.12,.02,.08);
  k.box(0xffde92,0,2.805,1.85,1.44,.13,.79);
  for(const z of [-2.47,-1.32,-.17,1.02]){
   for(const x of [-.62,.62])k.box(0x335158,x,1.705,z,.67,.43,.18);
  }
  k.box(dark,.57,1.78,1.91,.63,.53,.21);
  k.orb(0x2d3137,.57,2.099,2.24,.38,.42,.38);
 }));
 body.add(streetAtlas(signs,false)(signs));
 box(rear,0,2.604,-3.222,.76,.068,.061);
 const door=box(new T.MeshLambertMaterial({color:dark}),-1.081,1.14,1.15,.036,1.15,1.04);
 const riders=Array.from({length:team},(_,i)=>{
  const head=model(k=>{
   k.orb(0x333540,0,0,0,.335,.353,.32);
   k.orb(i===2?orange:teal,0,.123,0,.371,.25,.39);
   k.box(cream,0,.041,0,.36,.053,.33);
  });
  head.position.set([-.63,0,.63][i%3],1.96+.06*(i%2),-2.19+1.15*Math.floor(i/3));
  body.add(head);return head;
 });
 const pivots:T.Group[]=[];
 for(const z of [-axle,axle])for(const side of [-1,1]){
  const pivot=new T.Group(),tire=model(k=>{
   for(const [color,diameter,w] of [[0x20262c,.894,.329],[0xc6bda6,.557,.334],[0x465256,.343,.349]]){
    k.shape(1,color,0,0,0,diameter,w,diameter,0,0,Math.PI/2);
   }
   k.box(cream,side*.178,0,0,.023,.251,.056);
  });
  pivot.position.set(.927*side,.447,z);pivot.add(tire);coach.add(pivot);pivots.push(pivot);
 }
 let spin=0,steer=0;
 const motion={
  advance(ds:number,axis:number,dt:number,_a:number,_b:number,lock:number){
   spin=(spin+ds*(1-lock)/.447)%(2*Math.PI);
   steer+=(-.43*axis-steer)*(1-Math.exp(-12*dt));
  },
  render(){for(const p of pivots){p.rotation.y=p.position.z>0?steer:0;p.children[0].rotation.x=spin;}},
  reset(){spin=steer=0;},
 };
 Object.assign(coach.userData,{wheelPivots:pivots,motion,collisionHalf:playerHalf,optionBLights:{front,rear},
  viewAnchors:{1:{z:-11.3,y:6.05},2:{z:1.29,y:2.16},4:{z:2.55,y:2.1}},
  brakeLights:{set(on:boolean){rear.emissiveIntensity=on?2.45:.04;}},
  applyChassisMotion(y:number,pitch:number){body.position.y=y;body.rotation.x=pitch;},
 });
 document.documentElement.dataset.playerCar='Seabreeze-Team-09';
 return {coach,show(count:number,leaving:number,open:boolean){
  riders.forEach((r,i)=>r.visible=i>=leaving&&i<count);door.position.z=open?.04:1.15;
 }};
}

// A single instance batch for the nine children. Same numbered places in
// the waiting line, in the coach and on the path to the dugout.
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
  const {phase,riders,seconds}=trip.read(),open=trip.dwelling();
  const leaving=phase==='unloading'?Math.ceil(seconds/interval):0;
  bus.show(leaving?team:riders,leaving,open);
  const school=phase==='pickup'||phase==='boarding';
  for(const mesh of meshes){mesh.count=0;mesh.visible=school||phase==='unloading'||phase==='arrived';}
  if(!meshes[0].visible)return;
  door.set(-1.1,.02,1.155).applyQuaternion(bus.coach.quaternion).add(bus.coach.position);
  for(let i=0;i<team;i++){
   const f=T.MathUtils.clamp((seconds-i*interval)/walk,0,1);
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
  eye.lerp(point(d.s-10.48,d.m.lateral+4.45,3.13),f);
  aim.lerp(point(d.s+1.7,d.m.lateral,1.1),f);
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
