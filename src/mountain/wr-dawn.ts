import * as T from 'three';

// Single uniform shared by Wild Ridge materials. The dawn-mist controller
// updates it with local terrain pockets; other tracks never install it.
export const localDawnHumidity={value:0};
export const solar=new T.Vector3(.67,.145,.73).normalize();
// Meshes can reuse a material across scenes. Installing another compile hook
// would declare the same fog varying twice on the next trip.
const dawnMaterials=new WeakSet<T.Material>();
/** A Wild Ridge-only time of day, independent of road/scenery production. */
export function setWildRidgeDawn(scene:T.Scene,signal:AbortSignal){
 if(signal.aborted)return;
 localDawnHumidity.value=0;
 scene.background=new T.Color('#bbcad4');
 scene.fog=new T.Fog('#c8d2d4',355,2830);
 for(const o of scene.children){
  if(o instanceof T.DirectionalLight){o.position.copy(solar).multiplyScalar(100);o.color.set('#ffcb87');o.intensity=2.72;}
  if(o instanceof T.HemisphereLight){o.color.set('#bfdafa');o.groundColor.set('#64685b');o.intensity=1.16;}
 }
 const sky=scene.getObjectByName('canyon warm sky');
 if(sky instanceof T.Mesh && sky.material instanceof T.ShaderMaterial){
  sky.material.uniforms.wrSun={value:solar};
  sky.material.fragmentShader=`
varying vec3 ray; uniform vec3 wrSun;
float hash21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);}
float clouds(vec2 p){return noise2(p)*.59+noise2(p*2.27+8.1)*.27+noise2(p*4.37-6.3)*.14;}
void main(){
 vec3 d=normalize(ray);float h=max(d.y,0.);float facing=max(0.,dot(d,wrSun));
 vec3 col=mix(vec3(.60,.66,.68),vec3(.085,.245,.47),pow(smoothstep(0.,.67,h),.55));
 float warm=pow(facing,7.)*exp(-abs(h-.105)*6.0);
 col+=vec3(.44,.228,.087)*warm;
 vec2 p=d.xz/(h+.16);p=mat2(.47,.82,-.82,.47)*p;
 float b=clouds(p*vec2(1.3,3.0)+vec2(7.3,1.5));
 float m=smoothstep(.555,.75,b)*smoothstep(.010,.069,h)*(1.-smoothstep(.34,.62,h));
 vec3 cloud=mix(vec3(.51,.585,.65),vec3(1.04,.77,.52),clamp(.08+warm*.72,0.,1.));
 col=mix(col,cloud,m*.68);
 col+=vec3(.32,.19,.071)*pow(facing,38.);
 col+=vec3(1.05,.71,.34)*smoothstep(.99982,.99994,facing);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
  sky.material.needsUpdate=true;
 }
 const restore:Array<()=>void>=[];
 signal.addEventListener('abort',()=>{for(const reset of restore)reset();},{once:true});
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(dawnMaterials.has(m))continue;
   if(m instanceof T.ShaderMaterial && m.fragmentShader.includes('mix(base,fog,f*.93)')){
    const original=m.fragmentShader;
    dawnMaterials.add(m);
    restore.push(()=>{
     m.fragmentShader=original;delete m.uniforms.wrLocalHumidity;
     m.needsUpdate=true;dawnMaterials.delete(m);
    });
    m.uniforms.wrLocalHumidity=localDawnHumidity;
    m.fragmentShader='uniform float wrLocalHumidity;\n'+m.fragmentShader;
    m.fragmentShader=m.fragmentShader.replace('mix(base,fog,f*.93)',`mix(
     base*(.83+.18*max(0.,dot(N,normalize(vec3(.67,.145,.73)))))
       *mix(vec3(.90,.96,1.035),vec3(1.23,1.08,.86),smoothstep(-.10,.45,dot(N,normalize(vec3(.67,.145,.73))))),
     vec3(.57,.64,.66),1.-(1.-f*.89)*(1.-.40*smoothstep(53.,560.,dep)*(1.-smoothstep(112.,275.,p.y)))*(1.-wrLocalHumidity*smoothstep(32.,370.,dep)))`);
    m.needsUpdate=true;continue;
   }
   if(!(m instanceof T.MeshStandardMaterial||m instanceof T.MeshLambertMaterial||m instanceof T.MeshBasicMaterial)||!m.fog||m.transparent)continue;
   const original=m.onBeforeCompile,cacheKey=m.customProgramCacheKey,key=m.customProgramCacheKey();
   dawnMaterials.add(m);
   restore.push(()=>{
    m.onBeforeCompile=original;m.customProgramCacheKey=cacheKey;
    m.needsUpdate=true;dawnMaterials.delete(m);
   });
   m.onBeforeCompile=function(shader,renderer){
    original.call(this,shader,renderer);
    if(!shader.vertexShader.includes('#include <fog_vertex>')||!shader.fragmentShader.includes('#include <fog_fragment>'))return;
    shader.vertexShader='varying float vWrDawnY;\n'+shader.vertexShader.replace('#include <fog_vertex>',
     '#include <fog_vertex>\nvWrDawnY=cameraPosition.y+dot(viewMatrix[1].xyz,mvPosition.xyz);');
    shader.uniforms.wrLocalHumidity=localDawnHumidity;
    shader.fragmentShader='varying float vWrDawnY; uniform float wrLocalHumidity;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
     #include <fog_fragment>
     #ifdef USE_FOG
      float wrWetDepth=smoothstep(52.,590.,vFogDepth)*(1.-smoothstep(116.,267.,vWrDawnY));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-(1.-.48*wrWetDepth)*(1.-wrLocalHumidity*smoothstep(32.,370.,vFogDepth)));
     #endif`);
   };
   m.customProgramCacheKey=()=>key+'|wr-dawn-1';
   m.needsUpdate=true;
  }
 });
}
