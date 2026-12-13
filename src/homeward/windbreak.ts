import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {point} from './route';
import type {Afterglow} from './afterglow';
import {turf} from './meadow';

// Broad brush-like slope variation, then a finer layer of dry grass over dark ground.
// The source mesh, its colours and its normals are those of the accepted island.
export function slopes(look:Afterglow){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const ground=look.journey?turf():null;
 m.addEventListener('dispose',()=>ground?.dispose());
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,look.uniforms);
  shader.uniforms.turf={value:ground};
  shader.vertexShader='varying vec3 hill;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n hill=position;');
  shader.fragmentShader='uniform float dusk; uniform sampler2D turf, grit; varying vec3 hill;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   ${look.canopy?`
   float grass=smoothstep(.004,.029,diffuseColor.g-diffuseColor.r)*smoothstep(.012,.064,diffuseColor.g-diffuseColor.b);
   if(grass>.0){
    vec2 meadowUV=hill.xz+hill.y*vec2(.4,.17);
    float broad=texture2D(grit,meadowUV*.006).g;
    float pastureTint=texture2D(grit,meadowUV*.042).g;
    vec3 stroke=texture2D(grit,meadowUV*vec2(.135,.092)).rgb;
    float wind=texture2D(grit,meadowUV.yx*.29).b;
    float warmth=smoothstep(.28,.75,.46*broad+.37*pastureTint+.17*stroke.g);
    vec3 dye=mix(vec3(.21,.65,.86),vec3(1.24,1.21,.57),warmth);
    float grassLight=.5+.33*stroke.g+.45*stroke.b+.24*wind;
    outgoingLight=mix(outgoingLight,outgoingLight*dye*grassLight,grass*(1.-dusk));
   }`:''}
   ${look.journey?`
   if(grass>0.){
    // Two different bearings break up long streaks across steep cuts.
    vec2 field=hill.xz+hill.y*vec2(.18,.65);
    float stalk=texture2D(turf,field*.071).r;
    float clump=texture2D(turf,mat2(.8,.6,-.6,.8)*field*.023).r;
    float moss=texture2D(grit,field*.018).g;
    float detail=clamp((stalk-.53)*1.36+(clump-.53)*.78,-.48,.57);
    float grove=smoothstep(4000.,4600.,-hill.z)*(1.-smoothstep(5100.,5550.,-hill.z));
    vec3 tips=mix(vec3(1.1,1.,.8),vec3(.84,1.06,1.04),grove);
    if(hill.x< -600.)tips=vec3(1.23,1.03,.73);
    outgoingLight*=mix(vec3(1.),tips*(.94+.21*moss+detail),grass*(1.-.63*dusk));
   }
   if(hill.x< -2230.&&hill.z< -3270.){
    vec2 reef=hill.xz*vec2(.89,.96)+hill.y*vec2(.29,.81);
    float fleck=texture2D(grit,reef*.16).g;
    float bed=texture2D(grit,vec2(dot(hill.xz,vec2(.11,.31)),hill.y+hill.x*.078+3.*fleck)*.095).b;
    float wet=1.-smoothstep(1.,8.,hill.y);
    outgoingLight*=mix(vec3(.39,.317,.44),vec3(1.48,1.06,.81),bed*.59+.67*fleck);
    outgoingLight=mix(outgoingLight,outgoingLight*.37+vec3(.006,.015,.037),wet);
   }`:''}
   if(dusk>0.){
    vec2 p=hill.xz+hill.y*vec2(.64,.14);
    float band=texture2D(grit,p*.0027).g;
    float tufts=texture2D(grit,p*.019).g;
    float wind=texture2D(grit,p*.041).b;
    float meadow=smoothstep(.12,.91,.85*band+.49*tufts+.27*wind-.26);
    vec3 tint=mix(vec3(.225,.62,1.08),vec3(1.38,1.19,.85),meadow);
    float green=smoothstep(.0,.059,diffuseColor.g-diffuseColor.b);
    outgoingLight=mix(outgoingLight,outgoingLight*tint+vec3(.008,.008,.02),dusk*green);
   }
   #include <opaque_fragment>`);
  // Exponential fog used to paint the entire distant massif a single
  // colour. Thin the column above the valley and retain ridge contrast
  // at the horizon. Use radial distance so looking sideways stays stable.
  if(look.journey)shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
   #ifdef USE_FOG
    float rangeM=length(hill-cameraPosition);
    float high=smoothstep(32.,480.,hill.y);
    float column=rangeM*fogDensity*(1.-.34*high);
    float tau=column*column;
    float veil=1.-exp(-tau/(1.+.63*tau));
    vec3 haze=fogColor*(1.-.23*high);
    float sunward=dot(normalize(cross(dFdx(hill),dFdy(hill))),vec3(.54,.23,.63));
    haze*=1.+.19*(sunward-.21)*smoothstep(480.,1700.,rangeM);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,veil);
   #endif`);

 };
 return m;
}

// An opaque crown is a cluster of wind-shaped lobes. Dye the lower edges cool
// and the topmost west-facing tips warm. One mesh, no cutout cards or alpha layers.
function crown(lobes:number){
 const pieces:T.BufferGeometry[]=[];
 for(let j=0;j<lobes;j++){
  const a=j*2.4,d=j>5?.43:j?.32:0;
  const g=new T.IcosahedronGeometry(j>5?.138:j?.255:.45,0);
  g.rotateY(a);g.scale(1.12,.81,.96);
  g.translate(Math.cos(a)*d,.13*Math.sin(a*3)+(j>5?.155:.04),Math.sin(a)*d);
  const p=g.getAttribute('position'),rgb=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const glint=T.MathUtils.smoothstep(.8*y-.29*x+.14*z+.06*Math.sin(a*7),-.28,.52);
   p.setX(i,x+.43*y);
   const c=new T.Color(0x162834).lerp(new T.Color(0x547953),glint*glint);
   c.lerp(new T.Color(0xf7b84e),Math.pow(glint,8)*.8).toArray(rgb,3*i);
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3));pieces.push(g);
 }
 return mergeGeometries(pieces);
}
export function windbreak(scene:T.Scene,raw:Float32Array,compact:boolean){
 const material=new T.MeshBasicMaterial({vertexColors:true});
 const line=Array.from({length:100},(_,i)=>point(17300+i*16));
 const trees:number[][]=[];
 let seed=119;
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 // Sample the actual terrain triangles. Skip rock, the route, town lots, windmills
 // and the temple court. Keep the open pasture in the valleys between belts.
 for(let i=0;i<raw.length;){
  const nv=raw[i++],ni=raw[i++];
  for(let j=0;j<nv;j++,i+=4){
   const x=raw[i],y=raw[i+1],z=raw[i+2],c=raw[i+3];
   if(x< -1750||x> -848||z< -3210||z> -2255||y<15||((c>>8)&255)<(c>>16))continue;
   const density=Math.sin(x*.017+z*.049)+.73*Math.sin(z*.107-y*.045)+Math.cos(x*.042);
   if(next()>.012+.104*Math.max(0,density-.15))continue;
   if(line.some((p,n)=>(p.x-x)**2+(p.z-z)**2<(n<20?34:n<31?48:97)**2))continue;
   const width=5+next()*11;
   trees.push([x,y+width*.095,z,width,next(),next()]);
  }
  i+=ni;
 }
 const near=crown(compact?5:11),far=crown(2);
 let mesh:T.InstancedMesh|undefined;
 function update(s:number){
  if(s<15100||s>19000){
   if(mesh){mesh.removeFromParent();mesh.dispose();mesh=undefined}
   return;
  }
  if(!mesh){
   mesh=new T.InstancedMesh(far,material,trees.length);
   const o=new T.Object3D(),c=new T.Color();
   trees.forEach(([x,y,z,w,t,f],i)=>{
    o.position.set(x,y,z);o.rotation.y=t*1.52-.7;
    o.scale.set(w,w*(.52+t*.72),w*.88);o.updateMatrix();
    mesh!.setMatrixAt(i,o.matrix);
    mesh!.setColorAt(i,c.setRGB(.58+f*.62,.67+f*.47,.79+f*.23));
   });
   mesh.name='風口庄 · 海岸防風林';scene.add(mesh);
  }
  mesh.geometry=s>16500&&s<18530?near:far;
 }
 return {update,near,far,material};
}
