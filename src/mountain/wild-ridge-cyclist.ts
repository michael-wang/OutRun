import {BoxGeometry,CylinderGeometry,Group,Mesh,MeshStandardMaterial,SphereGeometry,TorusGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TAU=2*Math.PI, RADIUS=.355, ARM=.164;
const HUB_Y=.49, HUB_Z=-.055;
const UP=new Vector3(0,1,0), delta=new Vector3(), mid=new Vector3();
const rod=new CylinderGeometry(1,1,1,7), cube=new BoxGeometry(), round=new SphereGeometry(.5,10,7);
const tireGeometry=new TorusGeometry(RADIUS-.028,.028,5,18).rotateY(Math.PI/2);
const wheelMetal=(()=>{
 const rim=new TorusGeometry(RADIUS-.055,.012,4,18).rotateY(Math.PI/2);
 const hub=new CylinderGeometry(.040,.040,.083,8).rotateZ(Math.PI/2);
 const spokes=Array.from({length:10},(_,i)=>{
  const a=i*TAU/10,r=.29;
  return new CylinderGeometry(.004,.004,r,4).rotateX(a).translate(0,r*.5*Math.cos(a),r*.5*Math.sin(a));
 });
 const geometry=mergeGeometries([rim,hub,...spokes])!;
 [rim,hub,...spokes].forEach(g=>g.dispose());return geometry;
})();
const clamp=(x:number,limit:number)=>Math.max(-limit,Math.min(limit,x));
export function cyclingPose(distance:number,speed:number,turn:number,grade:number,athlete:number){
 const wheel=(distance/RADIUS)%TAU;
 // Each rider uses a fixed effective gear, keeping loops continuous through
 // grade changes and out of sight. At 20–32 km/h this lands near 65–100 rpm.
 const gearing=5.0+(athlete%5)*.14;
 const phase=(distance/gearing*TAU+athlete*2.39996323)%TAU;
 const effort=Math.max(0,Math.min(1,grade*4+.24));
 return {wheel,phase,effort,lean:clamp(-Math.atan(speed*speed*turn/9.81),.16),steer:clamp(turn*1.28,.13)};
}

function lump(parent:Group,m:MeshStandardMaterial,x:number,y:number,z:number,w:number,h:number,l:number,sphere=true){
 const mesh=new Mesh(sphere?round:cube,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,l);parent.add(mesh);return mesh;
}

function link(mesh:Mesh,a:Vector3,b:Vector3,r:number){
 delta.subVectors(b,a);
 mid.copy(a).lerp(b,.5);mesh.position.copy(mid);
 mesh.scale.set(r,delta.length(),r);mesh.quaternion.setFromUnitVectors(UP,delta.normalize());
}

function batchStatic(group:Group){
 const batches=new Map<MeshStandardMaterial,Mesh[]>();
 for(const child of group.children){
  if(!(child instanceof Mesh))continue;
  const m=child.material as MeshStandardMaterial;
  if(!batches.has(m))batches.set(m,[]);
  batches.get(m)!.push(child);
 }
 for(const [m,parts] of batches){
  if(parts.length<2)continue;
  const source=parts.map(p=>{p.updateMatrix();return p.geometry.clone().applyMatrix4(p.matrix);});
  group.remove(...parts);group.add(new Mesh(mergeGeometries(source)!,m));
  source.forEach(g=>g.dispose());
 }
}
function buildJoint(parent:Group,m:MeshStandardMaterial){
 const part=new Mesh(rod,m);parent.add(part);return part;
}

export function createCyclistRig(group:Group, paint:MeshStandardMaterial,jacket:MeshStandardMaterial,athlete:number){
 const mat=(c:number,roughness=.88)=>new MeshStandardMaterial({color:c,roughness,alphaHash:true});
 const jersey=jacket.clone(), framePaint=paint.clone();
 jersey.alphaHash=framePaint.alphaHash=true;
 const skin=mat([0xba805d,0xd49c71,0x99664c,0xe0ac86][athlete%4]), lycra=mat(0x1b2330), sole=mat(0x202228);
 const metal=mat(0x838891,.55), rubber=mat(0x192026), cap=mat(0xe4e2d5,.55), glass=mat(0x303e4d,.46);
 const reflector=mat(0xad331e,.56);reflector.emissive.setHex(0x753115);reflector.emissiveIntensity=.45;
 const materials=[jersey,framePaint,skin,lycra,sole,metal,rubber,cap,glass,reflector];
 // Separate static materials from the articulated meshes; child 0 of the
 // vehicle remains a single hideable road rig for the existing crash rig.
 const chassis=new Group(), roll=new Group(), fork=new Group(), front=new Group(), back=new Group();
 group.add(roll);roll.add(chassis,fork,back);fork.add(front);
 chassis.name='Cyclist bicycle frame';roll.name='Cyclist balance';back.name='Cyclist rear wheel';front.name='Cyclist front wheel';
 back.position.set(0,RADIUS,-.66);fork.position.set(0,.93,.43);front.position.set(0,RADIUS-.93,.66-.43);
 for(const wheel of [front,back])wheel.add(new Mesh(tireGeometry,rubber),new Mesh(wheelMetal,metal));
 const makeTube=(parent:Group,m:MeshStandardMaterial,r:number,a:number[],b:number[])=>{
  link(buildJoint(parent,m),new Vector3(...a),new Vector3(...b),r);
 };
 const chain=[0,HUB_Y,HUB_Z], seat=[0,1.09,-.28], head=[0,.93,.43];
 for(const [a,b,r] of [
  [[0,RADIUS,-.66],chain,.024],[[0,RADIUS,-.66],seat,.023],
  [chain,seat,.036],[seat,head,.029],[chain,head,.034],
 ] as const)makeTube(chassis,framePaint,r,[...a],[...b]);
 makeTube(fork,metal,.032,[0,.11,-.015],[0,RADIUS-.93,.23]);
 makeTube(fork,metal,.026,[-.235,.18,.047],[.235,.18,.047]);
 lump(chassis,sole,0,1.126,-.285,.16,.062,.235,false);
 lump(chassis,reflector,0,1.083,-.438,.10,.066,.034,false);
 lump(chassis,sole,0,.72,.074,.087,.173,.081);
 const body=new Group();body.name='Cyclist rider torso';body.rotation.order='YXZ';roll.add(body);
 lump(body,lycra,0,.025,-.019,.256,.164,.213);
 lump(body,jersey,0,.219,-.011,.346,.399,.252);
 lump(body,lycra,0,.206,-.128,.155,.20,.036);
 const helmet=lump(body,cap,0,.505,.055,.263,.216,.307);helmet.rotation.x=.14;
 lump(body,skin,0,.452,.132,.17,.117,.139);
 lump(body,glass,0,.473,.202,.163,.061,.040,false);
 const ends=[-1,1].map(sign=>{
  const shoe=lump(roll,sole,sign*.166,0,0,.095,.065,.185);shoe.name='Cyclist pedal contact '+sign;
  const pedal=lump(roll,metal,sign*.166,0,0,.093,.026,.094,false);
  const bounds={sign,shoe,pedal,crank:buildJoint(roll,metal), thigh:buildJoint(roll,lycra),
   shin:buildJoint(roll,skin), upper:buildJoint(roll,jersey),fore:buildJoint(roll,skin),
   hand:lump(roll,sole,0,0,0,.071,.058,.085), hip:new Vector3(), knee:new Vector3(), foot:new Vector3(),
   shoulder:new Vector3(),elbow:new Vector3(),wrist:new Vector3(),direction:new Vector3(),bend:new Vector3(),crankBase:new Vector3(sign*.101,HUB_Y,HUB_Z)};
  return bounds;
 });
 for(const g of [chassis,fork,body])batchStatic(g);
 function apply(distance:number,speed:number,turn:number,grade:number,opacity:number){
  for(const m of materials)m.opacity=opacity;
  const p=cyclingPose(distance,speed,turn,grade,athlete), a=p.phase;
  back.rotation.x=p.wheel;front.rotation.x=p.wheel;fork.rotation.y=p.steer;
  roll.rotation.z=p.lean+.023*Math.sin(a)*(1+p.effort*.58);
  body.position.set(.018*Math.sin(a),1.159+.014*Math.cos(2*a),-.258+.018*p.effort);
  body.rotation.set(.41+.20*p.effort+.027*Math.sin(a),.033*Math.sin(a),-.041*Math.sin(a));
  body.updateMatrix();fork.updateMatrix();
  for(const e of ends){
   const t=a+(e.sign===1?0:Math.PI);
   e.foot.set(e.sign*.162,HUB_Y+ARM*Math.cos(t),HUB_Z+ARM*Math.sin(t));
   e.pedal.position.copy(e.foot);
   e.shoe.position.copy(e.foot);e.shoe.position.y+=.043;e.shoe.position.z+=.044;
   e.shoe.rotation.x=.15*Math.sin(t-.34);
   link(e.crank,e.crankBase,e.foot,.018);
   e.hip.set(e.sign*.10,.018,-.002).applyMatrix4(body.matrix);
   e.direction.subVectors(e.foot,e.hip);
   const distance=e.direction.length();e.direction.multiplyScalar(1/Math.max(distance,.001));
   // Two-link knee fit: choose the forward solution of the sagittal
   // plane so the feet never float away from the pedals at full extension.
   e.bend.set(0,-e.direction.z,e.direction.y);
   if(e.bend.z<0)e.bend.negate();
   e.bend.normalize();
   const kneeOffset=Math.sqrt(Math.max(0,.437**2-(distance*.5)**2));
   e.knee.copy(e.hip).lerp(e.foot,.5).addScaledVector(e.bend,kneeOffset);
   e.knee.x+=e.sign*.018;
   link(e.thigh,e.hip,e.knee,.067);link(e.shin,e.knee,e.foot,.045);
   e.wrist.set(e.sign*.215,.174,.052).applyMatrix4(fork.matrix);
   e.hand.position.copy(e.wrist);
   e.shoulder.set(e.sign*.131,.321,.015).applyMatrix4(body.matrix);
   e.elbow.copy(e.shoulder).lerp(e.wrist,.47);
   e.elbow.y-=.080;e.elbow.x+=e.sign*.044;e.elbow.z-=.045;
   link(e.upper,e.shoulder,e.elbow,.053);link(e.fore,e.elbow,e.wrist,.038);
  }
 }
 apply(0,6,0,0,1);
 return {apply};
}

/** Collision launch follows the actual road grade separately. Transfer speed
 * from the first frame, not from a smoothstep starting at zero velocity. */
export function cyclistCrashFlight(age:number,riderSpeed:number,closingSpeed:number){
 const t=Math.max(0,age),v=Math.max(0,closingSpeed);
 const dragTime=.45+Math.min(.29,v*.005);
 const launchSpeed=riderSpeed+Math.min(72,.94*v);
 return {
  forward:launchSpeed*dragTime*(-Math.expm1(-t/dragTime)),
  side:.19+(2.22+Math.min(.94,v*.015))*(-Math.expm1(-t/.41)),
  height:Math.max(.33,1.46+(5.1+Math.min(1.43,v*.035))*t-7.0*t*t),
 };
}
