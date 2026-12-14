import {Vector3 as V,Quaternion as Q,Matrix4,MathUtils} from 'three'
const sm=MathUtils.smoothstep,pi=Math.PI,rad=pi/180
const windowed=(t,a,b,c,d)=>sm(t,a,b)*(1-sm(t,c,d))
export const duration=3.25
// Once per drive. Crossing outside the gate, pausing and reversing the throttle must
// never start a second take. A new Drive (including checkpoint retry) owns a new cue.
export function crossing(){
 let at=-1,used=false,seen=0,bridge=0,quay=-1,passed=false
 return {reset(s=0){at=-1;quay=-1;passed=s>21200;seen=0;used=s>16100;bridge=s>15970?16148:15970},
  step(dt,drive,v){
   const s=drive.s??0
   if(!used&&s>=bridge&&s<=bridge+132&&v>=10&&drive.cooldown<=0&&Math.abs(drive.m.rotation)<.12){
     used=true;at=0;seen++
   }else if(s>bridge+132)used=true
   if(at>=0){at+=dt;if(at>duration)at=-1}
   // A quiet acknowledgement after the last bend. No arm cue and no change to steering.
   if(!passed&&s>=21200&&s<21320&&v>=10&&drive.cooldown<=0&&Math.abs(drive.m.steering)<.23&&Math.abs(drive.m.rotation)<.06){
     passed=true;quay=0
   }else if(s>=21320)passed=true
   if(quay>=0){quay+=dt;if(quay>2.68)quay=-1}
   return at
  },
  count:()=>seen,quay:()=>quay}
}
// All transforms are relative to the cockpit. Build an orthonormal frame from two
// measured axes, never from an Euler interpolation between arm poses.
function frame(out,axis,second){
 const a=axis.clone().normalize(),c=new V().crossVectors(a,second).normalize(),b=new V().crossVectors(c,a)
 return out.setFromRotationMatrix(new Matrix4().makeBasis(a,b,c))
}
function local(node){
 const p=new V(),q=new Q()
 for(let n=node;n&&n.isBone;n=n.parent){p.applyQuaternion(n.quaternion).add(n.position);q.premultiply(n.quaternion)}
 return {p,q}
}
export function performanceRig(b,pair,state){
 const clav=b.P_clav_R,arm=b.P_arm_R,fore=b.P_fore_R,hand=b.P_hand_R
 const upper=fore.position.clone(),lower=hand.position.clone()
 const A=upper.length(),B=lower.length()
 const upperRest=frame(new Q(),upper,lower).invert(),lowerRest=frame(new Q(),lower,upper).invert()
 const nail=new V(-.0955,.0278,-.1025)
 const open=frame(new Q(),nail,new V(.26,.965,-.04)).invert()
 const align=(direction,dorsal)=>frame(new Q(),direction,dorsal).multiply(open)
 const raised=align(new V(-.803,.67,.417),new V(.60,.834,.12))
 const unfold=align(new V(-.5,.83,-.25),new V(.74,.44,-.51))
 const start=new V(.5325,.745,.24)
 const pupil=['R','L'].map(side=>{
   const bone=b['P_eye_'+side],rest=bone.position.clone()
   const centre=(side==='R'?new V(.4563,1.2604,.583):new V(.4064,1.2682,.5734)).sub(new V(.41,1.1659,.6245))
   return {bone,rest,centre,side}
 })
 const root=new V(.41,1.1659,.6245)
 function place(t,lift,brush){
   const q=local(b.P_head)
   const tip=new V(.550+.004*brush-.002*Math.sin(pi*brush),1.278+.018*Math.sin(pi*brush)-.012*brush,.581+.062*brush)
   tip.sub(root).applyQuaternion(q.q).add(q.p)
   const plane=raised.clone().slerp(align(new V(-.804,.605,.62),new V(.58,.84,.15)),brush)
   const back=sm(t,1.26,1.78)
   const wrist=tip.clone().sub(nail.clone().applyQuaternion(plane))
   const arc=Math.sin(pi*lift)
   wrist.lerpVectors(start,wrist,lift)
   wrist.z-=arc*(.074+.012*back)
   // Fold the forearm in just before the elbow crosses the door cap in both directions.
   wrist.x+=arc*(.048+.017*back)-.029*windowed(t,.41,.586,.658,.84)-.030*windowed(t,1.683,1.804,1.85,2.12)
   // On a sustained left turn inertia carries the shoulder toward the passenger door.
   wrist.x-=.018*sm(-state.lean,.18,.9)*(windowed(t,.42,.56,.665,.85)+windowed(t,1.66,1.775,1.85,2.12))
   wrist.y+=arc*(.012-.026*back)
   const palm=new Q().slerp(unfold,sm(lift,0,.52)).slerp(plane,sm(lift,.27,.98))
   const body=local(clav),shoulder=arm.position.clone().applyQuaternion(body.q).add(body.p)
   const axis=wrist.clone().sub(shoulder)
   const d=MathUtils.clamp(axis.length(),Math.abs(A-B)+.0002,A+B-.0002)
   axis.normalize()
   const off=(A*A-B*B+d*d)/(2*d)
   const preferred=new V(.6335,.784,.438).sub(shoulder).lerp(new V(.336,-.467,-.183),lift)
   preferred.addScaledVector(axis,-preferred.dot(axis)).normalize()
   const u=axis.clone().multiplyScalar(off).addScaledVector(preferred,Math.sqrt(Math.max(0,A*A-off*off)))
   const v=axis.multiplyScalar(d).sub(u)
   const flex=frame(new Q(),u,v).multiply(upperRest)
   const rot=new Q().setFromUnitVectors(upper.clone().normalize(),u.clone().normalize()).slerp(flex,.33)
   const bend=frame(new Q(),v,u).multiply(lowerRest)
   // Spread pronation into the forearm, without letting the bangle drift away.
   const twist=palm.clone().multiply(bend.clone().invert())
   const dir=v.clone().normalize()
   const projection=dir.clone().multiplyScalar(twist.x*dir.x+twist.y*dir.y+twist.z*dir.z)
   twist.set(projection.x,projection.y,projection.z,twist.w).normalize()
   bend.premultiply(new Q().slerp(twist,.57))
   const w=sm(lift,0,.16)
   arm.quaternion.slerp(body.q.invert().multiply(rot),w)
   fore.position.lerp(upper,w);fore.quaternion.slerp(rot.invert().multiply(bend),w)
   hand.quaternion.slerp(bend.invert().multiply(palm),w)
 }
 return function gesture(t,port){
   clav.quaternion.identity();hand.quaternion.identity()
   for(const p of pupil)p.bone.position.copy(p.rest)
   const weights=pair.morphTargetInfluences
   weights[2]=weights[3]=0
   state.sceneTime=t;state.lift=state.brush=state.smile=0
   state.portTime=port
   if(port>=0&&port<2.68){
    const u=windowed(port,0,.62,1.82,2.68)
    const turn=windowed(port,.12,.89,1.4,2.5)
    const reply=windowed(port,.91,1.32,1.45,1.99)
    const nod=windowed(port,1.03,1.28,1.34,1.66)
    const eyes=windowed(port,.04,.28,1.3,1.78)
    const blink=windowed(port,1.61,1.69,1.72,1.85)
    const aim=(bone,x,y,z)=>bone.quaternion.slerp(new Q().setFromEuler(bone.rotation.clone().set(x*rad,y*rad,z*rad,'YXZ')),u)
    aim(b.P_neck,-1.7*turn,12*turn,.7*turn)
    aim(b.P_head,1.4*turn,22*turn,-3.7*turn)
    weights[1]=weights[1]*(1-u)+blink
    for(const {bone,centre,side} of pupil){
      const angle=eyes*(1-weights[1])*(side==='R'?22.1:23.3)
      aim(bone,0,angle,0)
      const shift=new Q().setFromAxisAngle(new V(0,1,0),angle*u*rad)
      bone.position.sub(centre).applyQuaternion(shift).add(centre)
      bone.position.y+=(side==='R'?.00042:.0024)*eyes*u
      bone.position.z-=.00065*eyes*u
    }
    state.smile=weights[2]=.81*windowed(port,.28,1.21,1.86,2.68)
    state.blinkP=weights[1];state.look=MathUtils.lerp(state.look,-34*turn,u)
    b.D_head.rotation.y-=rad*4.3*reply
    b.D_head.rotation.x-=rad*3.4*nod
    b.D_head.rotation.z+=rad*1.6*reply
    return
   }
   if(t<0||t>=duration)return
   const focus=windowed(t,0,.42,2.62,3.25)
   const interest=windowed(t,.05,.95,2.23,3.19)
   const hold=windowed(t,.83,1.82,2.17,2.86)
   const glance=15*interest+15*hold
   const lift=1-Math.pow(1-windowed(t,.18,.96,1.37,2.32),1.58)
   const brush=sm(t,.88,1.46)
   const wind=windowed(t,.86,1.22,1.46,1.90)
   const smile=windowed(t,.44,1.63,2.27,3.23)
   const blink=windowed(t,.685,.76,.781,.91)
   weights[1]=weights[1]*(1-focus)+blink
   weights[2]=smile;weights[3]=wind
   const override=(bone,x,y,z)=>bone.quaternion.slerp(new Q().setFromEuler(bone.rotation.clone().set(x*rad,y*rad,z*rad,'YXZ')),focus)
   override(b.P_neck,-1.85*interest,-glance*.36,-.37*interest)
   override(b.P_head,2.4*interest+2.8*hold,-glance*.64,1.6*interest+2.4*wind)
   const eyes=-2.18*windowed(t,0,.19,2.04,2.5)+1.63*windowed(t,2.18,2.51,2.59,3.15)
   for(const side of ['R','L'])override(b['P_eye_'+side],(.58+.42*hold)*(1-weights[1]),eyes*(1-weights[1]),0)
   b.P_ear_R.rotation.z+=rad*(6*wind-5*windowed(t,1.31,1.66,1.75,2.16))
   b.P_lock4.rotation.x-=rad*12*wind
   b.P_tip4.rotation.x-=rad*11*windowed(t,.97,1.43,1.61,2)
   b.P_wave10.rotation.z+=rad*10*windowed(t,1.08,1.47,1.62,2.1)
   if(lift>0){
    clav.rotation.set(0,.08*lift,.048*lift)
    place(t,lift,brush)
   }
   state.look=MathUtils.lerp(state.look,glance,focus);state.blinkP=weights[1]
   state.lift=lift;state.brush=wind;state.smile=smile
 }
}
