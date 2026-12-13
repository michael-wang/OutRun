import * as T from 'three';
import {rainfront} from './day';

// Two soft low beams in car coordinates. Wide weak spill reaches retroreflectors
// well outside the pool on the pavement. No extra shadow or light pass.
const beam=`
uniform float lampPower;
uniform vec3 lampOrigin,lampAxis,lampRight,lampUp;
varying vec3 vLampPoint;
vec2 illuminate(){
 vec3 p=vLampPoint-lampOrigin;
 float z=dot(p,lampAxis),y=dot(p,lampUp),x=abs(dot(p,lampRight));
 float scope=lampPower*smoothstep(.2,3.3,z)*(1.-smoothstep(58.,105.,z));
 float spread=.82+z*.25;
 float twin=1.-smoothstep(.12,1.,abs(x-.77-.073*z)/spread);
 float cut=1.-smoothstep(.12,1.+.042*z,y+.011*z);
 float low=twin*cut*(1.-smoothstep(9.,45.,z));
 float verge=(1.-smoothstep(.22,.62,x/max(z+5.,1.)))*(1.-smoothstep(3.2,6.6,abs(y)));
 return scope*vec2(low,verge);
}
`;
const response={
 pavement:'outgoingLight += vec3(.18,.16,.113)*pool.x;',
 hardware:`
  float foil=smoothstep(.29,.67,diffuseColor.r);
  outgoingLight+=diffuseColor.rgb*vec3(1.,.95,.76)*foil*(.56*pool.y+.82*pool.x);`,
 signs:`
  float foil=smoothstep(.57,.84,diffuseColor.r);
  outgoingLight+=diffuseColor.rgb*vec3(1.,1.,.78)*foil*(1.98*pool.y+.5*pool.x);`,
 panel:'outgoingLight+=diffuseColor.rgb*pool.y*1.32;'
};
export function headlamps(){
 const axis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),origin=new T.Vector3();
 const power={value:0};
 const values={lampPower:power,lampOrigin:{value:origin},lampAxis:{value:axis},lampRight:{value:right},lampUp:{value:up}};
 const treated=new WeakSet<T.Material>();
 let idle:number|undefined;
 return {
  update(car:T.Object3D,s:number,enabled:boolean,evening=false){
   power.value=Math.max(T.MathUtils.smoothstep(rainfront(s,enabled).cloud,.2,.69),evening?T.MathUtils.smoothstep(s,19300,20830):0);
   const bulb=car.userData.optionBLights.front as T.MeshStandardMaterial;
   idle??=bulb.emissiveIntensity;
   bulb.emissiveIntensity=idle+power.value*3;
   axis.set(0,0,1).applyQuaternion(car.quaternion);
   right.set(-1,0,0).applyQuaternion(car.quaternion);
   up.set(0,1,0).applyQuaternion(car.quaternion);
   origin.copy(car.position).addScaledVector(axis,2.28).addScaledVector(up,.58);
   return power.value;
  },
  receive(m:T.Material,kind:keyof typeof response){
   if(treated.has(m))return;
   treated.add(m);
   const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-headlight-'+kind;
   m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    Object.assign(shader.uniforms,values);
    shader.vertexShader='varying vec3 vLampPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec4 lampVertex=vec4(transformed,1.);
     #ifdef USE_INSTANCING
      lampVertex=instanceMatrix*lampVertex;
     #endif
     vLampPoint=(modelMatrix*lampVertex).xyz;`);
    shader.fragmentShader=beam+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(lampPower>.001){
      vec2 pool=illuminate();
      ${response[kind]}
     }
     #include <opaque_fragment>`);
   };
  }
 };
}
export type Headlamps=ReturnType<typeof headlamps>;
