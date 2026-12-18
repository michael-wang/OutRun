import {touring,mandarin} from '../../touring.ts'
import payload from './payload.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {roadLights} from './glints.js'
import {solar} from './sunset.js'
export async function preparePlayerCarPresentation(car,signal,data){
  const start=performance.now()
  const {scene}=await new GLTFLoader().parseAsync(data,'')
  const geometries=new Set(),materials=new Set()
  scene.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material)}})
  function dispose(){
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())
    geometries.clear();materials.clear()
  }
  if(signal.aborted){dispose();return}
  function mismatch(cause){dispose();throw Error(cause)}
  const cabin=car.getObjectByName('stable-cabin'),makeup=car.userData.optionBLights
  const wheels=car.userData.wheelPivots
  const shell=car.getObjectByName('hero-classic-body-shell')
  const tireNodes=scene.children.filter(n=>n.name.startsWith('Wheel'))
  if(tireNodes.length!==4||!cabin||!shell||!makeup?.rear||!makeup?.front||!scene.children.some(o=>o.material?.name?.startsWith('07 |'))||!scene.children.some(o=>o.material?.name?.startsWith('01 |')))mismatch('Missing chassis reference')
  scene.rotation.y=Math.PI
  // Keep the animated hand anchors and steering assembly. Replace only the visual rim.
  const grip=car.getObjectByName('left-hand-drive-steering-wheel')
  const hub=scene.getObjectByName('Steering')
  const parts=[]
  const controllers=car.userData.optionBWheelControllers
  for(const wheel of tireNodes){
    const projected=wheel.position.clone().applyAxisAngle(new T.Vector3(0,1,0),Math.PI)
    if(touring){
      const ctl=controllers?.find(c=>c.pivot.position.x*projected.x>0&&c.pivot.position.z*projected.z>0)
      if(!ctl||Math.abs(projected.y-mandarin.wheelRadius)>.001)mismatch('Mandarin axle mismatch')
      parts.push({ctl,wheel,projected,delta:0})
      continue
    }
    const fixed=scene.children.find(o=>o.name===wheel.name.replace('Wheel','Upright'))
    const ctl=controllers?.find(c=>c.pivot.position.distanceTo(projected)<1e-5)
    if(!ctl||!fixed||fixed.position.distanceTo(wheel.position)>1e-5)mismatch('Axle reference mismatch')
    const geometry=prefix=>wheel.children.find(o=>o.material?.name?.startsWith(prefix))?.geometry??mismatch('Missing wheel surface')
    parts.push({ctl,fixed,wheel,delta:ctl.pivot.position.distanceTo(projected),tire:geometry('04 |'),rim:geometry('03 |'),spokes:geometry('19 |')})
  }
  if(!hub||!grip||new Set(parts.map(p=>p.ctl)).size!==4)mismatch('Missing rig')
  const test={model:(touring?payload.mandarin:payload.car).file.slice(0,-4),wheels:parts.map(({wheel,delta})=>({id:wheel.name,delta})),triangles:0,meshes:0,collision:car.userData.collisionHalf}
  // The running lamp retains a visible red disc in backlight. Only the local
  // review material gets this lift. The race still owns the braking signal.
  const rear=makeup.rear
  const visible=car.children.map(o=>[o,o.visible])
  const rearSource={onBeforeCompile:rear.onBeforeCompile,customProgramCacheKey:rear.customProgramCacheKey}
  const color=rear.color.clone(),emission=rear.emissive.clone(),power=rear.emissiveIntensity
  const wheelsBefore=[],old=grip.material
  let anchorOnly,review
  let rolledBack=false
  function rollback(){
    if(rolledBack)return
    rolledBack=true
    signal.removeEventListener('abort',rollback)
    delete car.userData.swallowLights
    for(const [o,v] of visible)o.visible=v
    for(const restore of wheelsBefore)restore()
    Object.assign(rear,rearSource);rear.color.copy(color);rear.emissive.copy(emission);rear.emissiveIntensity=power;rear.needsUpdate=true
    scene.removeFromParent();hub.removeFromParent();grip.material=old;anchorOnly?.dispose()
    for(const p of parts)p.fixed?.removeFromParent()
    dispose()
    if(review&&window.swallowReview===review){delete window.swallowReview;delete document.documentElement.dataset.playerCar}
  }
  signal.addEventListener('abort',rollback,{once:true})
  try{
    rear.emissive.setRGB(1.48,.029,.008)
    rear.color.setRGB(.26,.001,.008)
    solar(rear)
    const prepared=new Set(),lights=roadLights(car)
    // Local evaluation of a broad ground bounce on surfaces facing away from the sunset.
    // Let the course supply its normal sky program and wet-road lighting.
    function bounce(m,ruby){
      m.customProgramCacheKey=()=>ruby?'swallow-paint':'swallow-trim'
      m.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
          `vec3 roadNormal=inverseTransformDirection(normal,viewMatrix);
          vec3 bounceRay=reflect(-normalize(vViewPosition),normal);
          float gleam=pow(max(0.,dot(bounceRay,normalize(vec3(-.65,-.34,.76)))),7.);
          float lineLight=pow(max(0.,1.-abs(bounceRay.y+.35)),9.);
          ${ruby?`outgoingLight+=vec3(.065,.0015,.003)*(1.+roadNormal.y)+vec3(.15,.012,.005)*gleam+vec3(.112,.02,.015)*lineLight;`
            :`outgoingLight+=vec3(.09,.08,.065)+vec3(.73,.51,.32)*gleam+vec3(.38,.29,.18)*lineLight;`}
          #include <opaque_fragment>`)
        if(ruby)lights.apply(shader)
      }
    }
    scene.traverse(o=>{
      if(!o.isMesh)return
      test.triangles+=o.geometry.index.count/3;test.meshes++
      let m=o.material
      if(m.name.startsWith('14 |'))o.material=makeup.rear
      if(m.name.startsWith('11 |'))o.material=makeup.front
      if(!prepared.has(m)&&m.name.startsWith('01 |')){
        // Restore a warm orange under cool sky fill and shadowed chase lighting.
        if(touring){m.color.setRGB(.98,.187,.009);m.emissive.setRGB(.094,.035,.001)}
        else{m.metalness=.435;m.roughness=.20}
        bounce(m,true)
      }
      if(!prepared.has(m)&&m.name.startsWith('02 |')){m.metalness=.61;bounce(m,false)}
      if(!touring&&!prepared.has(m)&&m.name.startsWith('20 |')){
        // Let the rolled exhaust lips pick up the same horizon as the windscreen trim.
        m.emissive.setRGB(.085,.041,.014)
        bounce(m,false)
      }
      if(m.name.startsWith('17 |')){m.metalness=.16;m.emissive.setRGB(.24,.172,.085)}
      if(m.name.startsWith('15 |'))m.emissiveIntensity=1.45
      prepared.add(m)
      if(m.transparent){m.depthWrite=false;m.forceSinglePass=true}
      o.castShadow=!m.transparent;o.receiveShadow=!m.transparent
    })
    for(const o of car.children)o.visible=(o===cabin||wheels.includes(o))
    // Static brake uprights steer around the kingpin. Only the moving pieces go through
    // the original controller's roll, braking slip and high-speed spoke blur.
    // The shared wheel controller owns the rotor, ghosts and marker. Keep its pre-fit
    // state so its geometry can be re-uploaded even after setVisuals releases GPU data.
    for(const {ctl,fixed,wheel,tire,rim,spokes,projected} of parts){
      if(touring){
        const original=ctl.pivot.position.clone()
        ctl.pivot.position.copy(projected)
        const restore=ctl.fitSteelWheel(wheel,mandarin.wheelRadius)
        wheelsBefore.push(()=>{restore();ctl.pivot.position.copy(original)})
        continue
      }
      ctl.pivot.traverse(o=>{
        if(!o.isMesh)return
        const {geometry,material}=o
        const savedColor=material.color.clone(),q=o.quaternion.clone(),scale=o.scale.clone()
        const {metalness,roughness}=material
        wheelsBefore.push(()=>{o.geometry=geometry;o.quaternion.copy(q);o.scale.copy(scale);material.color.copy(savedColor)
          if(metalness!==undefined){material.metalness=metalness;material.roughness=roughness}})
      })
      ctl.setVisuals({tire:tire.rotateY(Math.PI),rim:rim.rotateY(Math.PI),spokes:spokes.rotateY(Math.PI),color:'#e1b485',metalness:.61})
      scene.remove(wheel)
      fixed.position.setScalar(0);fixed.rotation.y=Math.PI
      ctl.pivot.add(fixed)
    }
    anchorOnly=old.clone()
    anchorOnly.visible=false
    grip.material=anchorOnly
    hub.position.setScalar(0)
    hub.rotation.set(0,Math.PI,0)
    hub.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.34))
    grip.add(hub)
    car.add(scene)
    document.documentElement.dataset.playerCar=test.model
    test.loadMs=performance.now()-start
    car.userData.swallowLights=lights.step
    review=()=>({...test,lights:lights.inspect(),brake:car.userData.brakeLights.inspect(),front:makeup.front.emissiveIntensity,
      motion:controllers.map(c=>c.inspect()),axleOnly:parts.every(p=>p.fixed?p.fixed.parent===p.ctl.pivot:p.wheel.parent?.parent===p.ctl.pivot),
      wheelAngle:grip.rotation.z,passenger:cabin.getObjectByName('passenger').visible})
    window.swallowReview=review
    return lights
  }catch(error){rollback();throw error}
}
