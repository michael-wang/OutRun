import {axleSupport} from '../../player-footprint';
import {MathUtils, type Vector3} from 'three'
import {point,sample} from '../route'
import {rim,guard} from '../network'
import {visible} from './spacing.js'

// The world mesher owns 4 m cells, including both edges of every driveway.
// Sampling the same cell here also preserves the variable width gravel strips.
export const start=18556, end=20996, pitch=4, inset=.62, bevel=.18
export const cell=(s:number)=>pitch*Math.floor(s/pitch)
export const present=(s:number,side:number)=>s>=start&&s<end&&guard(cell(s),side)
type Surface={p:number[],t:number[],v(v:Vector3,col:number,m:number):void,strip(a:Vector3,b:Vector3,c:Vector3,d:Vector3,col:number,m?:number):void}

// A cast concrete footing and tapered body. The two clipped ends are also
// the contact feature used below. Everything joins the existing road batch.
export function castBlock(mesh:Surface,s:number,side:number){
 const a=s+inset,b=s+pitch-inset
 const hash=Math.sin(s*7.13+side*17)
 const shade=.94+.06*hash
 const p=(u:number,x:number,y:number)=>point(u,side*(rim(u,side)+x),y)
 // Keep a legible break of sky between units. Bury the foot under the
 // 6 cm drop of the unpaved bank so it doesn't float on the crossfall.
 const ring=(y:number,front:number,back:number,cut:number)=>[
   p(a+cut,front+bevel,y),p(a+cut+bevel,front,y),
   p(b-cut-bevel,front,y),p(b-cut,front+bevel,y),
   p(b-cut,back,y),p(a+cut,back,y)
 ]
 const foot=ring(-.48,.015,.63,0),base=ring(.10,.015,.63,0)
 const wall=ring(.568,.065,.56,.02),cap=ring(.62,.113,.515,.066)
 const band=(lo:Vector3[],hi:Vector3[],tone:number)=>{
  for(let i=0;i<6;i++){
   const j=(i+1)%6
   mesh.strip(lo[i],lo[j],hi[i],hi[j],tone,shade)
  }
 }
 band(foot,base,0x777568)
 band(base,wall,hash<-.36?0xafa999:0xb9b5a7)
 band(wall,cap,0xd0cabb)
 const top=mesh.p.length/3
 for(const v of cap)mesh.v(v,0xe2dcce,shade)
 for(let i=1;i<5;i++)mesh.t.push(top,top+i,top+i+1)
 // Sparse amber / ivory road studs, recessed on the approach end only.
 if(s%12===0){
  const face=(x:number,y:number)=>p(a+.02*(y-.10)/.468-.007,x,y)
  mesh.strip(face(.245,.264),face(.509,.264),face(.245,.462),face(.509,.462),0x49463f)
  const lamp=(x:number,y:number)=>p(a+.02*(y-.10)/.468-.014,x,y)
  mesh.strip(lamp(.268,.30),lamp(.486,.30),lamp(.268,.426),lamp(.486,.426),side<0?0xffb337:0xfff7da)
 }
}

const {smoothstep,clamp}=MathUtils
// Resolve only the first impulse. Clamping to the continuous road envelope
// still runs at 120 Hz, including through the spaces and during cooldown.
export function contact(u:number,dir:number,heading:number,rotation:number){
 const radius=rim(u,dir)
 const forward=Math.max(.85,1-sample(u).k*dir*radius)
 const yaw=dir*(heading+rotation)
 // Project the leading support of the existing Easy hull (+/-1.35 m)
 // onto the rail. Broadside contact is supported along the whole sill.
 const support=axleSupport()*Math.cos(yaw)/forward
 const nose=u+support
 // Keep the continuous safe rim between blocks, but only give the concrete
 // response where the actual cast (including its clipped nose) is in reach.
 const cast=cell(nose-inset)
 if(!visible(cast)||!present(cast,dir)||u-support>cast+pitch-inset)return null
 const joint=nose-cast
 const face=joint<=pitch-inset
 const nearEnd=face?1-smoothstep(Math.abs(joint-(inset+bevel*.5)),.035,bevel+.06):0
 const tangent=Math.atan2(rim(u+.5,dir)-rim(u-.5,dir),forward)
 const entry=Math.max(0,heading*dir-tangent)
 // Grazing passes ride the face. End-on hits deflect more than a scrape.
 // Limit corner response to retain control instead of reflecting 90 degrees.
 const corner=nearEnd*smoothstep(yaw-tangent,.025,.15)*smoothstep(entry,.02,.115)
 const reflected=Math.min(.132,entry*(.44+.24*corner))
 const outward=clamp(tangent-reflected,-.145,0)
 return {corner,entry,heading:dir*Math.min(heading*dir,outward)}
}
