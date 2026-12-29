import {attach} from './driver.js'
import {clothing} from './light.js'
import {rig} from './wind.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
export const clean=(scene)=>{
 const resources=new Set()
 scene.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);if(o.skeleton)resources.add(o.skeleton)}})
 scene.removeFromParent()
 for(const r of resources)r.dispose()
}
export async function travellers(signal,bytes,touring){
 const level='road',start=performance.now()
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'')
 if(signal.aborted){clean(scene);throw signal.reason}
 try{
   const pair=scene.getObjectByName('Pair'),wheel=scene.getObjectByName('Steering')
   if(!pair?.isSkinnedMesh||!wheel||animations.length!==1)throw Error('4F hierarchy')
   // Fixed conservative cabin envelope includes the lifted arm. Never recompute skinned bounds on the hot path.
   pair.boundingSphere=new T.Sphere(new T.Vector3(0,1,.35),1.52)
   pair.castShadow=pair.receiveShadow=true
   pair.material.forceSinglePass=true
   if(!pair.geometry.attributes._cabin)throw Error('Missing 4F material data')
   const baseLight=clothing(pair.material)
   const clips=Object.fromEntries(animations.map(c=>[c.name,c]))
   const mixer=new T.AnimationMixer(scene)
   const action=clip=>{
     const a=mixer.clipAction(clip)
     a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();a.paused=true
     return a
   }
   const control=action(clips.Steering)
   let dead=false
   const state={level,tailored:pair.userData.tailoredR7===true,skin:pair.skeleton.bones.length,bytes:bytes.byteLength,vertices:pair.geometry.attributes.position.count,
     triangles:pair.geometry.index.count/3,fetchMS:null,parseMS:performance.now()-start}
   state.poseVersion=pair.userData.grip
   const live=rig({skeleton:pair.skeleton,morphTargetInfluences:[0,0,0,0]},mixer,control,state,wheel,touring)
   const updateLight=await attach(pair,live,state,level,signal,baseLight)
   return {scene,updateLight,...live,wheel,pair,state,dispose(){
     if(dead)return;dead=true;mixer.stopAllAction();mixer.uncacheRoot(scene);clean(scene)
   }}
 }catch(e){clean(scene);throw e}
}
