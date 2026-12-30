import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clean} from './actor.js'
import {driverArms} from './driver-arms.js'
import {portraitFromBytes} from './driver.js'
import {clothing} from './light.js'
import {fetchModel} from './load.js'

// The road skin also contains the roadster's upholstery. Its rigid faces
// belong to Cockpit. Keep only the driver, with the original bind poses.
function driverOnly(pair){
 const g=pair.geometry,index=g.index.array
 const cockpit=pair.skeleton.bones.findIndex(b=>b.name==='Cockpit')
 const skin=g.getAttribute('skinIndex'),weights=g.getAttribute('skinWeight')
 if(cockpit<0||!skin)throw Error('Missing R8 cockpit')
 let count=0
 for(let i=0;i<index.length;i+=3){
  const v=index[i]
  if(skin.getX(v)===cockpit&&weights.getX(v)>0)continue
  index[count++]=index[i];index[count++]=index[i+1];index[count++]=index[i+2]
 }
 g.setDrawRange(0,count)
 pair.boundingSphere=new T.Sphere(new T.Vector3(-.41,.96,.27),1.1)
 pair.material.forceSinglePass=true
}

export async function coachDriver(body,rim,signal){
 const [road,face]=await Promise.all([fetchModel('road',signal),fetchModel('driver',signal)])
 const {scene}=await new GLTFLoader().parseAsync(road.data,'')
 try{
  signal.throwIfAborted()
  const pair=scene.getObjectByName('Pair')
  driverOnly(pair)
  const bones=Object.fromEntries(pair.skeleton.bones.map(b=>[b.name,b]))
  const cloth=clothing(pair.material),{obj,lamp}=portraitFromBytes(face.data)
  bones.D_head.add(obj)
  const arms=driverArms(bones,pair.skeleton,bones.Steering,true)
  // Seat the driver by matching the R8 steering hub and the wagon rim.
  // R8 faces -Z. Solve the grip in its native space before the half turn.
  const scale=rim.geometry.parameters.radius/.204
  scene.rotation.y=Math.PI
  scene.scale.setScalar(scale)
  scene.position.copy(rim.position).sub(new T.Vector3(.41,1.065,.075).multiplyScalar(scale))
  const axis=new T.Vector3(0,Math.sin(.34),Math.cos(.34))
  const dark=new T.Vector3(),morph=obj.morphTargetInfluences
  const smooth=T.MathUtils.smoothstep
  body.add(scene)
  signal.addEventListener('abort',()=>clean(scene),{once:true})
  return {
   steer(turn){
    bones.Steering.quaternion.setFromAxisAngle(axis,-turn*.98)
    rim.rotation.z=turn*.98
    arms(turn)
   },
   pose(t,nod,reply){
    const blink=smooth(t%4.73,2.6,2.66)-smooth(t%4.73,2.69,2.8)
    const yaw=-.98*nod+.15*rim.rotation.z
    const pitch=-.19*nod-.12*reply+.013*Math.sin(2.1*t)
    bones.D_neck.rotation.set(.34*pitch,.35*yaw,0)
    bones.D_head.rotation.set(.66*pitch,.65*yaw,.03*nod,'YXZ')
    morph[0]=blink;morph[1]=Math.max(reply,nod)*(1-blink)
    morph[2]=nod*(1-blink);morph[3]=reply*.6
   },
   light(sun,look,sky){
    cloth(sun,look,sky,dark);lamp(sun,look,sky,dark)
   }
  }
 }catch(error){clean(scene);throw error}
}
