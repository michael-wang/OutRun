import {MathUtils as math} from 'three'

// Light follows visible drops. Keep the existing cloudy exit so the roof of
// the rain gallery cannot switch the low beams back off over a wet road.
export function lowBeam(s,weather,evening){
 const enter=math.smoothstep(s,12512,12530)
 return Math.max(enter*math.smoothstep(weather.cloud,.20,.52),evening?math.smoothstep(s,19300,20830):0)
}

// A glance belongs to the current Drive. The neck follows the eyes and
// returns first to the ordinary head motion, including any idle glance.
// Local +pitch raises the passenger's face. +view is to her right.
const scenes=[
 {id:'camphor',start:4675,end:4775,yaw:-24,pitch:9.4,rise:.87,settle:1.31,length:2.32},
 {id:'pasture',start:10108,end:10204,yaw:34,pitch:-4.6,rise:.74,settle:1.58,length:2.45}
]
export function travel(){
 let next=0,time=0,beat=null
 const pose={id:'',blend:0,view:0,sight:0,pitch:0}
 function reset(){
  next=0;beat=null;time=0
  pose.id='';pose.blend=pose.pitch=pose.view=pose.sight=0
 }
 function step(dt,d,v){
  while(next<scenes.length&&d.s>scenes[next].end)next++
  const cue=scenes[next]
  if(!beat&&cue&&d.s>=cue.start&&v>=10&&d.cooldown<=0&&Math.abs(d.m.rotation)<.11){
   beat=cue;next++;time=0
  }
  if(!beat)return null
  time+=Math.min(.1,dt)
  if(time>=beat.length){beat=null;return null}
  const {id,yaw,pitch,rise,settle,length}=beat
  const w=t=>math.smoothstep(t,.08,rise)*(1-math.smoothstep(t,settle,length))
  pose.id=id
  pose.blend=math.smoothstep(time,0,.5)*(1-math.smoothstep(time,length-.69,length))
  pose.view=yaw*w(time)
  pose.sight=yaw*w(time+.16)
  pose.pitch=pitch*w(time-.05)
  return pose
 }
 return {reset,step}
}
