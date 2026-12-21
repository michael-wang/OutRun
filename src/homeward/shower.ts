import * as T from 'three';
import {wheelWater} from './wheel-water';
import {bitumen,type Afterglow} from './afterglow';
import {stationWalk} from './places';
import {streetLights} from './network';
import {sample,point} from './route';
import {rainfront,streetPower} from './day';
import {CarRain} from './car-rain';

const {smoothstep}=T.MathUtils;
const width=128,length=2048,period=1024;

// A metre-scaled runoff mask, sampled by the road material and by swept wheel
// contacts. The same low spots survive a retry, even after the rain has stopped.
export function depressions(){
 const pixels=new Uint8Array(width*length);
 let seed=667;
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<81;i++){
  const x=(i%2?1:-1)*(i%5===0?.75+random()*1.36:3.1+random()*6.95);
  const s=random()*period,r=4+random()*12,w=.91+random()*1.45,bend=(random()-.5)*.175;
  for(let j=Math.floor((s-r)*2)-4;j<(s+r)*2+4;j++){
   const z=(j+.5)*.5-s,c=x+bend*z+.29*Math.sin(z*.45);
   for(let k=Math.max(0,Math.floor((c-w-1)*5+64));k<Math.min(width,(c+w+1)*5+64);k++){
    const d=(k+.5-64)*.2-c,t=d/w;
    const edge=(z/r)**2+t*t+.14*Math.sin(5*d+z*1.93)+.13*Math.sin(z*3.7-4*d)+.12*random();
    const index=((j+length)%length)*width+k;
    pixels[index]=Math.max(pixels[index],255*(1-smoothstep(edge,.41,1.12)));
   }
  }
 }
 return {pixels,at:(s:number,x:number)=>{
  if(Math.abs(x)>11.3)return 0;
  // Sample at texel centres with the same linear filtering and longitudinal
  // repeat as the reflection mask. A tyre can straddle a soft pool edge.
  const u=63.5+x*5,v=s*2-.5,i=Math.floor(u),j=Math.floor(v);
  const a=(j&(length-1))*width+i,b=((j+1)&(length-1))*width+i;
  const near=T.MathUtils.lerp(pixels[a],pixels[a+1],u-i);
  const far=T.MathUtils.lerp(pixels[b],pixels[b+1],u-i);
  return T.MathUtils.lerp(near,far,v-j)/255;
 }};
}

// Salt-streaked aggregate and a sheen at the very edge of the working quay.
// The racing line is dry. There is no rain buffer refresh or wheel spray here.
const saltRoad=`
 if(harbourLight>0. && vRoad.x<4600.){
  vec2 uvM=vRoad.yx;
  vec4 baseGrit=texture2D(grit,uvM/6.1);
  vec4 longGrit=texture2D(grit,uvM*vec2(.057,.012));
  float distanceToRoad=length(vRoadWorld-cameraPosition);
  float nearSalt=1.-smoothstep(42.,148.,distanceToRoad);
  float tracks=abs(fract((vRoad.y+.1)*.5)-.5);
  float grain=(baseGrit.r-.5)*.54+(longGrit.b-.5)*.24;
  float wear=1.-.14*smoothstep(.2,.47,tracks);
  vec3 tar=outgoingLight*vec3(.68,.81,.96)*wear*(.89+grain*nearSalt+.35*longGrit.g);
  // Diffuse skylight on dry asphalt. Only the seaward edge of the
  // detached fish-market lane (centre -16.15 m) catches wash water.
  tar+=vec3(.032,.048,.068)*smoothstep(7.,101.,distanceToRoad);
  if(vRoad.y < -15.6 && vRoad.x>3040. && vRoad.x<3300.){
   float quay=smoothstep(15.6,17.8,-vRoad.y)*smoothstep(3040.,3090.,vRoad.x)
              *(1.-smoothstep(3260.,3300.,vRoad.x));
   float wash=smoothstep(.49,.74,longGrit.g+.29*(baseGrit.g-.5));
   vec3 ray=reflect(normalize(vRoadWorld-cameraPosition),vec3(0.,1.,0.));
   tar=mix(tar,tar*.72+summer(ray)*.22,quay*wash);
  }
  outgoingLight=mix(outgoingLight,tar,harbourLight);
 }`;
// Microtexture only. Keep the accepted dry line, grade and spray masks.
const openRoad=`
 float openAmount=(journey.x+journey.y)*(1.-harbourLight)*(1.-film);
 if(openAmount>.001){
  vec2 st=vRoad.yx;
  vec3 speck=texture2D(grit,st*.32).rgb;
  float patina=texture2D(grit,st*vec2(.086,.031)).g;
  float nearRoad=1.-smoothstep(54.,154.,length(vRoadWorld-cameraPosition));
  float tire=1.-smoothstep(.09,.48,abs(abs(mod(st.x+2.,4.)-2.)-1.12+.09*patina));
  float fade=.87+nearRoad*(.48*(speck.r-.5)+.29*(patina-.5)-.102*tire);
  vec3 tar=outgoingLight*vec3(.68,.81,.96)*fade;
  tar+=vec3(.038,.057,.081)*smoothstep(7.,101.,length(vRoadWorld-cameraPosition));
  tar+=journey.x*vec3(.077,.038,.012)*(.79+patina)*smoothstep(4.,12.,abs(st.x));
  outgoingLight=mix(outgoingLight,tar,openAmount);
 }`;
const wetCode=`
 if(film>.001){
 vec2 st=vRoad;
 float wet=film*(1.-smoothstep(12948.,12972.,st.x)*(1.-smoothstep(13228.,13255.,st.x)));
 vec3 viewDir=normalize(vRoadWorld-cameraPosition);
 float distanceFade=1.-smoothstep(34.,145.,length(vRoadWorld-cameraPosition));
 float pool=texture2D(lows,vec2(.5+st.y/25.6,st.x/1024.)).r*(1.-smoothstep(11.,11.3,abs(st.y)));
 vec2 noiseUV=fract(vRoadWorld.xz*vec2(.71,.89));
 float grain=fract(52.982*fract(dot(floor(vRoadWorld.xz*26.),vec2(.06711,.00583))));
 vec2 ripple=vec2(sin(st.x*5.6+st.y*2.5),sin(st.y*10.+st.x*3.8))*.0015;
 ripple+=shower*vec2(sin(noiseUV.x*22.+age*7.),cos(noiseUV.y*27.+age*8.))*.0031;
 float waterPatch=smoothstep(.18,.78,pool+.18*(grain-.5));
 float f=pow(clamp(1.-abs(dot(viewDir,roadUp)),0.,1.),4.);
 vec3 sky=mix(tone,vec3(.22,.36,.5),clamp(abs(dot(viewDir,roadUp)),0.,1.));
 vec3 ray=reflect(viewDir,roadUp);
 sky+=vec3(1.,.55,.24)*pow(clamp(dot(ray,sunDir),0.,1.),225.)*1.42;
 vec4 p=projectRoad*vec4(vRoadWorld,1.);
 vec2 uv=.5+.5*p.xy/max(.01,p.w);
 vec2 smear=vec2(.0008,.012)*(1.-waterPatch*.8);
 uv+=ripple+smear*(grain-.5);
 vec4 reflected=texture2D(port,uv)*.6+.2*(texture2D(port,uv+smear)+texture2D(port,uv-smear));
 vec2 border=smoothstep(vec2(0.),vec2(.04),min(uv,1.-uv));
 vec3 mirror=mix(sky,reflected.rgb*.84,border.x*border.y*reflected.a);
 float gloss=mix(.13+.25*f,.64+.18*f,waterPatch)*distanceFade;
 // Keep window colours in the low-resolution mirror. Bright panes stand out
 // against darker wet asphalt even outside the deep puddles.
 float pane=smoothstep(.66,.96,max(reflected.r,reflected.g))*reflected.a;
 mirror+=reflected.rgb*pane*power*1.85;
 vec3 soaked=outgoingLight*(.59+.10*grain);
 if(power>.001){
  float glint=0.;
  for(int i=0;i<8;i++){
   vec3 toLamp=bulb[i].xyz-vRoadWorld;
   float d2=max(1.,dot(toLamp,toLamp));
   vec3 L=toLamp*inversesqrt(d2);
   vec3 diff=L-ray;
   float high=dot(diff,roadUp);
   vec3 spread=diff-high*roadUp;
   float blur=mix(1.,.36,waterPatch);
   float radius=(dot(spread,spread)*560.+high*high*55.)/blur;
   float spec=1./(1.+radius);
   glint+=bulb[i].w*(spec*spec*(.57+grain*1.24)+.075*max(0.,1.-d2/232.));
  }
  vec3 warm=vec3(1.,.51,.16)*glint*distanceFade*power;
  soaked+=warm;
  mirror+=warm*1.26;
 }
 outgoingLight=mix(outgoingLight,mix(soaked,mirror,gloss),wet);
 }
`;

// The shared player car uses layer 2 for its dynamic shadow. Keep its
// high-detail body out of the small street/traffic reflection pass.
export const reflectionLayer=4;
export function shower(scene:T.Scene,renderer:T.WebGLRenderer,look?:Afterglow){
 const carRain=new CarRain();
 const compact=matchMedia('(pointer: coarse)').matches;
 const ground=depressions();
 // The post stands on banked ground, but its arm is horizontal in world space.
 const lamps=Array.from(streetLights()).filter(v=>v.on).map(({s,x,arm})=>{
  const p=point(s,x+arm);p.y=point(s,x).y+9.49;
  return {s,p};
 });
 const bulbs=Array.from({length:8},()=>new T.Vector4());
 // A single batch of soft halos. The mirror gets the fixtures, not a second set of halos.
 const halos=new T.BufferGeometry();
 halos.setAttribute('position',new T.Float32BufferAttribute(lamps.flatMap(l=>l.p.toArray()),3));
 const power={value:0},resolution={value:1};
 const glow=new T.Points(halos,new T.ShaderMaterial({
  uniforms:{power,resolution},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`uniform float power,resolution; varying float gain;
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*v;
    gain=power*(1.-smoothstep(88.,238.,length(v.xyz)));
    gl_PointSize=clamp(6.5*resolution/max(2.,-v.z),1.,200.);
   }`,
  fragmentShader:`varying float gain;
   void main(){
    vec2 q=gl_PointCoord-.5;
    float a=max(0.,1.-length(q)*2.);
    gl_FragColor=vec4(1.,.68,.32,gain*(.48*a*a*a+smoothstep(.85,1.,a)));
   }`
 }));
 scene.add(glow);
 const lows=new T.DataTexture(ground.pixels,width,length,T.RedFormat);
 lows.wrapT=T.RepeatWrapping;lows.magFilter=lows.minFilter=T.LinearFilter;lows.needsUpdate=true;
 const target=new T.WebGLRenderTarget(compact?224:448,compact?128:252);
 const view=new T.PerspectiveCamera(64,1,.3,compact?139:212);
 view.layers.set(reflectionLayer);
 const up=new T.Vector3(0,1,0),mirrorPoint=new T.Vector3(),reflectedAim=new T.Vector3(),forward=new T.Vector3();
 const uniforms={...look?.uniforms,power,bulb:{value:bulbs},film:{value:0},shower:{value:0},age:{value:0},lows:{value:lows},
  tone:{value:new T.Color()},sunDir:{value:new T.Vector3()},roadUp:{value:up},
  projectRoad:{value:new T.Matrix4()},port:{value:target.texture}};
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  const vary='varying vec3 vRoadWorld; varying vec2 vRoad;\n';
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vRoadWorld=position;vRoad=uv;');
  const paving=look?'vec3 dryPaving=outgoingLight; if(dusk < .999){'+wetCode+'}\n'+bitumen+(look.harbour?saltRoad:'')+(look.journey?openRoad:''):wetCode;
  shader.fragmentShader=(look?look.radiance+'\nuniform sampler2D grit;\n':'')+vary+`uniform float film,shower,age,power; uniform vec4 bulb[8];
   uniform vec3 roadUp,sunDir,tone; uniform mat4 projectRoad;
   uniform sampler2D port,lows;\n`+shader.fragmentShader.replace('#include <opaque_fragment>',paving+'\n#include <opaque_fragment>');
 };
 const spray=wheelWater(ground.at,compact);
 scene.add(spray.mesh,spray.lens);
 const count=compact?515:970,points=new Float32Array(count*6);
 const drops=new T.BufferGeometry();
 drops.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
 const seeds=new Float32Array(count*3);
 for(let i=0;i<seeds.length;i++)seeds[i]=Math.sin(i*2531.272)*731.741;
 const veil=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xe1f7ff,transparent:true,opacity:0,depthWrite:false}));
 veil.frustumCulled=false;veil.visible=false;scene.add(veil);
 function rain(camera:T.PerspectiveCamera,elapsed:number,speed:number,amount:number){
  veil.visible=amount>.01;if(!veil.visible)return;
  veil.material.opacity=.215*amount+.062*(look?.uniforms.storm.value??0)*Math.sqrt(amount);
  camera.getWorldDirection(forward);
  const p=camera.position,wrap=(n:number,w:number)=>n-w*Math.floor(n/w);
  for(let j=0;j<count;j++){
   const i=j*6,span=.009+.011*(j%7)/7;
   const x=wrap(seeds[3*j]+elapsed*4-p.x,32)-16;
   const z=wrap(seeds[3*j+1]-p.z,32)-16;
   const y=wrap(seeds[3*j+2]-elapsed*(19+(j%5))-p.y,15)-5;
   points[i]=x+p.x;points[i+1]=p.y+y;points[i+2]=z+p.z;
   points[i+3]=points[i]+(forward.x*speed-4)*span;
   points[i+4]=points[i+1]+span*21;
   points[i+5]=points[i+2]+forward.z*speed*span;
  }
  drops.attributes.position.needsUpdate=true;
 }
 let last=-1,refreshed=false;
 function reflect(camera:T.PerspectiveCamera,s:number,time:number,prepare?:readonly (T.Object3D|undefined)[]){
  // A frame slipping to 33 ms must not make every subsequent frame pay
  // for a mirror. Keep the previous projection with its matching texture.
  if(compact&&time>last&&(time-last<.031||refreshed&&time-last<.064)){
   refreshed=false;
   return;
  }
  refreshed=true;
  last=time;
  const p=sample(s+9),c=Math.cos(p.h),b=Math.sin(p.h);
  up.set(-p.bank*c-p.g*b,1,-p.bank*b+p.g*c).normalize();
  mirrorPoint.set(p.x,p.y,p.z);
  view.position.copy(camera.position).sub(mirrorPoint).reflect(up).add(mirrorPoint);
  view.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(up).negate();
  camera.getWorldDirection(reflectedAim).reflect(up).add(view.position);
  view.lookAt(reflectedAim);view.aspect=camera.aspect;view.fov=camera.fov+6;
  view.updateProjectionMatrix();view.updateMatrixWorld();
  uniforms.projectRoad.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
  const shadow=renderer.shadowMap.enabled,alpha=renderer.getClearAlpha();
  renderer.shadowMap.enabled=false;renderer.setClearAlpha(0);renderer.setRenderTarget(target);
  try{
   renderer.render(scene,view);
   // Mirror programs depend on the bound target, shadow state and mirror
   // lighting. Start every compile before restoring the main pass in finally.
   if(prepare)return Promise.all(prepare.map(o=>o&&renderer.compileAsync(o,view,scene)));
  }finally{
   renderer.setRenderTarget(null);renderer.setClearAlpha(alpha);renderer.shadowMap.enabled=shadow;
  }
 }
 return {mat,attachCar:(car:T.Object3D)=>carRain.attach(car),
  // Compile the shadow-free reflection variants on the starting grid. The
  // first rain film only appears halfway through the full-length run.
  warm(camera:T.PerspectiveCamera,s:number,...vehicles:(T.Object3D|undefined)[]){
   // End on the mirror pass. The next grid frame must also exercise the
   // transition back to a shadowed camera, just like the first wet frame.
   const streaks=renderer.compileAsync(veil,camera,scene),halos=renderer.compileAsync(glow,camera,scene);
   const water=[spray.mesh,spray.lens].map(obj=>renderer.compileAsync(obj,camera,scene));
   const ready=reflect(camera,s,0,vehicles);last=-1;
   return Promise.all([streaks,halos,...water,ready]);
  },
  reset(){last=-1;refreshed=false;spray.clear();veil.visible=false;carRain.reset()},
  inspect:()=>({...spray.inspect(),film:uniforms.film.value,rain:uniforms.shower.value}),
  update(camera:T.PerspectiveCamera,s:number,time:number,speed:number,enabled:boolean,
    contacts:Parameters<typeof spray.update>[3],sun:T.Vector3,horizon:T.Color,normal:T.Vector3,heading:number){
   const {rain:amount,wet}=rainfront(s,enabled);
   uniforms.shower.value=amount;uniforms.film.value=wet;uniforms.age.value=time;
   uniforms.tone.value.copy(horizon);uniforms.sunDir.value.copy(sun);
   const squall=look?.uniforms.storm.value??0;
   const sheltered=squall*smoothstep(Math.abs(s-stationWalk),2,6)+(1-squall);
   const exposure=(amount+squall*(Math.sqrt(amount)-amount))*sheltered;
   rain(camera,time,speed,exposure);
   carRain.update(s,time,speed,exposure,enabled);
   power.value=streetPower(s,enabled);resolution.value=renderer.domElement.height;
   glow.visible=power.value>.001;
   if(wet>.002){
    // At most four pairs of lights contribute. Fade both ends of the
    // selection window before reusing each slot, including on a mobile GPU.
    let j=0;
    for(const {s:at,p} of lamps){
     const gap=at-s;
     if(gap< -22||gap>112)continue;
     bulbs[j++].set(p.x,p.y,p.z,smoothstep(gap,-22,0)*(1-smoothstep(gap,82,112)));
     if(j===bulbs.length)break;
    }
    for(;j<bulbs.length;j++)bulbs[j].w=0;
    reflect(camera,s,time);
   }
   spray.update(time,speed,wet,contacts,normal,horizon,squall,power.value,sun,heading,exposure);
  }};
}
