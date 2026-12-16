import * as T from 'three'
import {attach as summer} from './passenger.js'
import {clothing} from './light.js'
import payload from './payload.js'
import {fetchModel} from './load.js'
const sm=T.MathUtils.smoothstep
const cue=(t,a,b,c,d)=>sm(t,a,b)*(1-sm(t,c,d))
async function portrait(signal){
 const m=payload.driver,n=m.vertices
 const {data}=await fetchModel('driver',signal)
 const g=new T.BufferGeometry(),a=new T.InterleavedBuffer(new Uint8Array(data,0,n*8),8)
 for(const [name,size,start] of [['color',3,0],['_cabin',4,3]])g.setAttribute(name,new T.InterleavedBufferAttribute(a,size,start,true))
 g.setIndex(new T.BufferAttribute(new Uint16Array(data,n*8,m.triangles*3),1))
 const frame=i=>new T.BufferAttribute(Float32Array.from(new Int16Array(data,n*8+m.triangles*6+n*6*i,3*n),x=>x*.00001),3)
 const basis=frame(0)
 g.setAttribute('position',basis);g.computeVertexNormals()
 const normal=g.attributes.normal
 g.morphAttributes.position=[];g.morphAttributes.normal=[]
 for(const [i,name] of m.keys.entries()){
  const delta=frame(i+1);delta.name=name
  const shape=basis.clone()
  for(let j=0;j<n*3;j++)shape.array[j]+=delta.array[j]
  g.setAttribute('position',shape);g.deleteAttribute('normal');g.computeVertexNormals()
  const dn=g.attributes.normal
  for(let j=0;j<n*3;j++)dn.array[j]-=normal.array[j]
  g.morphAttributes.position.push(delta);g.morphAttributes.normal.push(dn)
 }
 g.setAttribute('position',basis);g.setAttribute('normal',normal);g.morphTargetsRelative=true
 g.boundingSphere=new T.Sphere(new T.Vector3(0,.12,0),.32)
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 const lamp=clothing(mat),obj=new T.Mesh(g,mat)
 obj.castShadow=obj.receiveShadow=true;obj.name='R7 • Last light'
 return {obj,lamp,m}
}
export async function attach(pair,live,state,level,signal,base){
 const existing=await summer(pair,live,state,level,signal,base)
 const {obj,lamp,m}=await portrait(signal)
 const head=live.b.D_head
 head.add(obj)
 const info=state.driver={...m,removed:0}
 state.model='R7'
 const weights=obj.morphTargetInfluences
 function pose(){
  const t=state.portTime??-1,time=state.clock
  const eyes=cue(t,.59,.86,1.38,1.69),reply=cue(t,1.02,1.55,2.01,2.67)
  const interest=cue(t,.72,1.16,1.48,1.96)
  const blink=Math.max(state.blinkD||0,cue(t,1.74,1.82,1.85,1.99))
  // Preserve steering, both hands and lean from the 4F skin. Only add
  // the small head turn that follows the eyes when the road straightens.
  obj.rotation.y=-.102*interest
  weights[0]=blink;weights[1]=reply*(1-blink)
  weights[2]=(eyes-.014*state.lead*(1-eyes))*(1-blink)
  weights[3]=cue(t,.64,1.05,1.21,1.66);weights[4]=0
  weights[5]=Math.min(1,state.breeze*(.78+.13*Math.sin(time*8)))
  weights[6]=state.breeze*(.34+.36*Math.sin(time*12)+.4*state.cross)
  Object.assign(info,{eyes,reply,blink,interest,lift:weights[5]})
 }
 for(const fn of ['update','reset']){
  const run=live[fn]
  live[fn]=(...args)=>{run(...args);pose()}
 }
 pose()
 return (...args)=>{existing(...args);lamp(...args)}
}
