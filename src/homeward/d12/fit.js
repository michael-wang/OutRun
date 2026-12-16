import {travel} from './moments.js'
import {fetchModel} from './load.js'
import {crossing} from './gesture.js'
import {twinSunset} from './light.js'
import * as T from 'three'
import {preparePlayerCarPresentation as swallow} from './shell.js'
import {travellers} from './actor.js'
export async function preparePlayerCarPresentation(car,signal,road,look,race){
 const qs=new URLSearchParams(),level='road'
 if(!['empty','legacy','road','near'].includes(level))throw Error('Bad cast')
 const trial=qs.get('study')==='still'?'still':'live'
 const lifecycle=new AbortController()
 if(signal.aborted)return
 const abort=()=>lifecycle.abort()
 signal.addEventListener('abort',abort,{once:true})
 const cast=level==='road'||level==='near'
 let crew,lamps,transfer
 const started=performance.now()
 // A failure of either half cancels the other. No new car appears until both are verified.
 const timeout=setTimeout(abort,20000)
 try{
   const pair=await Promise.all([fetchModel('car',lifecycle.signal),cast?fetchModel(level,lifecycle.signal):null])
   transfer=pair.filter(Boolean).map(p=>p.meta)
   if(cast)crew=await travellers(level,lifecycle.signal,pair[1].data)
   lifecycle.signal.throwIfAborted()
   lamps=await swallow(car,lifecycle.signal,pair[0].data)
   lifecycle.signal.throwIfAborted()
 }catch(e){
   abort();crew?.dispose();signal.removeEventListener('abort',abort)
   if(!signal.aborted)throw e
   return
 }finally{clearTimeout(timeout)}
 const cabin=car.getObjectByName('stable-cabin'),grip=car.getObjectByName('left-hand-drive-steering-wheel')
 const hub=grip?.getObjectByName('Steering')
 const shell=car.children.find(o=>o.children.some(p=>p.material?.name?.startsWith('01 |')))
 const leather=shell?.children.find(o=>o.material?.name?.startsWith('07 |'))
 if(!hub||!leather||!cabin){
  abort();crew?.dispose();signal.removeEventListener('abort',abort);throw Error('4F car mismatch')
 }
 const loaded=performance.now()-started
 const axis=new T.Vector3(0,Math.sin(.34),Math.cos(.34))
 const oldPos=hub.position.clone(),oldQ=hub.quaternion.clone()
 const oldLeather=leather.visible,previous=car.userData.motion
 let twin,owner=null,review
 // The shell has its own rollback. Register the passenger rollback before changing the shared material or motion.
 lifecycle.signal.addEventListener('abort',()=>{
   twin?.dispose();car.userData.motion=previous;delete car.userData.coastLight
   delete car.userData.seaBreeze;owner=null
   if(review&&window.breezeReview===review){delete window.breezeReview;delete document.documentElement.dataset.playerCar}
   crew?.dispose();leather.visible=oldLeather
   hub.removeFromParent();hub.position.copy(oldPos);hub.quaternion.copy(oldQ)
 },{once:true})
 try{
   twin=road&&look?twinSunset(road,shell):null
   if(level!=='legacy'){
     car.userData.motion={...previous,advance(ds,steer,dt,acc,launch,brake){
       for(const wheel of car.userData.optionBWheelControllers)wheel.advance(ds,steer,dt,launch,brake)
     }}
     cabin.visible=false;leather.visible=!crew
     shell.add(hub);hub.position.set(-.41,1.065,-.075);hub.quaternion.identity()
     if(crew)shell.add(crew.scene)
   }
   // Same visual response as the original column. A new drive owns a fresh filter even on same-checkpoint retries.
   if(race){
     review=race({car,cabin,shell,hub,crew,loaded,transfer,signal:lifecycle.signal})
     window.breezeReview=review
     document.documentElement.dataset.playerCar='Swallow62-R7'
     return
   }
   const cue=crossing(),journey=travel()
   let peak=0,frames=0,actual=0,prevV=0,prevHeading=0
   const step=(dt,playing,drive,k,ahead,v)=>{
     if(level==='legacy')return
     const m=drive.m
     if(owner!==drive){
      actual=0;peak=0;frames=0;owner=drive;crew?.reset();cue.reset(drive.start);journey.reset();prevV=v;prevHeading=m.heading
     }
     if(playing&&dt>0){
       const longitudinal=(v-prevV)/dt
       const lateral=v*((m.heading-prevHeading)/dt+k*v)
       if(crew){
        crew.update(dt,v,m.steering,longitudinal,lateral,m.rotation,ahead,trial==='still',trial==='still'?-1:cue.step(dt,drive,v),cue.quay(),trial==='still'?null:journey.step(dt,drive,v))
        actual=crew.state.steer
       }else actual+=(T.MathUtils.clamp(m.steering,-1,1)-actual)*(1-Math.exp(-dt/.16))
       prevV=v;prevHeading=m.heading
     }
     if(crew)hub.quaternion.copy(crew.wheel.quaternion)
     else hub.quaternion.setFromAxisAngle(axis,-actual*.98)
     peak=Math.max(peak,Math.abs(actual));frames++
   }
   car.userData.seaBreeze=step
   car.userData.coastLight=(sun,weather,camera,p,grade,brake)=>{
     crew?.updateLight(sun,look?.uniforms,weather,lamps.incident)
     twin?.update(camera,p,grade,brake,weather.wet)
   }
   review=()=>({model:'R7',transfer,loaded,level,trial,takes:cue.count(),reflection:twin?.inspect(),peak,frames,cabin:cabin.visible,leather:leather.visible,actor:crew?.state||null,
    angle:level==='legacy'?grip.rotation.z:actual*.98,collision:car.userData.collisionHalf})
   document.documentElement.dataset.playerCar='Swallow62-R7'
   window.breezeReview=review
 }catch(error){
   abort();signal.removeEventListener('abort',abort);throw error
 }
}
