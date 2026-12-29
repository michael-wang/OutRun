import * as T from 'three';
import {hillMist} from './clouds';
import {windowAt} from './land';
import {morningMaterial} from './morning';
import {gallery,sample} from './route';
import {bridgeAxis,bridgeShade} from './wind-bridge';
import type {Daybreak} from './daybreak';

// The shared shadow map resolves the trunks. Smaller breaks in the crown
// are projected parallel to the sunlight, in metres. Their phase is fixed
// in the valley so the bonnet, asphalt and roadside all pass through them.
const openings=/* glsl */`
 uniform sampler2D grainMap;
 float throughBranches(vec3 p,vec3 sun){
  vec2 q=p.xz+sun.xz*(776.-p.y)/max(.16,sun.y);
  vec2 uv=vec2(dot(q,vec2(.41,.23)),dot(q,vec2(-.11,1.)))*.023;
  vec2 a=texture2D(grainMap,uv).rg;
  vec2 b=texture2D(grainMap,uv*5.12+.61).rg;
  float light=a.x*.76+a.y*.11+b.x*.16+b.y*.11;
  return smoothstep(.56,.646,light);
 }
`;

export function forestMaterials(light:Daybreak,atlas:T.Texture,grain:T.Texture){
 const uniforms={grainMap:{value:grain},...light.uniforms};
 const wood=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const green=new T.MeshBasicMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,alphaTest:.45});
 // The lower side of a bough is much cooler. Keep a trace of transmitted
 // yellow-green light on the tips when the driver turns towards the east.
 for(const mat of [green,wood]){
  const plant=mat===green;
  mat.customProgramCacheKey=()=>plant?'cedar-fronds':'cedar-bark';
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   // Needles and thin twigs often cover one MSAA subsample. Sample inside
   // the triangle so these edges don't extrapolate through the mist.
   const vars='centroid varying vec3 forestPos; centroid varying vec3 detail; centroid varying vec3 fieldNormal;\n';
   shader.vertexShader=vars+'attribute vec3 profile;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #ifndef USE_MAP
     // Rock centres carry the same reach as the CPU's conservative batch
     // test. Ease the exposed relief into the terrain before that test fires.
     if(profile.z>1.){
      vec3 delta=instanceMatrix[3].xyz-cameraPosition;
      float radius2=profile.z*profile.z;
      transformed*=1.-smoothstep(.62*radius2,radius2,dot(delta,delta));
     }
    #endif
    #include <project_vertex>
    forestPos=cameraPosition+mvPosition.xyz*mat3(viewMatrix);
    detail=profile;
    mat3 basis=mat3(instanceMatrix);
    vec3 scale2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    fieldNormal=normalize(basis*(normal/scale2));`);
   shader.fragmentShader=vars+light.clouds+hillMist+openings+shader.fragmentShader
    .replace('#include <alphatest_fragment>',`
     #ifdef USE_MAP
      float reach=distance(forestPos,cameraPosition);
      float fade=smoothstep(detail.z*.65,detail.z,reach);
      diffuseColor.a*=1.-fade;
     #endif
     #include <alphatest_fragment>`)
    .replace('#include <opaque_fragment>',`
     vec3 eye=normalize(forestPos-cameraPosition);
     float east=max(dot(eye,sunDirection),0.);
     float back=east*east*east*east;
     float opening=throughBranches(forestPos,sunDirection);
     float clear=weather.y;
     float gold=weather.w;
     float sunlit=opening*clear;
     vec3 normalHill=normalize(fieldNormal);
     #ifdef USE_MAP
      float tip=detail.x;
      float tall=detail.y;
      float warm=clear*(.04+.42*opening+.91*back+.19*gold);
      // Lighter new shoots have thinner, more translucent tips.
      float lime=smoothstep(.055,.37,outgoingLight.g);
      vec3 shade=mix(vec3(.18,.31,.47),vec3(.70,.91,.89),tall);
      shade+=vec3(.57,.48,.24)*sunlit;
      outgoingLight*=shade+vec3(1.79,1.12,.42)*warm*(.31+1.27*tip)*(.45+lime);
      outgoingLight+=vec3(.24,.15,.047)*back*clear*tip*(.13+lime);
      outgoingLight+=vec3(.01,.024,.033)*(.37+.48*tall);
     #else
      // Profile.xy unwraps the flutes of the trunk. Stones use local moss
      // height and a separate, world-aligned grain across their fractures.
      float nDot=dot(normalHill,sunDirection);
      float rim=pow(1.-min(1.,abs(dot(normalHill,eye))),3.);
      if(detail.z<.5){
       vec4 noise=texture2D(grainMap,detail.xy);
       float crack=smoothstep(.22,.61,noise.a);
       float warmSide=smoothstep(-.48,.89,nDot);
       vec3 damp=mix(vec3(.12,.23,.39),vec3(.67,.71,.84),noise.r);
       outgoingLight*=.17+.79*crack+.54*noise.g+.21*noise.b;
       outgoingLight*=damp+vec3(1.62,1.04,.47)*warmSide*(.09+1.15*opening)*clear;
       outgoingLight+=vec3(.44,.257,.071)*rim*clear*back*(.12+opening);
      }else{
       // Follow each face, including the steep cut sides of the rocks.
       vec3 uv=forestPos*.32;
       vec3 blend=normalHill*normalHill;
       vec4 stone=texture2D(grainMap,uv.zy)*blend.x+texture2D(grainMap,uv.xz)*blend.y
                 +texture2D(grainMap,uv.xy)*blend.z;
       vec3 moss=mix(vec3(.036,.062,.02),vec3(.31,.398,.074),stone.g);
       float top=smoothstep(1.04,1.22,detail.x+.57*stone.r+.24*normalHill.y+.29*(stone.g-.5));
       outgoingLight=mix(outgoingLight*(.31+stone.r+.33*stone.b),moss,top*detail.y);
       outgoingLight*=.60+.82*stone.g+.37*(stone.a-.5);
       outgoingLight*=vec3(.29,.43,.54)+vec3(1.32,1.09,.63)*sunlit*max(0.,nDot);
      }
      outgoingLight+=vec3(.005,.013,.016);
     #endif
     outgoingLight*=mix(vec3(.73,.82,.97),vec3(1.16,1.05,.96),clear);
     outgoingLight=clamp(outgoingLight,0.,4.);
     #include <opaque_fragment>`)
    .replace('#include <fog_fragment>','gl_FragColor.rgb=ridgeAir(gl_FragColor.rgb,forestPos);');
  };
 }
 return {wood,green};
}

// Project a common oblique break in the light onto the paint and the road.
// The widening across the road is the penumbra of the outer piers.
const pierLight=/* glsl */`
 uniform vec4 pierFrame;
 vec2 underRoof(vec3 world){
  vec2 delta=world.xz-pierFrame.xy;
  float s=dot(delta,pierFrame.zw);
  float d=dot(delta,vec2(-pierFrame.w,pierFrame.z))+14.;
  float beam=cos((s-.186*d)*.39269908);
  float slot=1.-smoothstep(.43,.97,beam);
  float entry=smoothstep(-4.,3.,s)*(1.-smoothstep(188.,196.,s));
  return vec2(entry,slot*(1.-.73*smoothstep(10.,26.,d)));
 }
`;
const start=sample(gallery[0]);
const pierFrame=new T.Vector4(start.x,start.z,Math.sin(start.h),-Math.cos(start.h));

// Ribbon stores lateral offset, station, paint (or negative verge coverage)
// and the roadside boundary in metres (negative for turf).
export function cedarPavement(light:Daybreak,grain:T.Texture){
 const m=morningMaterial(true,light);
 const base=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'cedar-paving';
 m.onBeforeCompile=(shader,renderer)=>{
  base.call(m,shader,renderer);
  shader.uniforms.grainMap={value:grain};
  shader.uniforms.pierFrame={value:pierFrame};
  shader.uniforms.spanAxis={value:bridgeAxis};
  shader.vertexShader='attribute vec4 ribbon;varying vec4 worn;\n'+shader.vertexShader
   .replace('#include <project_vertex>','worn=ribbon;\n#include <project_vertex>');
  // Interpolate the penumbra across the large, grazing-angle shadow
  // texels on this stretch of road. Other surfaces retain the H2 filter.
  shader.fragmentShader='varying vec4 worn;\n'+pierLight+openings+bridgeShade+shader.fragmentShader
   .replace('#include <shadowmap_pars_fragment>',`
    #ifdef SHADOWMAP_TYPE_PCF
     #undef SHADOWMAP_TYPE_PCF
     #define SHADOWMAP_TYPE_PCF_SOFT
    #endif
    #include <shadowmap_pars_fragment>`)
   .replace('#include <opaque_fragment>',`
    float station=worn.y;
    float x=abs(worn.x);
    float wood=smoothstep(1375.,1530.,station)*(1.-smoothstep(7830.,8110.,station));
    float distanceToEye=distance(worldPoint,cameraPosition);
    float near=1.-smoothstep(50.,220.,distanceToEye);
    float cover=throughBranches(worldPoint,sunDirection);
    float boundary=abs(worn.w);
    float paint=max(0.,worn.z);
    vec3 daylight=outgoingLight;
    float rim=smoothstep(boundary-3.95,boundary,x);
    float gap=1.-.87*smoothstep(6900.,7100.,station)*(1.-smoothstep(7380.,7565.,station));
    // Follow the hill rather than dragging the asphalt grain around
    // the turn. Keep the same two filtered samples for both surfaces.
    vec2 broadUV=worn.xy*vec2(.091,.013);
    vec2 fineUV=worn.xy*vec2(.137,.092);
    if(worn.z<0.){
     broadUV=worldPoint.xz*.066;
     fineUV=vec2(worldPoint.x+worldPoint.z,worldPoint.z-worldPoint.x)*.108;
    }
    vec4 coarse=texture2D(grainMap,broadUV);
    vec4 grit=texture2D(grainMap,fineUV);
    float run=smoothstep(.24,.65,coarse.r);
    float track=1.-smoothstep(.12,.53,abs(abs(mod(worn.x,4.)-2.)-.81));
    float bare=.89+.17*run+.14*(coarse.g-.5)+.88*(grit.b-.5)+.12*(grit.g-.5);
    bare*=1.-.109*track*(1.-rim)-rim*.135;
    vec3 tar=outgoingLight*vec3(1.04,.97,.82);
    vec3 canopyLight=mix(vec3(.32,.49,.62),vec3(1.34,1.16,.95),cover);
    float breakup=(.065+.83*clearSky)*gap;
    vec3 pools=mix(vec3(1.),canopyLight,breakup);
    float leaf=smoothstep(.49,.73,grit.g+.36*(coarse.r-.5))*smoothstep(boundary-.55,boundary,x);
    vec3 dry=tar*bare*pools;
    dry=mix(dry,vec3(.196,.119,.046)*pools,leaf*.49);
    // A broken glint in the road grain. No change to grip or water coverage.
    float eyeLight=max(0.,dot(normalize(worldPoint-cameraPosition),sunDirection));
    float sheen=pow(eyeLight,11.)*burst*(.10+.90*cover);
    dry+=vec3(.516,.302,.124)*sheen*(.09+run*.58+.47*grit.g);
    dry+=vec3(.015,.022,.026)*(1.-clearSky)*run;
    vec3 stripe=outgoingLight*mix(vec3(1.),pools,.47)*(.86+.27*grit.g);
    if(station<5000.){
     vec3 forestTar=dry,forestPaint=stripe;
     vec2 pier=underRoof(worldPoint);
     float vault=pier.x;
     float exposure=smoothstep(3040.,3380.,station);
     float wet=smoothstep(.46,.72,coarse.r+.18*grit.g);
     float inner=smoothstep(1.,10.,worn.x);
     float seep=inner*wet*(1.-exposure);
     float sand=smoothstep(4070.,4199.,station)*(1.-smoothstep(4976.,5010.,station));
     vec3 damp=mix(vec3(.9,.95,.99),vec3(.47,.62,.67),seep);
     vec3 high=mix(vec3(.38,.48,.66),vec3(1.9,1.55,1.19),pier.y);
     high+=vec3(.47,.27,.081)*inner*(1.-pier.y);
     vec3 ambient=mix(vec3(1.),high,vault);
     vec3 shine=vec3(.086,.134,.182)*(.19+seep)*(.27+.73*grit.g);
     dry=tar*bare*damp*ambient*(1.-.092*inner)+shine;
     dry+=vec3(.27,.18,.076)*(wet+.31*grit.b)*pow(eyeLight,7.)*clearSky;
     dry=mix(dry,vec3(.251,.224,.188)*(.44+grit.b),sand*smoothstep(.29,.81,grit.g+.35*rim)*.78);
     stripe=outgoingLight*mix(vec3(1.),ambient,.41)*(.96+.18*grit.g);
     dry=mix(dry,forestTar,smoothstep(4976.,5000.,station));
     stripe=mix(stripe,forestPaint,smoothstep(4976.,5000.,station));
    }
    if(station>7830.){
     float deck=smoothstep(8808.,8811.,station)*(1.-smoothstep(9159.,9162.,station));
     float water=smoothstep(2.8,8.,worn.x)*smoothstep(.28,.69,coarse.g)*deck;
     float seam=abs(mod(station-8810.+7.,14.)-7.);
     float joint=deck*(1.-smoothstep(.024,.052+fwidth(station),seam))*(1.-smoothstep(16.,70.,distanceToEye));
     float shade=spanSun(worldPoint,sunDirection);
     vec3 beam=mix(vec3(.35,.54,.78),vec3(1.),shade);
     vec3 stone=mix(vec3(.96,1.,1.05),vec3(.89,.96,1.1),deck);
     vec3 ash=outgoingLight*stone*bare*(1.-.36*joint-.22*water);
     ash+=vec3(.057,.091,.12)*water*(.31+grit.b);
     vec3 exposed=mix(ash,outgoingLight*(.92+.2*grit.g),paint)*beam;
     float transition=smoothstep(7830.,8110.,station)*(1.-smoothstep(9500.,9700.,station));
     outgoingLight=mix(outgoingLight,exposed,transition);
    }
    float groveRoad=1.-smoothstep(1375.,1530.,station);
    float estate=max(groveRoad,smoothstep(9500.,9700.,station));
    vec3 glance=normalize(worldPoint-cameraPosition);
    float warm=pow(max(dot(glance.xz,sunDirection.xz),0.),8.);
    vec3 fleck=mix(outgoingLight*bare,outgoingLight*(.84+.31*grit.g),paint);
    float path=(.53+.47*track)*(.61+grit.b)*(.8+.4*coarse.g);
    fleck+=mix(vec3(.092,.066,.032),vec3(.127,.052,.023),groveRoad)*warm*path*(1.-paint);
    outgoingLight=mix(outgoingLight,fleck,estate*(.64+.36*near));
    outgoingLight=mix(outgoingLight,mix(dry,stripe,paint),wood*(.74+.26*near));
    // One continuous ground texture under the rail. Only the special
    // sections use negative coverage. Both noise samples are already live.
    if(worn.z<0.){
     float turf=step(worn.w,0.);
     float clump=smoothstep(.31,.67,coarse.r*.59+grit.r*.41);
     float blade=smoothstep(.31,.73,grit.g+.43*(coarse.g-.5));
     float chips=smoothstep(.57,.78,grit.g+.55*(grit.b-.5));
     float rough=.78+.45*grit.b+.23*(coarse.g-.5)+.17*(clump-.5);
     vec3 stones=vec3(rough+.67*chips+.26*(grit.a-.5));
     vec3 grass=mix(vec3(1.07,.90,.74),vec3(.72,1.15,.88),.56*clump+.44*blade);
     vec3 ground=daylight*mix(stones,grass*(rough+.29*(blade-.5)),turf);
     float shade=1.-.23*(1.-smoothstep(.04,.58,abs(x-boundary-.08)));
     float amount=smoothstep(0.,1.,-worn.z+.47*(coarse.r-.5)+.23*(grit.g-.5));
     outgoingLight=mix(outgoingLight,ground*shade,amount*(.84+.16*near));
    }
    #include <opaque_fragment>`);
 };
 return m;
}

export function cedarReflection(light:Daybreak,grain:T.Texture){
 const weight={value:0};
 function finishCar(car:T.Object3D){
  const seen=new Set<T.Material>();
  car.traverse(node=>{
   if(!(node instanceof T.Mesh))return;
   // The scenery shadow map can stay cached for the next draw. A skinned
   // caster in that pass can leave Three's bone cache one frame ahead of
   // the main camera. Keep the moving cabin out of that map. It still
   // receives shadows, and the shell and ground contact keep their shade.
   if(node instanceof T.SkinnedMesh)node.castShadow=false;
   const m=node.material;
   if(!(m instanceof T.MeshStandardMaterial)||!m.name.startsWith('01 |')||seen.has(m))return;
   seen.add(m);
   const base=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-forest';
   m.onBeforeCompile=(shader,renderer)=>{
    base.call(m,shader,renderer);
    Object.assign(shader.uniforms,{grainMap:{value:grain},pineSun:{value:light.sun},pineSky:{value:light.weather},woodland:weight});
    shader.uniforms.pierFrame={value:pierFrame};
    shader.uniforms.spanAxis={value:bridgeAxis};
    shader.fragmentShader=openings+pierLight+bridgeShade+'uniform vec3 pineSun;uniform vec4 pineSky;uniform float woodland;\n'+shader.fragmentShader
     .replace('#include <opaque_fragment>',`
      vec3 wEye=normalize(vViewPosition)*mat3(viewMatrix);
      vec3 carN=normal*mat3(viewMatrix);
      vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
      float ray=throughBranches(pos,pineSun);
      float gild=pow(max(0.,dot(reflect(-wEye,carN),pineSun)),34.);
      float lit=pineSky.y*woodland;
      outgoingLight*=mix(vec3(1.),vec3(.60,.74,.88),lit*(1.-ray)*(.9-.48*pineSky.w));
      outgoingLight+=vec3(1.,.603,.175)*gild*lit*(.14+.94*pineSky.w)*(.35+ray);
      float span=spanSun(pos,pineSun);
      float crossing=1.-smoothstep(170.,195.,length(pos.xz-spanAxis.xy));
      outgoingLight+=vec3(.87,.56,.21)*gild*crossing*pineSky.y;
      outgoingLight*=mix(vec3(.21,.38,.61),vec3(1.),span);
      if(abs(pos.x-pierFrame.x)<55.){
       vec2 beam=underRoof(pos);
       vec3 blue=vec3(.23,.35,.61)+vec3(.94,.70,.38)*beam.y;
       outgoingLight*=mix(vec3(1.),blue,beam.x);
       outgoingLight+=beam.x*beam.y*vec3(.22,.135,.075)*max(0.,carN.x+.3*carN.y);
      }
      #include <opaque_fragment>`);
   };
   m.needsUpdate=true;
  });
 }
 return {finishCar,update(s:number){weight.value=windowAt(s,5180,7830,170);}};
}
