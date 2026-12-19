import {roadUse} from '../road-object-use';
import * as T from 'three'
import {point,sample,roadGrade} from './route'
import type {Drive} from './drive'

// Adapted from the original D12 camphor study. The authored scatter is fixed for every run.
type Leaf={
 s:number;x:number;strength:number;lot:number;key:number;phase:number;size:number;angle:number
 color:T.Color;pos:T.Vector3;bank:number;yaw:number;grade:number;lifted:boolean
}
type Contact={rear:boolean;surface:readonly number[]}
type Car={s:number;m:Pick<Drive['m'],'speed'|'lateral'>}
const {sin,cos,PI,abs,max,min}=Math,{smoothstep:smooth,lerp}=T.MathUtils
// A narrow crease, rolled margins, skewed blade and a short stem. Both faces turn in the sun.
function blade(){
 const xyz=[],col=[],faces=[]
 const rows=[[-.51,.006,.04],[-.40,.135,.002],[-.24,.218,-.014],[0,.237,0],[.22,.185,.024],[.39,.082,.058],[.54,.002,.124]]
 for(const [z,w,y] of rows){
  const left=.024*sin(z*5),edge=y+w*.28
  for(const [x,h,v] of [[-w,edge,.55],[-w*.045,y,1.04],[w*.045,y+.008,1.40],[w*.93,edge*.72,.78]]){
   xyz.push(x+left,h,z);col.push(v,v*.98,v*.87)
  }
 }
 for(let r=0;r<rows.length-1;r++)for(let j=0;j<3;j++){
  const i=4*r+j
  faces.push(i,i+4,i+1,i+1,i+4,i+5)
 }
 xyz.push(-.026,.048,-.493,.002,.048,-.493,-.063,.058,-.672,-.045,.058,-.672)
 col.push(.8,.54,.31,.8,.54,.31,.6,.32,.16,.6,.32,.16)
 faces.push(28,29,30,30,29,31)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(faces)
 return g
}
// Station, lateral centre, half-width, sweep, clumps and loose blades.
// Leave the first sun shafts clear. A broken arc leads into the gold banks
// beyond the right bend, with a quiet stretch before the last left.
const sweeps=[
 [4884,-4.9,2.8,.9,7,34],[4912,-1.1,5.6,1.45,16,93],[4931,3.4,3.2,-.65,7,31],
 [4991,4.8,2.6,-.6,8,25],[5009,1.6,6.2,-1.84,21,72],
 [5037,-1.1,7,1.34,32,115],[5054,2.6,5.3,1.13,18,57],[5078,-4.7,3.3,.4,9,27],
 [5245,5.2,2.6,.8,7,30],[5278,-2.8,5,-1.24,17,53],
 [5314,.4,7.1,-1.62,32,132],[5336,-2.1,5.7,-1.02,18,77],
 [5377,4.5,3.2,.74,9,24]
]
const palette=[0xf8b436,0xffd465,0xe98321,0xfdb528,0xc96a1a,0xe8a62a,0xffdb62,0xc1bc39,0xbdd151]
const pool=56,capacity=640
const clumpSize=48
function sequence(seed:number){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
// Shingled leaflets, four triangles each. Ochre below, lit tips on the crown.
// Instance the whole clump as one unit, separate from the loose top layer.
function clump(){
 const rand=sequence(652),xyz:number[]=[],colors:number[]=[],faces:number[]=[]
 for(let j=0;j<clumpSize;j++){
  const z=j/clumpSize,a=rand()*PI*2,r=(1-.57*z)*(.18+rand()**.7)
  const x=cos(a)*r*1.55,y=.008+.089*z**1.8,d=sin(a)*r*.87
  const angle=rand()*PI*2,c=cos(angle),s=sin(angle),length=.22+rand()*.22
  const tint=new T.Color(palette[Math.floor(rand()*palette.length)]).multiplyScalar(.52+.92*z)
  const v=(along:number,across:number,h:number,shade:number)=>{
   xyz.push(x+length*(c*along-s*across),y+h,d+length*(s*along+c*across))
   colors.push(tint.r*shade,tint.g*shade,tint.b*shade)
  }
  const k=xyz.length/3
  v(-.5,0,0,.6);v(-.09,-.24,.009,.69);v(-.04,0,.023,1.21)
  v(-.08,.25,.001,.78);v(.55,0,.016+rand()*.065,1.16)
  faces.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k+4,k+3,k+2,k+4)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(faces)
 return geo
}
// Use the same triangle diagonal as the 4 m strips of the camphor road.
// Crossfall varies along each strip. Bilinear height alone can bury a leaf.
function bed(s:number,x:number){
 const lo=4*Math.floor(s/4),t=(s-lo)/4
 const w=sample(lo).bank||sample(lo+4).bank?4:16
 const a=-8+Math.floor((x+8)/w)*w,u=(x-a)/w
 const p=point(s,x)
 if(abs(x)<=8){
  const left=sample(lo),right=sample(lo+4)
  p.y=lerp(left.y,right.y,t)+lerp(left.bank,right.bank,t)*x+
   (left.bank-right.bank)*w*(t+u<1?t*u:(1-t)*(1-u))
 }
 p.y+=.012
 return p
}
function scatter(){
 const rand=sequence(731),all:Leaf[]=[],piles:Leaf[]=[]
 function make(s:number,x:number,strength:number,clump=false){
  const p=sample(s),size=clump?.78+.49*rand():.17+.137*rand()
  const color=clump?new T.Color(1,.76+rand()*.24,.72):new T.Color(palette[Math.floor(rand()*palette.length)])
  const pos=bed(s,x)
  if(!clump)pos.y+=.027*strength
  const leaf={s,x,strength,lot:rand(),key:rand(),phase:rand()*6.28,
   size,angle:rand()*6.28,color,pos,bank:Math.atan(p.bank),yaw:-p.h,grade:Math.atan(roadGrade(s,x,p)),lifted:false}
  if(clump)piles.push(leaf)
  else all.push(leaf)
 }
 for(const [center,offset,half,slope,count,loose] of sweeps){
  const arc=(x:number)=>center+x*slope+1.84*sin(x*.68+center)+.054*x*x
  for(let j=0;j<count;j++){
   const dx=(rand()*2-1)*half
   make(arc(dx)+(rand()+rand()-1)*4.6,offset+dx,0,true)
  }
  for(let j=0;j<loose;j++){
   const dx=(rand()*2-1)*half
   const scatter=(rand()+rand()-1)*(.24+rand()**2)
   make(arc(dx)+scatter*14,offset+dx,1-.53*abs(scatter))
  }
 }
 for(let s=4845;s<5410;s+=1.95){
  if(s>5100&&s<5210)continue
  make(s,(rand()<.5?-1:1)*(5.5+rand()*3.3),.14)
  if(rand()<.42)make(s+rand(),(rand()-.5)*14,.15)
 }
 const byStation=(a:Leaf,b:Leaf)=>a.s-b.s
 return {litter:all.sort(byStation),piles:piles.sort(byStation)}
}
function lower(all:readonly Leaf[],s:number){
 let lo=0,hi=all.length
 while(lo<hi){const mid=(lo+hi)>>1;if(all[mid].s<s)lo=mid+1;else hi=mid}
 return lo
}
export function camphorWake(scene:T.Scene,shadeFoliage:(m:T.Material)=>void,signal:AbortSignal){
 const {litter,piles}=scatter(),air=Array.from({length:pool},()=>({seed:null as Leaf|null,age:0,dir:0,life:0,height:0,vigor:0,drag:0,back:0}))
 const geo=blade(),mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
 mat.forceSinglePass=true
 shadeFoliage(mat)
 const program=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>program+'-camphor-wake'
 const shade=mat.onBeforeCompile
 mat.onBeforeCompile=(shader,renderer)=>{
  shade.call(mat,shader,renderer)
  shader.vertexShader='attribute float leafFade; varying float vFade;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFade=leafFade;')
  shader.fragmentShader='varying float vFade;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vFade;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=outgoingLight/(1.+.57*outgoingLight);
    #include <opaque_fragment>`)
 }
 function batch(shape:T.BufferGeometry,limit:number,name:string,order:number){
  const fade=new T.InstancedBufferAttribute(new Float32Array(limit),1).setUsage(T.DynamicDrawUsage)
  shape.setAttribute('leafFade',fade)
  const m=new T.InstancedMesh(shape,mat,limit)
  m.name=name;m.frustumCulled=false;m.renderOrder=order;m.count=0;m.visible=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.setColorAt(0,new T.Color());m.instanceColor!.setUsage(T.DynamicDrawUsage)
  scene.add(m)
  return {m,fade}
 }
 function flush({m,fade}:ReturnType<typeof batch>){
  m.visible=m.count>0
  if(m.visible)for(const data of [m.instanceMatrix,m.instanceColor!,fade]){
   data.clearUpdateRanges();data.addUpdateRange(0,m.count*data.itemSize);data.needsUpdate=true
  }
 }
 const loose=batch(geo,capacity,'樟葉・車尾氣流',1),mesh=loose.m
 const banks=batch(clump(),piles.length,'樟葉・積葉',0)
 const pos=new T.Vector3(),obj=new T.Object3D(),color=new T.Color(),angles=new T.Euler()
 const state={rest:0,piles:0,air:0,lifted:0,peak:0,visible:0,missed:0,linger:0}
 let lastDrive:Car|undefined,tail:number|undefined,previousX=0,dead=false,pan=0
 function draw(l:Leaf,location:T.Vector3,angle:number,pitch:number,roll:number,length:number,opacity:number,brightness:number,layer=loose){
  if(opacity<=.001)return
  const {m,fade}=layer
  if(m.count>=m.instanceMatrix.count){state.missed++;return}
  obj.position.copy(location)
  angles.set(l.grade,l.yaw,l.bank,'YXZ')
  obj.quaternion.setFromEuler(angles)
  obj.rotateY(angle);obj.rotateX(pitch);obj.rotateZ(roll)
  obj.scale.set(length*(.87+.22*l.lot),length,length)
  obj.updateMatrix()
  const k=m.count++
  m.setMatrixAt(k,obj.matrix)
  m.setColorAt(k,color.copy(l.color).multiplyScalar(brightness))
  fade.setX(k,opacity)
 }
 function reset(drive:Car){
  lastDrive=drive;tail=undefined;previousX=0
  mesh.visible=banks.m.visible=false;mesh.count=banks.m.count=0
  for(const l of litter)l.lifted=false
  for(const a of air)a.seed=null
  state.rest=state.piles=state.air=state.lifted=state.peak=state.visible=state.missed=state.linger=0
 }
 function step(drive:Car,contacts:readonly Contact[],camera:T.Camera,dt:number,playing:boolean){
  pan=0
  if(dead)return 0
  const {s,m}=drive
  if(drive!==lastDrive)reset(drive)
  mesh.count=banks.m.count=0;state.air=state.rest=state.piles=state.visible=0
  if(s<4740||s>5570){
   mesh.visible=banks.m.visible=false
   if(tail!==undefined) {for(const a of air)a.seed=null;tail=undefined}
   return 0
  }
  const p=sample(s),cx=cos(p.h),sz=sin(p.h)
  // Average real rear patches in the curved road frame, including slip.
  let sx=0,ds=0,n=0
  for(const c of contacts)if(c.rear){
   const dx=c.surface[0]-p.x,dz=c.surface[2]-p.z
   sx+=dx*cx+dz*sz;ds+=dx*sz-dz*cx;n++
  }
  const x=n?sx/n:m.lateral,axle=s+(n?ds/n:-1.45)
  const old=tail??axle,travel=axle-old
  const speed=smooth(m.speed,7,68)
  const beforeLift=state.lifted
  if(playing&&dt>0&&travel>0&&travel<18&&speed>0){
   for(let i=lower(litter,old);i<litter.length&&litter[i].s<axle;i++){
    const l=litter[i],frac=(l.s-old)/travel
    const delta=l.x-lerp(previousX,x,frac)
    const impact=1-smooth(abs(delta),.97,2.38)
    const pickup=(l.s<4960?.88:l.s>5200?.76:.53)*(1-.24*smooth(abs(l.x),2,5))
    if(l.lifted||l.lot>=impact*pickup*speed*(.28+.72*l.strength))continue
    const a=air.find(a=>!a.seed)
    if(!a){state.missed++;continue}
    l.lifted=true
    const high=l.key>.55
    a.seed=l;a.age=-dt*frac;a.dir=delta<0?-1:1
    pan+=a.dir*.59
    a.life=(high?.94+.25*abs(sin(l.phase)):.46+.36*l.key)*(.6+.4*speed)
    a.height=speed*(high?1.82+1.42*(l.key-.55)/.45:.54+2.36*l.key)
    a.vigor=speed;a.drag=(high?.024:.073)+abs(sin(l.phase))*.013
    a.back=0
    state.lifted++;if(high)state.linger++
   }
  }
  previousX=x;tail=axle
  // The unmoved leaves belong to the world, including when the camera turns around.
  for(let i=lower(piles,s-65);i<piles.length&&piles[i].s<s+148;i++){
   const l=piles[i],gap=l.s-s
   const opacity=gap>0?1-smooth(gap,87,148):1-smooth(-gap,40,65)
   draw(l,l.pos,l.angle,0,0,l.size,opacity,1.12,banks)
  }
  state.piles=banks.m.count
  for(let i=lower(litter,s-48);i<litter.length&&litter[i].s<s+103;i++){
   const l=litter[i]
   if(l.lifted)continue
   const opacity=l.s>s?1-smooth(l.s-s,54,103):1-smooth(s-l.s,33,48)
   draw(l,l.pos,l.angle,.18*l.key,.22*sin(l.phase),l.size,opacity,1+.36*l.key)
  }
  state.rest=mesh.count
  for(const a of air){
   const l=a.seed
   if(!l)continue
   if(playing&&dt>0){
    const before=a.age;a.age+=dt
    // Inherit most of the longitudinal motion. Drag peels the leaf away
    // from the wake. Lateral inertia and flutter remain in the road frame.
    const f=before<0?a.age/max(.00001,dt):1
    a.back+=max(0,travel)*f*a.drag*(1+1.4*smooth(a.age/a.life,.6,1))
   }
   const t=a.age/a.life
   if(t>=1){a.seed=null;continue}
   const lift=smooth(t,0,.28)
   const wind=sin(l.phase+9*t)
   const v=a.dir*(.42+1.02*abs(cos(l.phase))+.34*wind)*a.vigor*(1-Math.exp(-5*t))
   const u=axle-a.back
   const height=.032+a.height*max(0,sin(PI*(t**.74)))+lift*.11*wind
   point(u,l.x+v,max(.04,height),pos)
   const range=pos.distanceTo(camera.position)
   const alpha=(1-smooth(t,.75,1))*smooth(range,.85,1.55)
   const rate=(3.2+6*l.lot)*a.dir
   const flop=a.age*rate
   const roll=(flop*1.37+.85*sin(11*t+l.phase))*lift
   const pitch=flop*.61+(.66+wind*.47)*lift
   const shine=1.08+.29*sin(roll+pitch)+.13*wind
   draw(l,pos,l.angle+flop*.58,pitch,roll,l.size*(1-lift*.14),alpha,shine)
   state.air++
  }
  state.peak=max(state.peak,state.air)
  state.visible=mesh.count+state.piles
  flush(banks);flush(loose)
  const lifted=state.lifted-beforeLift
  if(lifted)pan/=lifted
  return lifted
 }
 function dispose(){
  if(dead)return
  dead=true;scene.remove(mesh,banks.m);mesh.dispose();banks.m.dispose()
  geo.dispose();banks.m.geometry.dispose();mat.dispose();lastDrive=undefined
 }
 signal.addEventListener('abort',dispose,{once:true})
 return {...roadUse.leaves,step,reset,mesh,get pan(){return pan},stats:()=>({...state}),dispose}
}
