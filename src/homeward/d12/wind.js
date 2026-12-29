import {performanceRig} from './gesture.js'
import {driverArms} from './driver-arms.js'
import {Vector3,Quaternion,MathUtils} from 'three'
const rad=Math.PI/180,{sin,cos,exp,abs}=Math
const cap=(x,max=1)=>MathUtils.clamp(x,-max,max)
const ease=(x,a,b)=>MathUtils.smoothstep(x,a,b)
const zones=[0,0,1,1,2,2,2,3,3,4,4]
const gains=[1.12,.66,1.08,.69,.95,.58,.88,1.04,.66,1.08,.79]
const blink=(t,start)=>ease(t-start,0,.059)*(1-ease(t-start,.083,.198))
function spring(){
 return {x:0,v:0,step(dt,target,w,damping=.72){
  this.v+=dt*w*(w*(target-this.x)-2*damping*this.v)
  this.x+=dt*this.v
 }}
}
const group=n=>Array.from({length:n},spring)
function torso(b,a){
 const spine=b[a+'spine'],chest=b[a+'chest'],rest=chest.position.clone()
 return (breath,pitch,lean)=>{
  spine.rotation.set(.31*pitch*rad,0,.31*lean*rad)
  chest.position.copy(rest);chest.position.y+=breath*.00145
  chest.rotation.set((.69*pitch+.22*breath)*rad,0,.69*lean*rad)
 }
}
// Retain the passenger's authored elbow and forearm while the rib cage moves.
function armSolver(b,a){
 const spine=b[a+'spine'],chest=b[a+'chest'],rest=chest.position.clone()
 const move=torso(b,a)
 const q=new Quaternion(),iq=new Quaternion(),d=new Vector3(),r=new Quaternion()
 const elbow=new Vector3(),toward=new Vector3(),sh=new Vector3(),qArm=new Quaternion()
 const limbs=['L','R'].map(side=>{
  const arm=b[a+'arm_'+side],fore=b[a+'fore_'+side],shoulder=arm.position.clone().add(arm.parent.position)
  const arm0=arm.quaternion.clone(),fore0=fore.quaternion.clone(),p0=fore.position.clone()
  return {
   restore(){arm.quaternion.copy(arm0);fore.quaternion.copy(fore0);fore.position.copy(p0)},
   follow(){
    arm0.copy(arm.quaternion);fore0.copy(fore.quaternion);p0.copy(fore.position)
    elbow.copy(p0).applyQuaternion(arm0).add(shoulder)
    sh.copy(shoulder).applyQuaternion(q).add(d)
    toward.copy(elbow).sub(sh)
    const span=toward.length();r.setFromUnitVectors(elbow.sub(shoulder).normalize(),toward.normalize());toward.multiplyScalar(span)
    arm.quaternion.copy(iq).multiply(r).multiply(arm0)
    qArm.copy(arm0).invert().multiply(r.invert())
    fore.position.copy(toward).applyQuaternion(qArm)
    fore.quaternion.copy(qArm).multiply(arm0).multiply(fore0)
   }
  }
 })
 return {restore(){for(const l of limbs)l.restore()},follow(breath,pitch,lean){
  move(breath,pitch,lean)
  q.copy(spine.quaternion).multiply(chest.quaternion);iq.copy(q).invert()
  d.copy(chest.position).applyQuaternion(spine.quaternion).sub(rest)
  for(const l of limbs)l.follow()
 }}
}
export function rig(pair,mixer,control,state,wheel,touring){
 const b=Object.fromEntries(pair.skeleton.bones.map(b=>[b.name,b]))
 const act=performanceRig(b,pair,state)
 const driver=torso(b,'D_'),arms=driverArms(b,pair.skeleton,wheel,touring),P=armSolver(b,'P_')
 const roots=group(5),tips=group(5),waves=group(11),sways=group(11),tails=group(2),ear=group(2)
 const pressure=spring(),side=spring(),pitch=spring(),gaze=spring(),buffet=spring()
 const springs=[pressure,side,pitch,gaze,buffet,...roots,...tips,...waves,...sways,...tails,...ear]
 let t=0,air=0,turn=0,nextD=3.22,nextP=2.06,seed=287
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 let glance=5.15,length=2.8,look=14
 function sub(h,v,steer,long,lat,slip,ahead){
  t+=h
  const speed=v*3.6,load=speed*speed/(speed*speed+166**2)*1.31
  turn+=(cap(steer)-turn)*(1-exp(-h/.16))
  pressure.step(h,load,10.8,.8)
  side.step(h,cap(lat/21),11,.79)
  pitch.step(h,cap(-long/(long<0?25:18)),12,.82)
  gaze.step(h,cap(.42*turn+.74*cap(ahead*220))*ease(v,1,13),9.8,.91)
  const a=Math.max(0,pressure.x)
  air+=h*(.46+.0073*speed)
  const wave=sin(air*3.27+.69*sin(air*1.41)),eddy=sin(air*5.31-.53*cos(air*2.08))
  const gust=(.2*wave+.105*eddy+.074*sin(air*1.9))*(.32+.68*a)
  const cross=cap(-.58*side.x+slip*1.7+.51*sin(air*2.78)+.25*eddy+.18*sin(air*1.19))
  buffet.step(h,cross*a,16,.69)
  for(let i=0;i<5;i++){
   const ripple=sin(air*4.47-i*1.09+.57*wave)
   const wind=a*(1+gust+.19*ripple+.068*sin(air*7.2+.83*i))
   roots[i].step(h,(i===0||i===4?25:27)*wind,17+i*.7,.72)
   tips[i].step(h,roots[i].x*.81+4.5*a*eddy,14+i,.65)
  }
  for(let i=0;i<11;i++){
   const f=i*.199-1,wind=roots[zones[i]].x/23
   const ripple=sin(air*(4.9+.29*(i%3))-1.35*i+.82*wave)
   const flick=sin(air*7.54-i*1.28+.91*eddy)
   waves[i].step(h,gains[i]*(29*wind+a*(13*ripple+8*flick)),15+(i%4)*2.1,.57)
   sways[i].step(h,(f*19+10*ripple+5*wave)*a+buffet.x*15,14+(i%3)*2,.63)
  }
  for(let i=0;i<2;i++){
   tails[i].step(h,a*(7*sin(air*4.3+i*1.1)+4*wave)+buffet.x*10,14+i*2,.61)
   ear[i].step(h,-10*side.x+4*sin(air*2.17+i)*a,13+i,.46)
  }
  if(t>nextD+.24)nextD=t+2.6+rand()*4.6
  if(t>nextP+.24)nextP=t+2.25+rand()*4.3
  if(t>glance+length){
   glance=t+6+rand()*10;length=2.1+rand()*2.05;look=rand()>.34?10+rand()*11:-12-rand()*7
  }
 }
 function apply(sceneTime=-1,portTime=-1,visit=null){
  b.P_clav_R.quaternion.identity();b.P_hand_R.quaternion.identity()
  P.restore()
  control.time=1+turn;mixer.update(0)
  const a=Math.max(0,pressure.x),c=buffet.x,g=side.x,u=pitch.x
  const rot=(name,x,y,z)=>b[name].rotation.set(x*rad,y*rad,z*rad,'YXZ')
  const breathD=sin(t*1.48+.2*sin(t*.58)),breathP=sin(t*1.73+.37*sin(t*.42))
  const l=t-glance
  const glanceAt=o=>look*ease(l+o,0,.84)*(1-ease(l+o,length-.99,length))
  const mix=visit?.blend||0
  const view=glanceAt(0)*(1-mix)+(visit?.view||0)*mix
  const sight=glanceAt(.16)*(1-mix)+(visit?.sight||0)*mix
  const up=(visit?.pitch||0)*mix
  state.visit=visit?.id||'';state.rise=up
  const lead=-gaze.x*10+.52*sin(t*.83)
  const tilt=sin(.84*t+.47*sin(t*1.7)),dip=sin(1.58*t+.31*sin(t*1.2))
  driver(breathD,u*1.37,1.26*g)
  arms(turn)
  P.follow(breathP,u*2.22,2.41*g-.026*view)
  rot('D_neck',u*1.03,lead*.34,-.5*g)
  rot('D_head',u*.62+.43*dip,lead*.66,-1.43*g+.41*tilt)
  rot('P_neck',up*.33+1.44*u,-view*.36,-.7*g)
  rot('P_head',up*.67+1.61*u+1.27*dip+.077*abs(view)+a*.54,-view*.64+1.9*tilt,-1.06*g+.119*view+.83*tilt)
  const bd=blink(t,nextD),bp=blink(t,nextP)
  pair.morphTargetInfluences[0]=bd;pair.morphTargetInfluences[1]=bp
  for(let i=0;i<2;i++){
   const s=i?'R':'L',f=i?1:-1
   rot('D_eye_'+s,-.28*dip*(1-bd),cap(lead*.21+(gaze.x-turn)*.92,2.25)*(1-bd),0)
   rot('P_eye_'+s,.35*tilt*(1-bp),cap(-.14*sight-.46*(sight-view),2.38)*(1-bp),0)
   rot('P_ear_'+s,-9*a+6*u+2*a*sin(air*4.13+i),0,ear[i].x)
   rot('P_ribbon_'+s,-a*(3.5+1.9*sin(air*4.64+i)),2*c,cap(tails[i].x+4*f*a,17))
   rot('P_silk_'+s,a*(.91+.52*sin(air*3.36+i)),0,0)
  }
  for(let i=0;i<5;i++){
   const out=i/2-1
   rot('P_lock'+i,-cap(roots[i].x,40),a*2*sin(air*2.88-i),out*(11+6*a)*a+c*15+4.5*a*sin(air*4.05-i))
   rot('P_tip'+i,-cap(tips[i].x,31),2*c,8*a*out+11*c)
   if(i<3){
    rot('D_lock'+i,-roots[i].x*.28,0,2*c+a*(i-1)*1.8)
    rot('D_tip'+i,-tips[i].x*.56,3*c,5*c+2*a*sin(air*6.1-i))
   }
  }
  for(let i=0;i<11;i++){
   rot('P_wave'+i,-MathUtils.clamp(waves[i].x,0,58),cap(sways[i].x*.34,9),cap(sways[i].x,38))
  }
  state.steer=turn;state.clock=t;state.breeze=a;state.cross=c;state.pitch=u;state.lean=g
  state.look=view;state.lead=lead;state.blinkD=bd;state.blinkP=bp;state.wave=b.P_wave0.rotation.x/-rad
  act(sceneTime,portTime)
 }
 function reset(){
  t=air=turn=0;nextD=3.22;nextP=2.06;seed=287;glance=5.15;length=2.8;look=14
  for(const s of springs)s.v=s.x=0
  state.kph=0;apply()
 }
 reset()
 function update(dt,v,steer=0,long=0,lat=0,slip=0,ahead=0,still=false,sceneTime=-1,portTime=-1,visit=null){
  if(dt<=0)return
  const slice=Math.min(.1,dt),n=Math.ceil(slice*120)
  if(still){turn+=(cap(steer)-turn)*(1-exp(-slice/.16))}
  else for(let i=0;i<n;i++)sub(slice/n,v,steer,long,lat,slip,ahead)
  state.kph=v*3.6;apply(sceneTime,portTime,visit)
 }
 return {reset,update,b}
}
