import * as THREE from 'three';
const POOL=192;
const SPARK_LIFETIME=.64;
const STONE_LIFETIME=.50;
const DUST_LIFETIME=.22;
const SCRAPE_INTERVAL=.045;
const FLASH_LIFETIME=.105;
export type ContactParticles='metal'|'stone'|'concrete'|'soft';
/** Fixed pool, a single draw, and a short burst window owned by the contact episode. */
export class ImpactSparks {
 private positions=new Float32Array(POOL*3);private alpha=new Float32Array(POOL);private style=new Float32Array(POOL);private streak=new Float32Array(POOL*3);private lane=new Float32Array(POOL*2);private roadSpeed=new Float32Array(POOL);private floor=new Float32Array(POOL);private velocity=new Float32Array(POOL*3);private born=new Float64Array(POOL).fill(-100);
 private geometry=new THREE.BufferGeometry();private mesh:THREE.Points;private materialKind:ContactParticles='metal';private cursor=0;private time=0;private emission=0;private flash?:THREE.Mesh;private flashBorn=-100;private flashStrength=0;
 constructor(scene:THREE.Scene,private vehicle=false,occlude=!vehicle){
  this.geometry.setAttribute('position',new THREE.BufferAttribute(this.positions,3).setUsage(THREE.DynamicDrawUsage));this.geometry.setAttribute('alpha',new THREE.BufferAttribute(this.alpha,1).setUsage(THREE.DynamicDrawUsage));
  this.geometry.setAttribute('style',new THREE.BufferAttribute(this.style,1).setUsage(THREE.DynamicDrawUsage));
  this.geometry.setAttribute('trail',new THREE.BufferAttribute(this.streak,3).setUsage(THREE.DynamicDrawUsage));
  this.mesh=new THREE.Points(this.geometry,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:occlude,blending:THREE.AdditiveBlending, vertexShader:`
   attribute float style;attribute float alpha;attribute vec3 trail;
   varying float fade;varying float kind;varying vec2 axis;varying float shape;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    vec4 end=projectionMatrix*(p+modelViewMatrix*vec4(trail.x,0.,trail.y,0.));
    gl_Position=projectionMatrix*p;
    vec2 d=end.xy/max(end.w,.01)-gl_Position.xy/max(gl_Position.w,.01);
    axis=length(d)>.0001?normalize(d):vec2(1.,0.);
    shape=trail.z;kind=style;fade=alpha;
    float depth=max(1.,-p.z);
    gl_PointSize=style>1.5?clamp((126.+128.*shape)/depth,4.,21.):clamp(62./depth,1.,5.);
   }`,fragmentShader:`
   varying float fade;varying float kind;varying vec2 axis;varying float shape;
   void main(){
    vec2 q=(vec2(gl_PointCoord.x,1.-gl_PointCoord.y)-.5)*2.;
    vec2 p=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x)));
    float r=length(p);
    if(kind<1.5){
     float a=(1.-smoothstep(.18,.88,r))*fade;
     if(a<.01)discard;
     gl_FragColor=vec4(kind<.5?vec3(.20,.22,.20):vec3(.33,.34,.29),a);
     return;
    }
    float line=length(vec2(p.x,p.y*(1.25+4.8*shape)));
    float halo=(1.-smoothstep(.22,.86,line))*.46;
    float core=1.-smoothstep(.10,.61,line);
    float glow=(1.-smoothstep(.16,.79,r))*.16;
    float a=min(1.,halo+core*.92+glow)*fade;
    if(a<.012)discard;
    vec3 gold=mix(vec3(1.,.40,.018),vec3(1.,.89,.24),core*.87+shape*.065);
    gl_FragColor=vec4(gold*(kind>2.5?1.62:1.34),a);
   }`}));this.mesh.name=vehicle?'vehicle-sparks':'rail-sparks';if(vehicle)this.mesh.renderOrder=6;this.mesh.frustumCulled=false;scene.add(this.mesh);
  {this.flash=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthTest:occlude,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{alpha:{value:0},size:{value:1}},vertexShader:'uniform float size;varying vec2 uvFlash;void main(){uvFlash=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(size,size*.28);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float alpha;varying vec2 uvFlash;void main(){float r=length((uvFlash-.5)*2.);float edge=1.-smoothstep(.0,1.,r);gl_FragColor=vec4(1.,mix(.24,.95,edge),.08,edge*edge*alpha);}' }));this.flash.name='vehicle-impact-flash';this.flash.renderOrder=5;this.flash.frustumCulled=false;this.flash.visible=false;scene.add(this.flash);}
 }
 clear(){this.born.fill(-100);this.alpha.fill(0);this.cursor=this.time=this.emission=0;this.mesh.visible=false;this.flashBorn=-100;if(this.flash)this.flash.visible=false;}
 /** One contact burst: subsequent frames only age the particles, never emit at a stale point. */
 burst(time:number,origin:THREE.Vector3,right:THREE.Vector3,tangent:THREE.Vector3,strength:number,kind:ContactParticles='metal',carry=0,fan=0,scrape=false){
  this.materialKind=kind;
  const bright=kind==='metal'||kind==='stone';
  const style=kind==='metal'?3:kind==='stone'?2:kind==='concrete'?1:0;
  if(bright&&!scrape){this.flashBorn=time;this.flashStrength=strength;this.flash?.position.copy(origin);}
  const nParticles=scrape?6+Math.round(8*strength):kind==='metal'?38+Math.round(24*strength):kind==='stone'?24+Math.round(17*strength):kind==='concrete'?4+Math.round(5*strength):2+Math.round(3*strength);
  const tx=tangent.x,tz=tangent.z,scale=1/Math.max(.001,Math.hypot(tx,tz));
  const fx=tx*scale,fz=tz*scale;
  for(let n=0;n<nParticles;n++){
   const i=this.cursor++%POOL,a=i*2.399,u=(i%17)/16,shape=(i%7)/6;
   // All bright flecks lag the car. Some drift back slowly and read as flecks;
   // others trail off faster. A slight wide fan exposes a rear impact from chase view.
   const lag=bright?4+u*u*19+strength*4:.6+i%3;
   const initial=bright?.012+shape*.036:0;
   const out=(Math.cos(a)*(3.1+u*5.5)+fan*4)*(bright?1:.36);
   const vx=right.x*out-fx*lag,vz=right.z*out-fz*lag;
   this.style[i]=style;this.lane[i*2]=fx;this.lane[i*2+1]=fz;this.roadSpeed[i]=bright?Math.max(0,carry):0;
   this.streak[i*3]=vx;this.streak[i*3+1]=vz;this.streak[i*3+2]=shape;
   this.positions[i*3]=origin.x+vx*initial;this.positions[i*3+1]=origin.y;
   this.positions[i*3+2]=origin.z+vz*initial;
   this.floor[i]=origin.y-.43;
   this.velocity[i*3]=vx;this.velocity[i*3+1]=bright?Math.sin(a)*1.25+shape*(scrape?1:2.1):.12;this.velocity[i*3+2]=vz;this.born[i]=time;
  }
 }
 update(time:number,origin:THREE.Vector3,right:THREE.Vector3,tangent:THREE.Vector3,strength:number,playerRoadSpeed=Infinity){
  const dt=Math.max(0,Math.min(.1,time-this.time));this.time=time;this.emission+=dt;
  if(!this.vehicle&&strength>0&&this.emission>=SCRAPE_INTERVAL){this.emission=0;this.burst(time,origin,right,tangent,strength,'metal',0,-.45);}
  let count=0;for(let i=0;i<POOL;i++){const age=time-this.born[i],style=this.style[i],life=style===3?SPARK_LIFETIME:style===2?STONE_LIFETIME:DUST_LIFETIME;this.alpha[i]=age>=0&&age<life?Math.min(1,(1-age/life)*(style>1?1.68:1)):0;if(this.alpha[i]<=0)continue;count++;
   const carry=Math.min(this.roadSpeed[i],Math.max(0,playerRoadSpeed));
   this.positions[i*3]+=(this.velocity[i*3]+this.lane[i*2]*carry)*dt;
   const y=i*3+1;
   this.positions[y]+=this.velocity[y]*dt;
   if(style>1){
    this.velocity[y]-=13*dt;
    if(this.positions[y]<this.floor[i]){
     this.positions[y]=this.floor[i];this.velocity[y]=Math.abs(this.velocity[y])*.36;
     this.velocity[y-1]*=.78;this.velocity[y+1]*=.78;
    }
    this.alpha[i]*=.9+.10*Math.sin(age*37+i);
   }
   this.positions[i*3+2]+=(this.velocity[i*3+2]+this.lane[i*2+1]*carry)*dt;}
  if(this.flash){const age=time-this.flashBorn;this.flash.visible=age>=0&&age<FLASH_LIFETIME;const uniforms=(this.flash.material as THREE.ShaderMaterial).uniforms;uniforms.alpha.value=(.43+.41*this.flashStrength)*Math.max(0,1-age/FLASH_LIFETIME);uniforms.size.value=.4+.3*this.flashStrength;}
  this.mesh.visible=count>0;if(count>0){this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.alpha.needsUpdate=true;this.geometry.attributes.style.needsUpdate=true;this.geometry.attributes.trail.needsUpdate=true;}
 }
 /** Let the real WebGL pass allocate both draw paths behind the loading card.
  * The weights are zero, so no flash or speck is ever visible. */
 prepareFirstDraw(inView:THREE.Vector3){
  const visible=this.mesh.visible,initial=this.positions.slice(0,3),alpha=this.alpha[0];
  const fp=this.flash?.position.clone(),fv=this.flash?.visible;
  const uniform=(this.flash?.material as THREE.ShaderMaterial|undefined)?.uniforms.alpha;
  const oldFlashAlpha=uniform?.value;
  inView.toArray(this.positions,0);this.alpha[0]=0;this.mesh.visible=true;
  if(this.flash){this.flash.position.copy(inView);this.flash.visible=true;}
  if(uniform)uniform.value=0;
  this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.alpha.needsUpdate=true;
  return ()=>{
   this.mesh.visible=visible;this.positions.set(initial);this.alpha[0]=alpha;
   if(this.flash&&fp){this.flash.position.copy(fp);this.flash.visible=!!fv;}
   if(uniform)uniform.value=oldFlashAlpha;
   this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.alpha.needsUpdate=true;
  };
 }
 inspect(){return {particles:this.alpha.filter(a=>a>0).length,capacity:POOL,flash:this.flash?.visible??false,material:this.materialKind};}
 dispose(){if(this.flash){this.flash.removeFromParent();this.flash.geometry.dispose();(this.flash.material as THREE.Material).dispose();}this.mesh.removeFromParent();this.geometry.dispose();(this.mesh.material as THREE.Material).dispose();}
}

/** Warm the same material and buffer instances used for real collisions. */
export function warmImpactSparks(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera,...effects:ImpactSparks[]){
 const probe=camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(Math.max(3,('near' in camera?Number(camera.near):0)+1)).add(camera.getWorldPosition(new THREE.Vector3()));
 const restore=effects.map(effect=>effect.prepareFirstDraw(probe));
 try{renderer.render(scene,camera);}finally{for(const undo of restore)undo();}
}
