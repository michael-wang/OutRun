import {touring} from '../../touring.ts'
import {travel} from './moments.js'
import {fetchModel} from './load.js'
import {crossing} from './gesture.js'
import {twinSunset} from './light.js'
import {preparePlayerCarPresentation as swallow} from './shell.js'
import {travellers} from './actor.js'
export async function preparePlayerCarPresentation(car,signal,road,look,race){
 const lifecycle=new AbortController()
 if(signal.aborted)return
 const abort=()=>lifecycle.abort()
 signal.addEventListener('abort',abort,{once:true})
 let crew,lamps,transfer
 const started=performance.now()
 // A failure of either half cancels the other. No new car appears until both are verified.
 const timeout=setTimeout(abort,20000)
 try{
   const pair=await Promise.all([fetchModel(touring?'mandarin':'car',lifecycle.signal),fetchModel('road',lifecycle.signal)])
   transfer=pair.map(p=>p.meta)
   crew=await travellers(lifecycle.signal,pair[1].data,touring)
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
   car.userData.motion={...previous,advance(ds,steer,dt,acc,launch,brake){
     for(const wheel of car.userData.optionBWheelControllers)wheel.advance(ds,steer,dt,launch,brake)
   }}
   cabin.visible=false;leather.visible=touring
   shell.add(hub);hub.position.set(-.41,1.065,-.075);hub.quaternion.identity()
   shell.add(crew.scene)
   // Same visual response as the original column. A new drive owns a fresh filter even on same-checkpoint retries.
   if(race){
     review=race({car,cabin,shell,hub,crew,loaded,transfer,signal:lifecycle.signal})
     window.breezeReview=review
     document.documentElement.dataset.playerCar=touring?'Mandarin-SUN-062-R7':'Swallow62-R7'
     return
   }
   const cue=crossing(),journey=travel()
   let peak=0,frames=0,actual=0,prevV=0,prevHeading=0
   const step=(dt,playing,drive,k,ahead,v)=>{
     const m=drive.m
     if(owner!==drive){
      actual=0;peak=0;frames=0;owner=drive;crew.reset();cue.reset(drive.start);journey.reset();prevV=v;prevHeading=m.heading
     }
     if(playing&&dt>0){
       const longitudinal=(v-prevV)/dt
       const lateral=v*((m.heading-prevHeading)/dt+k*v)
       crew.update(dt,v,m.steering,longitudinal,lateral,m.rotation,ahead,false,cue.step(dt,drive,v),cue.quay(),journey.step(dt,drive,v))
       actual=crew.state.steer
       prevV=v;prevHeading=m.heading
     }
     hub.quaternion.copy(crew.wheel.quaternion)
     peak=Math.max(peak,Math.abs(actual));frames++
   }
   car.userData.seaBreeze=step
   car.userData.coastLight=(sun,weather,camera,p,grade,brake)=>{
     crew.updateLight(sun,look?.uniforms,weather,lamps.incident)
     twin?.update(camera,p,grade,brake,weather.wet)
   }
   review=()=>({model:'R7',transfer,loaded,level:'road',trial:'live',takes:cue.count(),reflection:twin?.inspect(),peak,frames,cabin:cabin.visible,leather:leather.visible,actor:crew.state,
    angle:actual*.98,collision:car.userData.collisionHalf})
   document.documentElement.dataset.playerCar=touring?'Mandarin-SUN-062-R7':'Swallow62-R7'
   window.breezeReview=review
 }catch(error){
   abort();signal.removeEventListener('abort',abort);throw error
 }
}
