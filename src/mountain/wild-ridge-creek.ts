import * as T from 'three';
import {OceanCadence} from '../coast-performance';
// WebGL2 FFT implementation vendored for the coast, not its polar ocean renderer.
// @ts-ignore vendored upstream JavaScript does not declare TypeScript types.
import {OceanSim,defaultOceanParams} from '../ultra-water/water/OceanSim.js';

const vertex=`
varying vec3 worldPosition;
varying vec3 bankInfo;
attribute vec3 bankDistance;
uniform float riverClock;
uniform float fordShelf;
uniform float tributary;
varying float longRiffle;
#include <fog_pars_vertex>
void main(){

 worldPosition=(modelMatrix*vec4(position,1.)).xyz;
 bankInfo=bankDistance;
 // The surveyed ford and both banks stay fixed. Only the non-drivable
 // deep core has a small continuous broad wave between baked stations.
 float openWater=(1.-max(fordShelf,tributary))*smoothstep(4.,14.,min(bankInfo.x,bankInfo.y));
 float t=riverClock;
 vec2 q=worldPosition.xz;
 float pulse=q.y*.173+q.x*.092-t*1.68;
 longRiffle=sin(pulse);
 worldPosition.y+=openWater*(longRiffle*.065+sin(q.y*.108-q.x*.132-t*.86)*.035);
 vec4 mvPosition=viewMatrix*vec4(worldPosition,1.);
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;

const fragment=`
uniform float riverClock;
uniform float fordShelf;
uniform float tributary;
uniform float useFft;
uniform sampler2D fftSlope;
uniform sampler2D fftRiffle;
uniform sampler2D fftReach;
varying float longRiffle;
varying vec3 worldPosition;
varying vec3 bankInfo;
#include <fog_pars_fragment>

float ink(vec2 p){
 vec3 v=fract(vec3(p.xyx)*.1031);
 v+=dot(v,v.yzx+31.32);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(ink(i),ink(i+vec2(1,0)),f.x),mix(ink(i+vec2(0,1)),ink(i+1.),f.x),f.y);
}
void main(){
 vec2 xy=worldPosition.xz;
 // The main watershed falls as Z increases; the tributary drains toward +X.
 vec2 flow=mix(vec2(0.,1.),vec2(1.,0.),tributary);
 vec2 side=vec2(-flow.y,flow.x);
 vec2 paths=vec2(dot(xy,side),dot(xy,flow)-riverClock*.96);
 vec2 slow=vec2(paths.x*.64,paths.y*.116);
 float bend=noise(slow*.49)*1.08;
 vec2 waves=vec2(slow.x+bend,slow.y);
 vec2 slope=vec2(
   sin(waves.x*6.1+waves.y*1.3)*.005,
   cos(waves.y*18.4+waves.x*2.7)*.013);
 // Same live Ultra Water spectral slopes as the coast. Rescale its
 // 85m/12m/2.1m bands to a contained watershed; use none of ocean swell.
 if(useFft>.5){
   vec2 advected=xy-flow*riverClock*.94;
   vec2 reach=texture2D(fftReach,advected/49.).xy;
   vec2 waves=texture2D(fftRiffle,advected/10.).xy;
   vec2 capillary=texture2D(fftSlope,advected/2.7).xy;
   slope+=mix(.45,1.,1.-fordShelf)*clamp(reach*.84+waves*.98+capillary*.33,vec2(-.16),vec2(.16));
 }
 slope+=vec2(.006,.011)*longRiffle*(1.-fordShelf);
 vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
 vec3 viewRay=normalize(cameraPosition-worldPosition);
 float ndv=clamp(dot(n,viewRay),0.,1.);
 vec3 r=reflect(-viewRay,n);
 vec3 sky=mix(vec3(.31,.53,.55),vec3(.098,.26,.40),smoothstep(.02,.70,r.y));
 float facing=max(0.,dot(r,normalize(vec3(.23,.09,1.))));
 sky=mix(sky,vec3(.83,.69,.42),.52*pow(facing,7.)*exp(-abs(r.y-.10)*5.5));
 // Approximate the dark reflection of steep banks and openings without a
 // second scene render. Broken silhouettes are intentional, unlike a solid teal ribbon.
 float azimuth=abs(dot(r.xz,side));
 float profile=.095+.14*azimuth+.07*noise(vec2(xy.y*.023,dot(r.xz,flow)*6.));
 float mountain=(1.-smoothstep(profile-.065,profile+.095,r.y))*smoothstep(.04,.44,azimuth);
 sky=mix(sky,vec3(.13,.21,.18),mountain*.83);
 float fresnel=.025+.975*pow(1.-ndv,5.);
 float deepMix=1.-fordShelf;
 float seamless=max(tributary,bankInfo.z);
 if(fordShelf<.5)deepMix=mix(deepMix,smoothstep(0.,8.,bankInfo.x),bankInfo.z*(1.-tributary));
 else deepMix=0.;
 vec3 body=mix(vec3(.088,.196,.153),vec3(.017,.116,.104),deepMix);
 vec3 col=mix(body,sky,clamp(.17+deepMix*.24+fresnel*.65,0.,.94));
 vec3 sun=normalize(vec3(.845,.513,-.388));
 float sheen=pow(max(dot(n,normalize(viewRay+sun)),0.),72.)*.48;
 // Readable river movement from the elevated road: low uneven white
 // tongues, stretched in the water's direction instead of circular spots.
 float broad=noise(vec2(paths.x*.38+bend,paths.y*.061));
 float lace=noise(vec2(paths.x*1.53+.47*broad,paths.y*.20)+vec2(2.5,-1.75));
 float crest=smoothstep(.66,.88,broad+.15*longRiffle)*smoothstep(.57,.79,lace);
 float bankFlow=(1.-smoothstep(.65,3.8,min(bankInfo.x,bankInfo.y)))*smoothstep(.51,.75,broad);
 float waterWidth=min(.95,abs(worldPosition.y-cameraPosition.y)*.008);
 float riffle=min(.9,(crest+bankFlow*.31)*(mix(.63,1.75,deepMix)+waterWidth*.3));
 col=mix(col,vec3(.57,.72,.68),riffle*.60);
 col+=vec3(1.,.86,.58)*sheen;
 float alpha=mix(.18,.92,deepMix)+fresnel*mix(.48,.08,deepMix)+riffle*.34+sheen*.26;
 if(tributary<.5){
  float edgeGrain=.42+.58*noise(xy*1.35);
  float dry=mix(smoothstep(.04,edgeGrain*.95,bankInfo.y),1.,fordShelf);
  float shore=mix(smoothstep(.04,edgeGrain*mix(.95,1.55,fordShelf),bankInfo.x),1.,seamless*(1.-fordShelf));
  alpha*=dry*shore;
 }
 gl_FragColor=vec4(col,clamp(alpha,0.,.98));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;

export function creekSurfaceKind(name:string){
 if(name.startsWith('Main channel | transparent shallows '))return 'ford';
 if(name.startsWith('Main channel | '))return 'main';
 if(name.startsWith('Terrace tributary | '))return 'tributary';
}

/** Per-row distances use the actual ribbon, not a second shoreline model. */
function markBanks(mesh:T.Mesh,fordRows:Set<number>,kind:string){
 const p=mesh.geometry.getAttribute('position');
 const limits=new Map<number,[number,number]>();
 const world=new T.Vector3();
 const row=(i:number)=>world.set(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(mesh.matrixWorld);
 for(let i=0;i<p.count;i++){
  const {x,z}=row(i),key=Math.round(z*10),bounds=limits.get(key);
  if(bounds){bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.max(bounds[1],x);}
  else limits.set(key,[x,x]);
 }
 const distances=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const {x,z}=row(i),key=Math.round(z*10),[a,b]=limits.get(key)!;
  if(kind==='ford'&&b-a>.06)fordRows.add(key);
  distances.set([x-a,b-x,Number(fordRows.has(key))],i*3);
 }
 mesh.geometry.setAttribute('bankDistance',new T.BufferAttribute(distances,3));
}

export class WildRidgeCreek{
 private readonly clock={value:0};
 private sim?:InstanceType<typeof OceanSim>;
 private readonly riffle={value:null as T.Texture|null};
 private readonly reach={value:null as T.Texture|null};
 private readonly slope={value:null as T.Texture|null};
 private readonly use={value:0};
 private readonly cadence:OceanCadence;
 private fftUpdates=0;

 private readonly byKind=new Map<string,T.ShaderMaterial>();

 constructor(world:T.Object3D,private readonly renderer:T.WebGLRenderer){
  const restore=renderer.getRenderTarget();
  this.cadence=new OceanCadence(typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches?8:15);
  this.cadence.step(0);

  if(renderer.extensions.has('EXT_color_buffer_float')){
   try{
    const params=defaultOceanParams();
    Object.assign(params,{windSpeed:10.6,fetchKm:9.8,waveScale:1.21,swellScale:0,choppiness:.28});
    this.sim=new OceanSim(renderer,params,{resolution:64,anisotropy:1});
    this.compute(4.7);
    this.use.value=1;
   }catch(error){
    this.dispose();
    console.warn('Wild Ridge creek: lightweight ripple fallback',error);
   }finally{renderer.setRenderTarget(restore);}
  }
  world.updateWorldMatrix(true,true);
  const fordRows=new Set<number>();
  world.traverse(o=>{
   if(o instanceof T.Mesh&&creekSurfaceKind(String(o.userData.name??o.name))==='ford')
    markBanks(o,fordRows,'ford');
  });
  const replaced=new Set<T.Material>();
  world.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   const kind=creekSurfaceKind(String(o.userData.name??o.name));
   if(!kind)return;
   if(kind!=='ford')markBanks(o,fordRows,kind);
   let material=this.byKind.get(kind);
   if(!material){
    material=new T.ShaderMaterial({
     name:'Wild Ridge creek | '+kind,
     uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),fftSlope:this.slope,fftRiffle:this.riffle,fftReach:this.reach,useFft:this.use,riverClock:this.clock,fordShelf:{value:Number(kind==='ford')},tributary:{value:Number(kind==='tributary')}},
     vertexShader:vertex,fragmentShader:fragment,fog:true,side:T.DoubleSide,transparent:true,depthWrite:false,
    });
    this.byKind.set(kind,material);
   }
   for(const m of Array.isArray(o.material)?o.material:[o.material])replaced.add(m);
   o.material=material;
  });
  world.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   for(const m of Array.isArray(o.material)?o.material:[o.material])replaced.delete(m);
  });
  for(const m of replaced)m.dispose();
 }
 private compute(dt:number){
  const sim=this.sim;
  if(!sim)return;
  const restore=this.renderer.getRenderTarget();
  try{
   sim.update(dt);
   this.fftUpdates++;
   this.reach.value=sim.slope[1];
   this.riffle.value=sim.slope[2];
   this.slope.value=sim.slope[3];
  }finally{this.renderer.setRenderTarget(restore);}
 }
 update(dt:number){
  this.clock.value+=dt;
  if(!this.sim||dt<=0)return;
  const step=this.cadence.step(dt);
  if(step!==null)this.compute(step);
 }
 inspect(){return {variants:this.byKind.size,fft:!!this.sim,fftUpdates:this.fftUpdates};}
 dispose(){
  const sim=this.sim;
  this.sim=undefined;
  if(!sim)return;
  for(const rt of [sim.h0RT,sim.ping,sim.pong,...sim.out.flat()])rt.dispose();
  for(const material of [sim.initMat,sim.evolveMat,sim.fftMat,sim.assembleMat])material.dispose();
 }
}
