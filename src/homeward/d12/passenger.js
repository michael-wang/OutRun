import * as T from 'three'
import {clothing} from './light.js'
import payload from './payload.js'
import {fetchModel} from './load.js'
export async function passenger(level,signal){
 const m=payload.passenger,{n,triangles,frames}=m
 const {data:buf}=await fetchModel('passenger',signal)
 const geo=new T.BufferGeometry(),attr=new T.InterleavedBuffer(new Uint8Array(buf,0,n*11),11)
 for(const [name,size,off] of [['color',3,0],['_cabin',4,3],['flow',4,7]])geo.setAttribute(name,new T.InterleavedBufferAttribute(attr,size,off,true))
 geo.setIndex(new T.BufferAttribute(new Uint16Array(buf,11*n+1,triangles*3),1))
 const pos=[],nor=[]
 for(let f=0;f<frames.length;f++){
  const offset=11*n+1+triangles*6+(n*9+1)*f
  const p=new Int16Array(buf,offset,3*n),q=new Int8Array(buf,offset+6*n,3*n)
  if(f)for(let i=0;i<p.length;i++){p[i]+=pos[f-1][i];q[i]+=nor[f-1][i]}
  pos.push(p);nor.push(q)
 }
 const xyz=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
 const normal=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',xyz);geo.setAttribute('normal',normal)
 geo.boundingSphere=new T.Sphere(new T.Vector3(.41,1,.45),1.05)
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 mat.forceSinglePass=true
 const updateLight=clothing(mat),compile=mat.onBeforeCompile
 const air=new T.Vector4(),torso=new T.Vector4()
 const deform=shader=>{
  Object.assign(shader.uniforms,{air:{value:air},torso:{value:torso}})
  shader.vertexShader='attribute vec4 flow; uniform vec4 air,torso;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float f=flow.x, phase=flow.y*6.283, type=floor(flow.z*255.+.5);
    float wind=air.y, crosswind=air.z, clockSea=air.x;
    float ripple=sin(clockSea+phase)+.41*sin(1.73*clockSea-1.3*phase);
    float mass=smoothstep(.79,1.24,position.y);
    float skull=smoothstep(1.061,1.119,position.y);
    float yaw=skull*torso.z;
    vec2 pivot=vec2(.410,.612);
    transformed.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*(transformed.xz-pivot)+pivot;
    if(type==1.){
      float fan=(position.x-.41)*.19;
      transformed+=f*vec3(.016*crosswind+wind*(fan+.007*ripple),wind*(.022+.009*ripple),wind*(.041+.011*ripple));
    }else if(type==2.){
      transformed+=f*vec3(-.0046*torso.x+.002*wind*ripple,0.,.004*wind-.003*torso.y);
    }else if(type==3.){
      transformed+=f*vec3(.018*crosswind+.009*ripple*wind,wind*(.023+.015*ripple),.008*wind);
    }
    transformed+=mass*vec3(-.019*torso.x,.0019*torso.w,-.017*max(torso.y,-.055));
    transformed+=skull*vec3(.004*torso.x,.00075*sin(air.w),-.006*torso.y+.0014*sin(air.w*1.37));`)
  shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    float ny=smoothstep(1.061,1.119,position.y)*torso.z;
    objectNormal.xz=mat2(cos(ny),-sin(ny),sin(ny),cos(ny))*objectNormal.xz;`)
 }
 mat.onBeforeCompile=s=>{compile(s);deform(s)}
 mat.customProgramCacheKey=()=> 'sea-R12-1'
 const model=new T.Mesh(geo,mat)
 model.name='Sea Breeze • R12';model.castShadow=model.receiveShadow=true
 model.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 model.customDepthMaterial.onBeforeCompile=deform
 model.customDepthMaterial.customProgramCacheKey=()=> 'sea-depth-1'
 mat.addEventListener('dispose',()=>model.customDepthMaterial.dispose())
 let last=-1,wave=0,previous=0
 function apply(s){
  const {sceneTime:t=-1,portTime:u=-1,clock=0,breeze=0,cross=0,lean=0,pitch=0,look=0,blinkP=0}=s
  let a=0,b=frames.length-1,k=blinkP,frame=831
  if(s.salute||t>=0||u>=0){
   frame=s.salute?s.salute.frame:t>=0?Math.min(1029,931+t*98/3.25):Math.min(920,831+u*89/2.68)
   while(frames[a+1]<=frame)a++
   b=a+1;k=(frame-frames[a])/(frames[b]-frames[a])
  }
  const code=a*2+k
  if(code!==last||s.salute){
   const pa=pos[a],pb=pos[b],na=nor[a],nb=nor[b],x=xyz.array,y=normal.array
   for(let i=0;i<x.length;i++){
    x[i]=(pa[i]+(pb[i]-pa[i])*k)*.00005
    y[i]=(na[i]+(nb[i]-na[i])*k)/127
   }
   s.salute?.apply(x,y,pos,frames);xyz.needsUpdate=normal.needsUpdate=true;last=s.salute?-1:code
  }
  if(clock<previous)wave=0
  wave+=Math.max(0,clock-previous)*(2.3+.034*(s.kph||0));previous=clock
  air.set(wave,breeze,cross,clock)
  torso.set(lean,pitch,t>=0||u>=0?0:-look*.01745+.017*Math.sin(.87*clock),Math.sin(1.73*clock+.37*Math.sin(.42*clock)))
  s.pose=frame
 }
 apply({})
 return {model,apply,updateLight,info:{level,triangles,vertices:n,bytes:m.bytes,packed:m.packed}}
}
export async function attach(pair,live,state,level,signal,base){
 const girl=await passenger(level,signal)
 pair.parent.add(girl.model)
 state.passenger='R12';state.sea={...girl.info,removed:0}
 for(const fn of ['reset','update']){
  const run=live[fn]
  live[fn]=(...args)=>{run(...args);girl.apply(state)}
 }
 return (...args)=>{base(...args);girl.updateLight(...args)}
}
