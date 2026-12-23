import * as T from 'three';
import {point} from './route';
import type {Daybreak} from './daybreak';
import {cloudField,hillMist} from './clouds';

export function morningSky(light:Daybreak){
 return new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{sunDirection:{value:light.sun},weather:{value:light.weather}},
  vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:/* glsl */`
   varying vec3 ray;
   ${cloudField}
   void main(){
    vec3 n=normalize(ray);
    float dawn=weather.x, clear=weather.y;
    float f=smoothstep(-.024,.63,n.y);
    float d=length(n-sunDirection);
    float l=clamp(dot(sunDirection,n),0.,1.);
    vec3 upper=mix(vec3(.032,.159,.412),vec3(.005,.021,.101),dawn);
    vec3 lower=mix(vec3(.94,.774,.57),vec3(.96,.369,.217),dawn);
    vec3 sky=mix(lower,upper,pow(f,.437));
    vec2 p=n.xz/max(.036,n.y+.037)*vec2(1.7,3.48);
    float field=.47*stratus(p)+.257*stratus(p*2.31+11.)+.156*stratus(p*5.67+2.)+.081*stratus(p*12.91)+.036*stratus(p*26.);
    float mass=smoothstep(.48,.737,field+.089*(1.-clear))*(1.-smoothstep(.5,.84,n.y));
    vec3 cumulus=mix(vec3(.96,.89,.782),vec3(.34,.19,.235),dawn);
    vec3 depth=mix(vec3(.415,.50,.619),vec3(.093,.089,.20),dawn);
    sky=mix(sky,mix(cumulus,depth,smoothstep(.56,.76,field)),mass*.92);
    float glow=exp(-5.*d);
    sky+=mix(vec3(1.,.71,.295),vec3(1.,.317,.10),dawn)*(glow*.91+1.03*exp(-10.*d)+3.6*exp(-48.*d));
    sky+=mix(vec3(1.08,.93,.60),vec3(1.2,.44,.13),dawn)*pow(l,5.)*mass*.58;
    sky=mix(sky,vec3(1.9,1.33,.72),1.-smoothstep(.014,.016,d));
    sky=mix(sky,vec3(.431,.561,.631)+.31*glow,(1.-clear)*.77);
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb=inCloud(gl_FragColor.rgb,n,7800.);
   }`
 });
}

export function morningMaterial(painted:boolean,light:Daybreak){
 const m=new T.MeshLambertMaterial({vertexColors:painted,flatShading:true,side:painted?T.DoubleSide:T.FrontSide});
 m.customProgramCacheKey=()=>painted?'ridge-ground':'ridge-props';
 m.onBeforeCompile=shader=>{
  shader.uniforms.sunDirection={value:light.sun};
  shader.uniforms.weather={value:light.weather};
  shader.vertexShader='varying vec3 worldPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   worldPoint=cameraPosition+mvPosition.xyz*mat3(viewMatrix);`);
  // The ground and road use authored vertex shading. They only need the
  // amount of light that reaches them, not a second pass of slope lighting.
  if(painted)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
  shader.fragmentShader='varying vec3 worldPoint;\n'+cloudField+hillMist+shader.fragmentShader
   .replace('#include <opaque_fragment>',`
    #if ${painted?1:0} && NUM_DIR_LIGHTS > 0
     outgoingLight=diffuseColor.rgb*(vec3(.31,.44,.6)+directLight.color*vec3(.44,.37,.31));
    #endif
    float dawn=weather.x,clearSky=weather.y,burst=weather.w;
    float orchard=(1.-smoothstep(350.,1600.,worldPoint.x))*smoothstep(610.,850.,worldPoint.y);
    float crest=smoothstep(905.,987.,worldPoint.y)*smoothstep(1640.,2310.,worldPoint.x);
    float floorShade=max(orchard,1.-smoothstep(646.,905.,worldPoint.y));
    outgoingLight*=mix(vec3(.695,.864,.967),vec3(1.07,1.065,.99),clearSky);
    outgoingLight*=mix(vec3(1.),vec3(.55,.73,.845),floorShade);
    outgoingLight*=mix(vec3(1.),vec3(.61,.61,.79),dawn*(1.-crest));
    outgoingLight*=mix(vec3(1.),vec3(1.29,1.14,.92)+dawn*vec3(1.6,.70,.16),crest);
    vec2 projected=worldPoint.xz-(worldPoint.y-790.)*sunDirection.xz/max(.133,sunDirection.y);
    float cloud=sin(projected.x*.007+projected.y*.012+.90*sin(projected.y*.021))+.69*sin(projected.y*.023+.41*sin(projected.x*.011))+.22*cos(projected.x*.012-projected.y*.018);
    float sunbreak=smoothstep(-.90,.26,-cloud+.71*burst);
    sunbreak=max(sunbreak,.95*smoothstep(.42,.81,burst));
    float facing=max(crest,.82*burst);
    float local=1.-smoothstep(600.,1770.,distance(worldPoint,cameraPosition));
    outgoingLight*=mix(vec3(1.),mix(vec3(.48,.657,.933),vec3(1.12,1.056,.96),sunbreak),clearSky*local*(.69+.31*facing));
    outgoingLight*=mix(vec3(1.),vec3(1.265,1.138,.968),burst*sunbreak*local);
    #include <opaque_fragment>`)
   .replace('#include <fog_fragment>', 'gl_FragColor.rgb=ridgeAir(gl_FragColor.rgb,worldPoint);');
 };
 return m;
}

export function morningLight(scene:T.Scene,first:number,light:Daybreak){
 const surfaces=morningMaterial(true,light),solids=morningMaterial(false,light);
 for(const node of scene.children.slice(first)){
  if(node instanceof T.InstancedMesh&&node.material instanceof T.MeshLambertMaterial){
   node.material=solids;
   node.castShadow=node.receiveShadow=true;
  }else if(node instanceof T.Mesh&&node.material instanceof T.MeshBasicMaterial&&node.material.vertexColors&&!node.material.transparent){
   node.material=surfaces;
   node.receiveShadow=true;
  }
 }
 const fog=new T.FogExp2(0xb6d1da,.00041);
 scene.fog=fog;
 const shafts=forestLight(scene,light);
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();
 const origin=new T.Vector3(1750,820,705);
 sun.target.position.copy(origin);
 sun.castShadow=true;
 const shadow=sun.shadow;
 shadow.mapSize.set(4096,2048);
 Object.assign(shadow.camera,{left:-1830,right:1830,top:903,bottom:-903,near:30,far:6950});
 shadow.camera.updateProjectionMatrix();
 shadow.bias=-.00017;shadow.normalBias=.23;shadow.radius=1.24;
 scene.add(sun,sun.target,hemi);
 const tint=new T.Color();
 return (s:number)=>{
  const moved=light.at(s);
  const {x:dawn,y:clear,z:mist,w:gold}=light.weather;
  sun.position.copy(origin).addScaledVector(light.sun,3500);
  sun.color.set(0xffdd97).lerp(tint.set(0xff884a),dawn);
  sun.intensity=(2.91+.51*gold)*clear;
  hemi.color.set(0xc3e2ff).lerp(tint.set(0x899fd4),dawn*.85);
  hemi.groundColor.set(0xaba8ad).lerp(tint.set(0xffc375),clear*(1-dawn));
  hemi.intensity=1.41+.48*(1-clear)-dawn*.34;
  // Meter boards and small unlit pieces use the renderer's standard fog.
  fog.color.set(0xc4dce1).lerp(tint.set(0x7f89a8),dawn);
  fog.density=.000496+.011*mist;
  shafts.opacity=(.65+gold*1.26)*clear;
  return moved;
 };
}

// Scattered light between the cedars. The ribbons start above the verges,
// extend towards the same sun as the cast shadows and fade at both ends.
function forestLight(scene:T.Scene,light:Daybreak){
 const pos:number[]=[],rays:number[]=[],colors:number[]=[],indices:number[]=[];
 const gold=new T.Color(0xffdf98),blue=new T.Color(0xbae1df);
 for(const [s,x] of [[5070,5],[5220,7],[5390,-8],[5475,7],[5905,-6],[6030,8],
  [6485,-7],[6825,7],[6960,-5],[7050,-7],[7155,12],[7260,14],[7380,-7],[7530,7],[7800,-6]]){
  const origin=point(s,x,.85);
  for(let i=0;i<5;i++){
   const drift=13*Math.sin(i*1.37+s),reach=65+14*Math.cos(s+i);
   const tint=i===0?blue:gold,opacity=i===0?.15:.158+.082*Math.sin(3.7*i+s);
   for(let j=0;j<=8;j++){
    const t=j/8,rad=(i===0?14:2.82+1.64*Math.cos(s*i))*(1.54-t);
    for(let l=-2;l<=2;l++){
     const k=pos.length/3;
     pos.push(origin.x,origin.y,origin.z);
     rays.push(reach*t,drift+rad*.5*l);
     colors.push(tint.r,tint.g,tint.b,opacity*(l===0?1:Math.abs(l)===1?.42:0)*Math.sin(t*Math.PI));
     if(l> -2&&j)indices.push(k-6,k-5,k-1,k-5,k,k-1);
    }
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('beam',new T.Float32BufferAttribute(rays,2));
 // The vertex shader expands the beam up to 79 m from its foot.
 g.computeBoundingSphere();
 g.boundingSphere!.radius+=100;
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
 g.setIndex(indices);
 const m=new T.MeshBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,
  depthWrite:false,side:T.DoubleSide,fog:false});
 // Keep overlapping shafts from burning out the vanishing point. Fade
 // them at the camera as well, especially when looking into the sun.
 m.onBeforeCompile=shader=>{
  shader.uniforms.sunDirection={value:light.sun};
  shader.vertexShader='uniform vec3 sunDirection;attribute vec2 beam;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`
    vec3 across=normalize(vec3(-sunDirection.z,0.,sunDirection.x));
    vec3 transformed=position+sunDirection*beam.x+across*beam.y;`)
   .replace('#include <project_vertex>',`
    #include <project_vertex>
    float range=length(mvPosition.xyz);
    // End the shaft before it turns edge-on and flashes across the canopy.
    float gap=abs(dot(cameraPosition-position,cross(across,sunDirection)));
    vColor.a*=smoothstep(1.5,4.,gap)*smoothstep(4.,30.,range)*(1.-smoothstep(98.,254.,range));`);
 };
 m.forceSinglePass=true;scene.add(new T.Mesh(g,m));
 return m;
}
