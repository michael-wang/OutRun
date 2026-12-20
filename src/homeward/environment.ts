import * as T from 'three';
import {type Afterglow} from './afterglow';
import {lighting} from './day';
// @ts-ignore Project-vendored MIT Ultra Water simulation has no declarations.
import {OceanSim,defaultOceanParams} from '../ultra-water/water/OceanSim.js';
const skyCode=(paint:boolean,harbour:boolean,journey:boolean)=>`
 uniform vec3 sun,horizon,zenith;
 uniform float day,cloudCover;
 vec3 sky(vec3 dir){
  ${journey?'if(journey.x+journey.y>=1.)return chapterSky(dir,sun);':''}
  ${harbour?'if(harbourLight>=1.)return summer(dir);':''}
  ${paint?'if(dusk>=1.)return horizonLight(dir,sun);':''}
  float up=max(dir.y,0.);
  vec3 col=mix(horizon,zenith,smoothstep(0.,.44,up));
  float halo=clamp(dot(dir,sun),0.,1.);
  col+=(1.-cloudCover)*day*day*(vec3(.42,.23,.10)*pow(halo,8.)+vec3(.8,.52,.24)*pow(halo,400.));
  col=mix(col,vec3(1.,.99,.81),(1.-cloudCover)*smoothstep(.99968,.99976,halo));
  ${paint?'col=mix(col,horizonLight(dir,sun),dusk);':''}
  ${harbour?'if(harbourLight>.0)col=mix(col,summer(dir),harbourLight);':''}
  ${journey?'if(journey.x+journey.y>0.)col=mix(col,chapterSky(dir,sun),journey.x+journey.y);':''}
  return col;
 }`;
export function environment(scene:T.Scene,renderer:T.WebGLRenderer,look?:Afterglow){
 const cycle=lighting(),{sun,horizon,zenith}=cycle;
 const skyBase=(look?.radiance??'')+'\n'+skyCode(!!look,!!look?.harbour,!!look?.journey);
 const shared={...look?.uniforms,sun:{value:sun},horizon:{value:horizon},zenith:{value:zenith},day:{value:1},cloudCover:{value:0}};
 const sky=new T.Mesh(new T.SphereGeometry(9100,40,24),new T.ShaderMaterial({
  uniforms:shared,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v;
  void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:skyBase+`
   varying vec3 v;
   float h(vec2 p){return fract(sin(dot(p,vec2(47.3,289.9)))*43758.5453);}
   float n(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
   }
   void main(){
    vec3 d=normalize(v),col=sky(d);
    ${look?'if(dusk<1.'+(look.harbour?'&&harbourLight<1.':'')+(look.journey?'&&journey.x+journey.y<1.':'')+'){':''}
    vec2 p=d.xz/max(.04,d.y)*vec2(.61,1.45);
    float cloud=n(p)*.56+n(p*2.32)*.24+n(p*4.6)*.12+n(p*11.)*.08;
    col=mix(col,mix(zenith,mix(horizon,vec3(1.),.44),day),smoothstep(.53-.26*cloudCover,.76,cloud)*.65*smoothstep(.035,.19,d.y)${look?.harbour?'*(1.-harbourLight)':''}${look?.journey?'*(1.-journey.x-journey.y)':''}${look?'*(1.-dusk)':''});
    ${look?'}':''}
    ${look?.journey?`if(journey.w>.1&&d.y>.075){
     vec2 uv=d.xz/(.45+d.y)*104.;
     vec2 p=fract(uv)-.5;
     float k=h(floor(uv));
     col+=vec3(.81,.87,1.)*(k>.991?1.:0.)*exp(-dot(p,p)*145.)*journey.w*smoothstep(.11,.34,d.y);
    }`:''}
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }));
 sky.renderOrder=look?10:-10;scene.add(sky);
 const fog=new T.FogExp2(0xffd9ae,.000241);scene.fog=fog;
 const hemi=new T.HemisphereLight(0xfff4e6,0x9c99ac,1.58);scene.add(hemi);
 const light=new T.DirectionalLight(0xffddaa,2.03);
 const offset=sun.clone().setY(.58).multiplyScalar(240);
 const soft=!matchMedia('(pointer: coarse)').matches;
 renderer.shadowMap.enabled=soft;renderer.shadowMap.type=T.PCFShadowMap;
 light.castShadow=soft;light.shadow.mapSize.set(1536,1536);
 Object.assign(light.shadow.camera,{left:-98,right:98,top:98,bottom:-98,near:3,far:560});
 light.shadow.camera.updateProjectionMatrix();
 light.shadow.bias=-.00023;light.shadow.normalBias=.085;
 light.shadow.intensity=.58;scene.add(light,light.target);
 const params=defaultOceanParams();params.windSpeed=6.8;
 const sim=new OceanSim(renderer,params,{resolution:matchMedia('(pointer: coarse)').matches?64:128});
 const uniforms:Record<string,T.IUniform>={...shared};
 for(const key of ['d0','d1','s0','s1','s2','s3'])uniforms[key]={value:null};
 // The coast turns west as the road approaches the fish auction. Roll the
 // breakers across the shallow shelf towards shore, clear of the basin.
 uniforms.surfTime={value:0};
 const breakers=look?.journey?`
  uniform float surfTime;
  vec2 swell(vec2 p){
   float n=-p.y, bend=max(n-2710.,0.);
   float r=188.-.00104*bend*bend-p.x;
   float shelf=smoothstep(2304.,2360.,n)*(1.-smoothstep(2890.,2962.,n))*
     (1.-smoothstep(14.,46.,abs(r)));
   float phase=.44*r+surfTime*2.19+1.53*sin(.097*n+.39*surfTime)+.8*sin(.28*n+.1*r);
   return vec2(shelf,phase);
  }
 `:'';
 const geo=new T.PlaneGeometry(2,2,154,154);
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
  vertexShader:`
   ${breakers}
   uniform sampler2D d0,d1;
   varying vec3 world;
   void main(){
    vec2 uv0=position.xy;
    vec2 grid=uv0*(95.+8300.*pow(abs(uv0),vec2(3.)));
    vec3 p=(modelMatrix*vec4(grid.x,0.,grid.y,1.)).xyz;
    vec3 disp=texture2D(d0,p.xz/600.).xyz+texture2D(d1,p.xz/85.).xyz;
    // The near-shore shallows and sheltered fishing basin damp long waves.
    float bay=1.-smoothstep(180.,450.,length((p.xz-vec2(-38.,-3190.))*vec2(1.,.8)));
    float beach=(1.-smoothstep(60.,370.,-p.x))*(1.-smoothstep(970.,1320.,abs(p.z+1150.)));
    float limit=mix(2.05,.32,max(bay,beach));
    vec3 wave=disp*.68*(1.-smoothstep(100.,630.,length(grid)));
    world=p+wave*inversesqrt(1.+dot(wave,wave)/(limit*limit));
    ${look?.journey?`if(p.z< -2304.&&p.z> -2962.){
     vec2 b=swell(p.xz);
     world.y+=b.x*(.82*pow(.5+.5*cos(b.y),3.)-.17);
    }`:''}
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:skyBase+`
   varying vec3 world;
   ${breakers}
   uniform sampler2D s0,s1,s2,s3;
   void main(){
    vec3 view=normalize(cameraPosition-world);float dist=length(cameraPosition-world);
    vec2 uv=world.xz;
    vec2 slope=texture2D(s0,uv/600.).xy+texture2D(s1,uv/85.).xy;
    slope+=texture2D(s2,uv/12.).xy*.86+texture2D(s3,uv/2.1).xy*.44;
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    float f=pow(clamp(1.-dot(view,N),0.,1.),4.);
    vec3 ray=reflect(-view,N);
    vec3 base=mix(vec3(.025,.48,.43),vec3(.012,.15,.24),smoothstep(24.,550.,dist));
    vec3 reflectedSky=sky(ray);
    vec3 c=mix(base*day,reflectedSky,.09+.43*f);
    c+=vec3(1.,.71,.36)*pow(max(0.,dot(ray,sun)),380.)*1.7;
    // A broken streak in the lighthouse's bearing, perturbed by the existing wave normals.
    vec2 beacon=vec2(-1156.,-2034.)-world.xz;
    float streak=pow(max(0.,dot(normalize(-view.xz),normalize(beacon))+.012*slope.x),180.);
    c+=vec3(1.,.51,.17)*min(streak,1.)*(1.-day)*(1.-smoothstep(80.,350.,length(beacon)));
    c=mix(c,horizon,smoothstep(1100.,5700.,dist));
    ${look?`if(dusk>0.||storm>0.){
     vec3 deep=mix(vec3(.017,.261,.283),vec3(.014,.052,.097),smoothstep(24.,570.,dist));
     vec3 sea=mix(deep,reflectedSky,.12+.52*f);
     sea+=vec3(1.,.53,.204)*pow(max(0.,dot(ray,sun)),490.)*1.73;
     c=mix(c,mix(sea,vec3(.56,.33,.26),smoothstep(1300.,8000.,dist)),dusk);
    }`:''}
    ${look?.journey?`if(dist<305.&&uv.y< -2304.&&uv.y> -2962.){
     vec2 b=swell(uv);
     float wash=b.x*(1.-smoothstep(140.,305.,dist));
     float chop=texture2D(s2,uv*.21+vec2(-surfTime*.13,0.)).x;
     float crest=cos(b.y-.38+.95*slope.y);
     float foam=smoothstep(.52,1.05,crest+.79*chop+.81*slope.x+.27*sin(uv.y*.91+surfTime));
     c=mix(c,mix(vec3(.022,.58,.56),vec3(.92,1.,1.),foam),wash*(.29+.65*foam));
    }
    // Broken whitewater over the four submerged shelves. Use the ocean's
    // existing clock and normals, with no extra pass or alpha geometry.
    if(dist<610.&&uv.x< -2320.&&uv.x> -2980.&&uv.y< -2850.&&uv.y> -3540.){
     float edge=uv.y< -3150.
      ?min(length(uv-vec2(-2536.,-3367.))-44.,length(uv-vec2(-2415.,-3442.))-33.)
      :min(length(uv-vec2(-2891.,-2959.))-46.,length(uv-vec2(-2825.,-2943.))-36.);
     float wet=(1.-smoothstep(4.,21.,abs(edge)))*(1.-smoothstep(420.,610.,dist));
     float crest=sin(edge*.86+surfTime*1.63+3.*slope.x+sin(uv.x*.4));
     float lace=smoothstep(.13,1.,crest+1.4*slope.y);
     c=mix(c,mix(vec3(.07,.39,.43),vec3(.91,.97,.94),lace),wet*(.36+.57*lace));
    }
    if(journey.w>.001){
     vec2 b=normalize(-view.xz);
     float pillar=pow(clamp(dot(b,normalize(beacon))+.006*slope.x,0.,1.),354.);
     float silk=pow(.5+.5*sin(74.*b.x+1.4*slope.y),8.);
     vec3 blueWater=mix(vec3(.007,.011,.061),vec3(.04,.014,.094),clamp(.5+.63*slope.y,0.,1.));
     c=mix(c,blueWater+.41*reflectedSky,.75*journey.w);
     c+=journey.w*(vec3(1.,.49,.126)*pillar+vec3(.22,.081,.086)*silk)*(.5+.32*sin(uv.x*4.+slope.y*8.));
    }`:''}
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 }));
 // Shade water after opaque land and roads so hidden pixels can fail depth
 // before sampling the four wave bands and the sky.
 mesh.renderOrder=5;
 mesh.name='回帆灣 · Ultra Water';mesh.frustumCulled=false;scene.add(mesh);
 const rainMist=new T.Color(0x6583a3),indigo=new T.Color(0x89bcff),cool=new T.Color(0x8b9ccc);
 const mistBlue=new T.Color(0x93d7ef),dockShade=new T.Color(0x95c5ff),dockSun=new T.Color(0xffe3ad);
 const valleyMist=new T.Color(0xffefbb),leafShade=new T.Color(0x94cde3);
 const waterHaze=new T.Color(0xffae89),skylight=new T.Color(0x9ebfff),bounce=new T.Color(0xa08db3),gold=new T.Color(0xffb870);
 const sunrise=new T.Color(0xffc18d),apricot=new T.Color(0xffdfa8),blueAir=new T.Color(0xa4cdfe);
 const nocturne=new T.Color(0x62528f),orchid=new T.Color(0x9e9aff),copper=new T.Color(0xff9174);
 const air=new T.Color(),seaAir=new T.Color(0x729ebe),squall=new T.Color(0x536a87),violet=new T.Color(0x9b7992);
 let clock=1;
 return (camera:T.Camera,dt:number,s:number,showers:boolean)=>{
  const {day,hemi:skyPower,direct,haze,cloud}=cycle.at(s,showers);
  shared.cloudCover.value=cloud;
  shared.day.value=day;
  fog.color.copy(cycle.fog);fog.density=haze;
  light.color.copy(cycle.tint);light.intensity=direct;
  hemi.intensity=skyPower;hemi.color.setRGB(.46+.54*day,.58+.36*day,1);
  const dusk=look?.light(s,sun,showers)??0;
  const port=look?.uniforms.harbourLight.value??0;
  if(port){
   sun.lerp(offset.set(-1,.75,-.06).normalize(),port).normalize();
   fog.color.lerp(mistBlue,port);fog.density=T.MathUtils.lerp(haze,.00087,port);
   hemi.color.lerp(dockShade,port);light.color.lerp(dockSun,port);
   light.intensity*=1+.28*port;
  }
  if(look?.canopy){
   const t=T.MathUtils.smoothstep(s,4450,4690)*(1-T.MathUtils.smoothstep(s,5400,5670));
   fog.color.lerp(valleyMist,t);fog.density=T.MathUtils.lerp(haze,.0038,t);
   hemi.color.lerp(leafShade,t);light.intensity*=1+.2*t;
   sun.lerp(offset.set(.54,.81,.63).normalize(),t).normalize();
  }
  if(dusk>0){
   fog.color.lerp(waterHaze,dusk);fog.density*=1+.95*dusk;
   hemi.color.lerp(skylight,dusk);hemi.groundColor.setHex(0x9c99ac).lerp(bounce,dusk);
   hemi.intensity*=1+.07*dusk;
   light.color.lerp(gold,dusk);light.intensity*=1+.38*dusk;
   light.shadow.intensity=.58+.23*dusk;
  }else if(look){hemi.groundColor.setHex(0x9c99ac);light.shadow.intensity=.58}
  const rain=look?.uniforms.storm.value??0;
  if(rain>0){
   fog.color.lerp(rainMist,rain);fog.density=T.MathUtils.lerp(fog.density,.00158,rain);
   hemi.color.lerp(indigo,rain);hemi.intensity*=1-.34*rain;
   hemi.groundColor.lerp(cool,rain);light.intensity*=1-.61*rain;
   light.color.lerp(cool,rain);
  }
  if(look?.journey){
   const {x:morning,y:hill,z:cliff,w:night}=look.uniforms.journey.value;
   if(morning){
    sun.lerp(offset.set(-.46,.156,-1).normalize(),morning).normalize();
    fog.color.lerp(sunrise,morning);fog.density=T.MathUtils.lerp(fog.density,.00073,morning);
    light.color.lerp(apricot,morning);hemi.color.lerp(blueAir,morning);
    light.intensity*=1+.29*morning;
   }
   if(hill){
    const valley=1-T.MathUtils.smoothstep(s,10200,11120);
    const gold=look.uniforms.afternoon.value;
    fog.density=T.MathUtils.lerp(fog.density,.00094,hill*valley);
    fog.color.lerp(blueAir,hill*(1-gold)).lerp(apricot,hill*gold);
    light.color.lerp(apricot,hill*.72);hemi.color.lerp(blueAir,.81*hill);
    light.intensity*=1+.19*hill;
   }
   if(cliff){
    fog.color.lerp(waterHaze,cliff).lerp(nocturne,night);
    fog.density=T.MathUtils.lerp(fog.density,.00052+.00025*night,cliff);
    hemi.color.lerp(orchid,night);hemi.groundColor.lerp(nocturne,night);
    hemi.intensity*=1-.22*night;
    light.color.lerp(copper,cliff);light.intensity*=1+.22*cliff;
    horizon.lerp(nocturne,night);
   }
   // Hold the amber canopy mist inside the grove. Outside it the air
   // between ridges is cooler than the sky, even when the horizon glows.
   const clear=1-T.MathUtils.smoothstep(s,4410,4690)+T.MathUtils.smoothstep(s,5400,5670);
   air.copy(seaAir).lerp(violet,Math.max(morning*.61,dusk,cliff)).lerp(squall,rain).lerp(nocturne,night);
   fog.color.lerp(air,clear*.88);
   fog.density*=1-clear*(.38+.13*rain);
   look.uniforms.westSun.value.copy(sun);
  }
  offset.copy(sun).setY(Math.max(.56-.28*dusk,sun.y)).normalize().multiplyScalar(262);
  camera.getWorldDirection(light.target.position).multiplyScalar(56).add(camera.position);
  light.position.copy(light.target.position).add(offset);
  sky.position.copy(camera.position);mesh.position.set(camera.position.x,0,camera.position.z);
  uniforms.surfTime.value+=dt;
  clock+=dt;
  if(clock>=1/26){
   sim.update(Math.min(.08,clock));clock=0;
   for(let i=0;i<4;i++)uniforms['s'+i].value=sim.slope[i];
   for(let i=0;i<2;i++)uniforms['d'+i].value=sim.displacement[i];
   renderer.setRenderTarget(null);
  }
  return cycle;
 };
}
