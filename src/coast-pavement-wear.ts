import * as THREE from 'three';
import {gravelRutGLSL} from './coast-gravel-rut';
import {coastPuddleGLSL} from './coast-farm-puddles';
import {bindFarmProbeUniforms,farmProbeGLSL} from './coast-farm-probes';
import {COAST_SKY_GLSL,COAST_SUN,coastTwilight} from './coast-dusk';
import {LANE_WIDTH} from './road-profile';
import {COAST_ROAD_SURFACES,coastGravelEdgeGLSL,type CoastRoadSurface} from './coast-surface-profile';

const width=512,height=2048,across=27,along=180;
let weatherCanvas:HTMLCanvasElement|undefined;

/** A single mipmapped wear atlas, in road-local metres. It is created once;
 * the existing asphalt and marking meshes, shoulder material and grip stay intact. */
function coastalWearAtlas(){
 if(weatherCanvas)return weatherCanvas;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d')!;let seed=0x781abd95;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const px=ctx.createImageData(width,height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const v=y*Math.PI*2/height,u=x*Math.PI*2/width;
  const salt=15*Math.sin(3*u+7*v+.7*Math.sin(11*v))*Math.sin(5*v-2*u)
   +14*Math.sin(u*11-v*13+.67*Math.cos(v*17))+10*Math.sin(u*23+v*19);
  const p=Math.round(177+salt+(random()-.5)*59);
  px.data.set([p,p,p,255],(y*width+x)*4);
 }
 ctx.putImageData(px,0,0);
 ctx.setTransform(width/across,0,0,height/along,width*.5,0);
 const ink=(level:number,opacity:number)=>`rgba(${level},${level},${level},${opacity})`;
 function repair(x:number,y:number,w:number,h:number){
  const p=new Path2D(),corner=.08+random()*.29,jitter=.12+.31*random();
  p.moveTo(x-w/2,y+corner);p.lineTo(x-w/2+corner,y);
  p.lineTo(x+w*.19,y+.06);p.lineTo(x+w*.40,y+jitter*.7);p.lineTo(x+w/2,y+corner+jitter);
  p.lineTo(x+w*.47,y+h*.36);p.lineTo(x+w*.53,y+h*.58);p.lineTo(x+w*.43,y+h*.79);
  p.lineTo(x+w*.45-jitter,y+h-corner);p.lineTo(x-w*.15,y+h);p.lineTo(x-w*.38,y+h-.09);p.lineTo(x-w/2,y+h-corner);
  p.lineTo(x-w*.46,y+h*.64);p.lineTo(x-w*.51,y+h*.40);p.lineTo(x-w*.45,y+h*.2);p.closePath();
  const newer=random()>.26;
  ctx.fillStyle=newer?ink(100,.29+random()*.09):ink(209,.37);ctx.fill(p);
  ctx.strokeStyle=ink(newer?92:108,.35);ctx.lineWidth=.07;ctx.stroke(p);
  for(let i=0;i<Math.floor(w*h*3);i++){
   const tx=x+(random()-.5)*w*.84,ty=y+random()*h;
   if(ctx.isPointInPath(p,(tx+across*.5)*width/across,ty*height/along)){
    ctx.fillStyle=random()>.63?ink(227,.19):ink(17,.16);ctx.fillRect(tx,ty,.075+random()*.15,.09+random()*.19);
   }
  }
 }
 // Isolated maintenance sites: empty stretches between them are intentional.
 for(const [x,y,w,h] of [[-6.5,12,1.2,3.4],[2.6,47,1.9,5.2],[-.9,83,.8,3.1],
                         [6.6,126,2.2,6.0],[-3.5,160,1.5,4.1]])repair(x,y,w,h);
 for(let i=0;i<37;i++){
  const x=(random()-.5)*23,y=4+random()*(along-9),len=.5+random()*3.5,dx=(random()-.5)*1.4,dy=(random()-.5)*4.8;
  const p=new Path2D();p.moveTo(x-dx,y-dy*.5);p.lineTo(x-len*.20,y-.23);p.lineTo(x,y);p.lineTo(x+len*.17,y+.21);p.lineTo(x+len*.55,y+dy*.4);
  if(i%3===0){p.moveTo(x,y);p.lineTo(x+.15,y+1.18);p.lineTo(x-.2,y+1.55);}
  ctx.strokeStyle=ink(71,.41);ctx.lineWidth=.055+random()*.04;ctx.stroke(p);
 }
 weatherCanvas=canvas;return canvas;
}

const meters=(x:number)=>x.toFixed(4);
const shaderBand=(station:string,{start,end,blend}:CoastRoadSurface)=>
 `smoothstep(${meters(start)},${meters(start+blend)},${station})*(1.-smoothstep(${meters(end-blend)},${meters(end)},${station}))`;
const gravelBands=COAST_ROAD_SURFACES.filter(s=>s.material==='gravel');
const gravelBand=gravelBands.map(s=>shaderBand(s.entry==='pavement-end'?'pavementStation':'gravelStation',s)).join('+')||'0.';
const pavementEnds=gravelBands.filter(s=>s.entry==='pavement-end');
const pavementAhead=pavementEnds.map(s=>
 `(smoothstep(${meters(s.start-29)},${meters(s.start+7)},pavementStation)*(1.-smoothstep(${meters(s.start+19)},${meters(s.start+38)},pavementStation)))`).join('+')||'0.';
const paintEnd=pavementEnds.map(s=>
 `(smoothstep(${meters(s.start-30)},${meters(s.start+2)},pavementStation)*(1.-smoothstep(${meters(s.end-1)},${meters(s.end)},pavementStation)))`).join('+')||'0.';
const concreteBands=COAST_ROAD_SURFACES.flatMap(s=>s.material==='concrete'?[`
 {
  float concrete=${shaderBand('station',s)};
  if(concrete>0.){
   float phase=(station-${meters(s.start)})/${meters(s.jointSpacing)};
   float slab=floor(phase);
   float crossGap=abs(fract(phase+.5)-.5)*${meters(s.jointSpacing)};
   float lengthGap=abs(fract(x/${LANE_WIDTH}+.5)-.5)*${LANE_WIDTH};
   float seam=min(crossGap,lengthGap);
   float joint=1.-smoothstep(.022,.063+max(.022,fwidth(station)*.21),seam);
   vec3 cement=vec3(.275,.276,.257)*(.88+.28*wear+.055*sin(slab*1.73+x*.2)-.17*rubber);
   diffuseColor.rgb=mix(diffuseColor.rgb,cement*(1.-joint*.41),concrete);
  }
 }`]:[]).join('\n');
const asphaltFinish=`
 float station=vCoastRoadUV.y,x=vCoastRoadUV.x;
 float exposure=.54+.27*sin(station*.0091)+.15*sin(station*.0236+x*.39);
 vec2 wearUv=vec2((x+1.25*sin(station*.013)+.65*sin(station*.038))/27.+.5,
                  (station+5.*sin(station*.017))/180.);
 float wear=texture2D(uCoastPavement,wearUv).r;
 float age=clamp((wear-.67)*1.36,-.32,.30);
 float distanceFade=1.-smoothstep(72.,225.,length(vViewPosition));
 // Route has five 3.5m lanes centered around zero. The paved shoulders
 // do not get a sixth set of wheel tracks.
 float laneIndex=floor((x+${LANE_WIDTH/2})/${LANE_WIDTH});
 float laneX=x-laneIndex*${LANE_WIDTH};
 float weave=.10*sin(station*.028+laneIndex*1.8)+.055*sin(station*.081);
 float pair=abs(abs(laneX+weave)-.82);
 float wheel=1.-smoothstep(.14,.49,pair);
 float traffic=.66+.14*sin(laneIndex*.98+station*.022)+.095*sin(station*.059+laneIndex*2.1);
 float rubber=wheel*traffic*(.84+.26*wear)*(1.-step(2.5,abs(laneIndex)));
 float saltMarine=(.18+.82*exposure)*smoothstep(1.8,7.2,-x);
 diffuseColor.rgb*=vec3(.965,.936,.905)
  *(1.+age*mix(.34,1.,distanceFade)+saltMarine*.095-rubber*mix(.20,.37,distanceFade));
 float gravelStation=station+coastGravelOffset(x),pavementStation=station+coastPavementOffset(x);
 float amount=clamp(${gravelBand},0.,1.);
 float sealWear=clamp(${pavementAhead},0.,1.);
 float gravel=amount;
 if(sealWear>0.){
  // Dust and asphalt chips, not a uniformly dissolving cross-road stripe.
  float bitumen=texture2D(uCoastPavement,vec2(x*.41+.053*sin(station*.61),station*.39+x*.069)).r;
  float mottled=.49+(bitumen-.66)*1.45+.145*sin(x*2.21+station*.69)+.095*sin(x*5.11-station*1.56);
  float cut=clamp(mottled,.16,.84);
  gravel=mix(amount,smoothstep(cut-.19,cut+.19,amount),sealWear);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.127,.097,.066),sealWear*(1.-gravel)*smoothstep(.38,.86,mottled)*.44);
 }
 float mudRelief=0.,mudWet=0.,farmWater=0.,pavedWater=0.,pavedDamp=0.;
 float rain=coastRainBand(station)*(1.-gravel);
 if(rain>.002){
  // Dark damp asphalt, broken by small dry flecks and shallow sky mirrors.
  // No mesh depression or wheel physics: these pools are a surface film.
  float grain=texture2D(uCoastPavement,vec2(x*.075+station*.0025,station*.021+x*.011)).r;
  vec2 wet=coastPavementWetness(station,x,grain);
  float film=smoothstep(.54,.79,grain+.07*sin(x*.51+station*.065));
  pavedDamp=rain*clamp(.42+.34*film+.12*wheel+.38*wet.y,0.,1.);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.53,.58),pavedDamp);
  pavedWater=rain*wet.x;
 }
 if(gravel>0.){
  float aggregate=texture2D(uCoastPavement,vec2(x*.51+station*.017,station*.17+x*.112)).r;
  vec2 rut=coastMudTracks(station,x);
  float breaks=.65+.16*sin(station*.28+x*2.1)+.20*sin(station*.10+x*3.7);
  float channel=rut.x*clamp(breaks+.23*aggregate,0.,1.);
  float pockets=smoothstep(.54,.81,aggregate*.51+.26*sin(station*.11+x*3.2)+wear*.37);
  float lip=rut.y*(.68+.32*aggregate);
  float sediment=.50+.23*sin(station*.087+x*.78)+.15*sin(station*.211-x*1.04)+.12*sin(station*.47+x*2.12);
  float fringe=smoothstep(6.95,10.8,abs(x)+.38*sin(station*.082));
  vec3 dirt=mix(vec3(.183,.117,.070),vec3(.219,.151,.093),sediment)*(.62+.40*wear+.35*aggregate);
  dirt=mix(dirt,vec3(.151,.114,.077)*(.74+.42*aggregate),fringe*.74);
  vec3 packed=mix(vec3(.101,.064,.039),vec3(.157,.105,.068),sediment)*(.90+.29*aggregate);
  vec3 soil=mix(dirt,packed,channel*(.39+.28*pockets))+vec3(.032,.023,.014)*lip;
  vec2 wet=coastFarmWetness(station,x,aggregate);
  // Deeper tone in worn tracks and along wet margins, not a uniform gloss.
  float dampPatch=smoothstep(.53,.80,wear*.78+sediment*.25);
  float damp=clamp(.32+.24*dampPatch+.16*pockets+.29*channel+.33*wet.y,0.,1.);
  soil*=mix(vec3(1.),vec3(.45,.49,.54),damp);
  farmWater=wet.x*gravel;
  soil=mix(soil,vec3(.085,.062,.042)*(.79+.29*aggregate),wet.x*.53);
  diffuseColor.rgb=mix(diffuseColor.rgb,soil,gravel);
  mudRelief=gravel*distanceFade*(.010*lip-.015*channel)*(1.-.70*wet.y);
  mudWet=gravel*damp*(1.-.42*wet.y);
 }
 ${concreteBands}
`;

const paintFinish=`
 float station=vCoastRoadUV.y,x=vCoastRoadUV.x;
 // Sample at chip scale; irregular holes and a duller film without
 // discarding the actual dash or road edge geometry.
 float grain=texture2D(uCoastPavement,vec2(x*.21+.14,station*.042+x*.033)).r;
 float aging=.57+.26*sin(station*.045+x*.39)+.17*sin(station*.153-x*.54);
 float fine=1.-smoothstep(.52,.69,grain);
 float chip=smoothstep(.49,.81,fine*mix(.68,1.26,aging));
 float near=1.-smoothstep(85.,185.,length(vViewPosition));
 float cover=clamp(.94-.24*fine-.55*chip*near,.37,.94);
 diffuseColor.rgb=mix(vec3(.070,.067,.064),diffuseColor.rgb,cover);
 float gravelStation=station+coastGravelOffset(x),pavementStation=station+coastPavementOffset(x);
 float gravel=clamp(${gravelBand},0.,1.);
 float lost=clamp(${paintEnd},0.,1.);
 if(gravel>.50||lost>clamp(.31+.60*grain-.30*chip,.13,.91))discard;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.127,.092,.060),min(1.,gravel+.44*lost));
`;

export function addCoastalPavementWear(asphalt:THREE.MeshStandardMaterial,paint:THREE.MeshStandardMaterial){
 const wear=new THREE.CanvasTexture(coastalWearAtlas());
 wear.wrapS=wear.wrapT=THREE.RepeatWrapping;wear.anisotropy=4;
 asphalt.addEventListener('dispose',()=>{wear.dispose();});
 for(const [material,finish,key] of [[asphalt,asphaltFinish,'pavement'],[paint,paintFinish,'paint']] as const){
  const previous=material.onBeforeCompile,baseKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>baseKey+':coast-'+key+'-wear-v13';
  material.onBeforeCompile=(shader,renderer)=>{
   previous.call(material,shader,renderer);
   shader.uniforms.uCoastPavement={value:wear};
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vCoastRoadUV;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvCoastRoadUV=uv*4.0;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
    '#include <common>\nuniform sampler2D uCoastPavement;\nvarying vec2 vCoastRoadUV;\n'+coastGravelEdgeGLSL)
    .replace('#include <color_fragment>','#include <color_fragment>\n'+finish);
   if(material===asphalt){
    shader.uniforms.uCoastTwilight=coastTwilight;
    shader.uniforms.uFarmSun={value:COAST_SUN};

    bindFarmProbeUniforms(shader.uniforms);
    shader.vertexShader=shader.vertexShader
     .replace('#include <common>','#include <common>\nvarying vec3 vFarmWorld;')
     .replace('#include <project_vertex>','#include <project_vertex>\nvFarmWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>',`#include <common>
     uniform vec3 uFarmSun;
     varying vec3 vFarmWorld;
     `+gravelRutGLSL+coastPuddleGLSL+farmProbeGLSL+COAST_SKY_GLSL)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(1.-.61*max(mudWet,pavedDamp)),.23,max(farmWater,pavedWater));')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec3 mudDx=dFdx(-vViewPosition),mudDy=dFdy(-vViewPosition);
     vec3 mudRx=cross(mudDy,normal),mudRy=cross(normal,mudDx);
     float mudDet=dot(mudDx,mudRx);
     vec3 mudGradient=(dFdx(mudRelief)*mudRx+dFdy(mudRelief)*mudRy)*sign(mudDet)/max(abs(mudDet),.00001);
     normal=normalize(normal-mudGradient);`)
    .replace('#include <opaque_fragment>',`
     float standingWater=max(farmWater,pavedWater);
     if(standingWater>.005){
      vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      // Subtle slope, no color blur. Reduce ripple at the lowest grazing angles.
      float t=uFarmProbeTime;
      float a=sin(vFarmWorld.x*1.48+vFarmWorld.z*.72+t*1.6);
      float b=sin(vFarmWorld.x*.42-vFarmWorld.z*2.07-t*1.2);
      vec3 n=normalize(vec3(.0023*a+.0008*b,1.,.002*b));
      vec3 ray=reflect(-eye,n);
      // Alpha marks geometry. Distant sky stays unwarped, including the solar disc.
      vec4 local=farmWater>.005?farmEnvironment(station,vFarmWorld,ray,true):vec4(0.);
      vec3 reflection=local.rgb;
      if(local.a<.999){
       vec4 distant=farmWater>.005?farmEnvironment(station,vFarmWorld,ray,false):vec4(0.);
       // Use the unwarped baked sky when available; keep the small sun disc
       // analytic to avoid cube-face aliasing and preserve its exact position.
       vec3 sun=normalize(uFarmSun);
       vec3 sky=(distant.a<.05&&dot(distant.rgb,distant.rgb)>.0001&&dot(ray,sun)<.9995)
          ?distant.rgb:coastSkyLinear(ray,sun);
       reflection=mix(sky,local.rgb,local.a);
      }
      // Schlick-style grazing response with an arcade contrast floor.
      float f=pow(1.-clamp(dot(eye,n),0.,1.),5.);
      vec3 waterBody=outgoingLight*vec3(.26,.31,.36)*.35;
      float reflectance=farmWater>=pavedWater?mix(.38,.71,f):mix(.23,.54,f);
      vec3 baseUnderWater=farmWater>=pavedWater?waterBody:outgoingLight*.38;
      outgoingLight=mix(outgoingLight,baseUnderWater+reflection*reflectance,standingWater);
     }
     #include <opaque_fragment>`);
   }
  };
 }
}
