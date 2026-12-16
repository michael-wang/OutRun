import {Group,MathUtils,Vector3} from 'three'
import {CHEER_END} from '../../passenger-cheer.ts'
import {preparePlayerCarPresentation as fit} from './fit.js'
import {markCoastShadowCaster} from '../../coast-shadow-layers.ts'
import {DEFAULT_CAR_COLOR,CAR_PAINT_PRESETS,readCarColor} from '../../car-appearance.ts'

export function install(car,signal,stage){
 return fit(car,signal,null,null,parts=>connect(stage,parts))
}

// Reuse only the initial arm lift. R6g stores sampled vertex positions rather
// than an armature. Measure displacement once to isolate the moving forearm,
// including the bangle, from the dress, face and hair. Rotate normals too.
function passengerWave(){
 const arm=[]
 let bend=0
 return {
  frame:931,
  at(t){
   const lift=MathUtils.smoothstep(t,0,.55)*(1-MathUtils.smoothstep(t,1.07,CHEER_END))
   this.frame=931+24*lift
   bend=MathUtils.smoothstep(lift,.55,1)*(.49+.19*Math.sin((t-.55)*Math.PI*6))
   return this
  },
  apply(x,n,poses,frames){
   if(!arm.length){
    const up=poses[frames.indexOf(955)],rest=poses[0]
    for(let i=0;i<x.length;i+=3){
     const raised=(up[i+1]-rest[i+1])*.00005
     if(raised>.06)arm.push([i,MathUtils.smoothstep(raised,.06,.19)])
    }
   }
   for(const [i,w] of arm){
    const c=Math.cos(w*bend),s=Math.sin(w*bend)
    const dx=x[i]-.64,dy=x[i+1]-.88,nx=n[i],ny=n[i+1]
    x[i]=.64+c*dx+s*dy;x[i+1]=.88-s*dx+c*dy
    n[i]=c*nx+s*ny;n[i+1]=-s*nx+c*ny
   }
  }
 }
}

function connect(stage,{car,cabin,shell,hub,crew,loaded,transfer,signal}){
 const data=car.userData
 const panel=shell.children.find(o=>o.material?.name.startsWith('01 |'))
 const tail=shell.children.find(o=>o.material===data.optionBLights.rear)
 if(!panel||!tail||!crew?.state.tailored||!crew.state.driver||!crew.state.sea)throw Error('Incomplete Swallow 62')
 const {motion,paintController,exhaustOutlets}=data
 const seat=new Group(),frame=new Group()
 const outlets=[-1,1].map(side=>{
  const outlet=new Group()
  outlet.position.set(side*.568,.323,-2.41)
  return outlet
 })
 signal.addEventListener('abort',()=>{
  seat.removeFromParent()
  car.remove(...outlets)
  data.exhaustOutlets=exhaustOutlets
  data.paintController=paintController
 },{once:true})

 // Use the chassis' existing heave/pitch compensation for both hands and
 // the steering wheel. The old passengers stay hidden in the original cabin.
 seat.name='swallow-cabin'
 seat.matrixAutoUpdate=false
 seat.matrix=cabin.matrix
 frame.quaternion.copy(shell.quaternion)
 seat.add(frame)
 frame.add(crew.scene,hub)
 car.add(seat,...outlets)
 data.exhaustOutlets=outlets
 if(stage==='coast')car.traverseVisible(o=>{
  if(o.isMesh&&o.castShadow)markCoastShadowCaster(o,'dynamic','player')
 })

 // Preserve the reviewed garnet finish when switching back from a custom colour.
 const paint=panel.material
 const garnet={color:paint.color.clone(),metalness:paint.metalness,roughness:paint.roughness}
 data.paintController={
  inspect:paintController.inspect,
  set(color){
   const swatch=CAR_PAINT_PRESETS[color]
   if(!swatch)return
   paintController.set(color)
   const target=panel.material
   if(color===DEFAULT_CAR_COLOR){
    target.color.copy(garnet.color)
    target.metalness=garnet.metalness
    target.roughness=garnet.roughness
   }else{
    target.color.set(swatch.hex)
    target.metalness=swatch.metalness
    target.roughness=swatch.roughness
   }
  }
 }
 data.paintController.set(readCarColor())

 const sun=car.parent.children.find(o=>o.isDirectionalLight)
 const direction=new Vector3(0,1,0),ambient=new Vector3(),weather={rain:0,wet:0}
 function lighting(){
  if(sun)direction.subVectors(sun.position,sun.target.position).normalize()
  crew.updateLight(direction,null,weather,ambient)
  // The Wild Ridge gallery may clone the lamp for its tunnel shader.
  tail.material.emissiveIntensity=data.optionBLights.rear.emissiveIntensity
 }
 lighting()
 // Physics can tick several times per image. Integrate wheel travel at the
 // original rate and skin the people once per rendered frame, including retries.
 let time=0,distance=0,steer=0,impulse=0,speed=0,frames=0,peak=0,cheer=-1
 const wave=passengerWave()
 let action
 const {advance,reset,render}=motion
 motion.advance=(ds,input,dt,right,launch,brake)=>{
  // Coast and City expose left-positive lateral motion. Wild Ridge and
  // Homeward supply a right-positive steering axis directly.
  const turn=stage==='canyon'?input:-input
  advance(ds,turn,dt,right,launch,brake)
  if(dt<=0)return
  distance+=Math.abs(ds)
  time+=dt
  steer=turn
  impulse+=(stage==='coast'?(right??0):turn*14)*dt
  // A pass can happen partway through a batch of simulation steps.
  if(cheer>=0){
   cheer+=dt
   if(cheer>=CHEER_END)motion.cancelHeroine()
  }
 }
 motion.onRivalPass=()=>{
  if(action==='victory')return
  action='wave'
  cheer=0
  return 'wave'
 }
 motion.heroineAction=name=>{
  if(name!=='victory')return false
  action=name
  cheer=0
  return true
 }
 motion.occupants=()=>({wind:crew.state.breeze,turn:crew.state.steer,phase:crew.state.clock,
  pitch:crew.state.pitch,sway:crew.state.lean,cheer:'wave',cheerTime:cheer,heroineAction:action})
 motion.cancelHeroine=()=>{
  action=undefined
  cheer=-1
  crew.state.salute=null
 }
 motion.reset=()=>{
  reset()
  time=distance=steer=impulse=speed=frames=peak=0
  motion.cancelHeroine()
  crew.reset()
  hub.quaternion.copy(crew.wheel.quaternion)
 }
 motion.render=()=>{
  render()
  if(time>0){
   const v=distance/time
   if(cheer>=0)crew.state.salute=wave.at(cheer)
   crew.update(time,v,steer,(v-speed)/time,impulse/time,0,0)
   hub.quaternion.copy(crew.wheel.quaternion)
   speed=v
   time=distance=impulse=0
   peak=Math.max(peak,Math.abs(crew.state.steer))
   frames++
  }
  lighting()
 }
 motion.reset()
 return ()=>({stage,model:crew.state.model,level:crew.state.level,loaded,transfer,frames,peak,
  angle:crew.state.steer*.98,actor:crew.state,cabin:cabin.visible,collision:data.collisionHalf,
  paint:panel.material.color.getHexString(),brake:tail.material.emissiveIntensity})
}
