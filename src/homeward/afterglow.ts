import * as T from 'three';
import {passage,passageSky} from './passage';
import {stationWalk} from './places';
import {point,sample} from './route';

// The same west-facing radiance field feeds the sky, ocean, paint and road.
// Keep the disc independent of the cloud plate so that it follows the solar arc.
export const westernSky = /* glsl */`
 uniform sampler2D westernClouds;
 uniform float dusk,storm;
 vec3 west(vec3 d,vec3 light){
  float az=atan(-d.z,-d.x);
  float edge=max(abs(az+.13)-.7,0.);
  float arc=clamp(az+.13,-.7,.7)+sign(az+.13)*edge/(1.+edge*2.45);
  float u=.5+arc*.44;
  float v=max(0.,d.y)*1.62;
  vec2 uv=vec2(u,clamp(v+.009,.004,.997));
  vec3 cloud=texture2D(westernClouds,uv).rgb;
  float blend=(1.-smoothstep(1.19,2.32,abs(az)))*(1.-smoothstep(.77,1.,v));
  vec3 air=mix(vec3(.67,.31,.23),vec3(.037,.109,.272),smoothstep(0.,.54,d.y));
  vec3 c=mix(air,cloud,blend);
  float delta=length(d-light);
  float haze=1.-smoothstep(-.04,.053,d.y);
  c=mix(c,vec3(.92,.49,.235),.55*haze);
  c+=vec3(1.,.58,.18)*(.26*exp(-delta*4.)+.85*exp(-delta*22.));
  c=mix(c,vec3(1.8,1.53,.98),1.-smoothstep(.019,.021,delta));
  if(storm>0.){
   // Looking down the valley: a silver break under a heavy indigo cloud base.
   float x=.5+.365*sin(az+.89);
   vec3 deck=texture2D(westernClouds,vec2(x,.022+.95*clamp(d.y*1.86,0.,1.))).rgb;
   float density=dot(deck,vec3(.27,.48,.25));
   vec3 blue=mix(vec3(.008,.018,.054),vec3(.082,.189,.35),smoothstep(.035,.69,density));
   float opening=exp(-6.3*max(0.,d.y))*smoothstep(.0,.58,density);
   blue+=vec3(.07,.145,.154)*opening;
   blue+=vec3(.19,.088,.046)*exp(-15.*abs(d.y-.041))*pow(max(0.,cos(az+1.38)),7.);
   c=mix(c,blue,storm);
  }
  return c;
 }`;

// A repeatable swatch of aggregate, worn streaks and roughness. Filtered in metres
// with mipmaps; independent of camera motion and frame rate.
function aggregate(){
 const n=256,data=new Uint8Array(n*n*4);
 let seed=71;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const source=Float32Array.from({length:n*n},random);
 const at=(x:number,y:number)=>source[(x&255)+((y&255)<<8)];
 const blend=(a:number,b:number,t:number)=>a+(b-a)*t*t*(3-2*t);
 const noise=(x:number,y:number,u:number,v=u)=>{
  const i=Math.floor(x/u),j=Math.floor(y/v),k=(x%u)/u;
  const line=(b:number)=>blend(at(i,b),at((i+1)%(n/u),b),k);
  return blend(line(j),line((j+1)%(n/v)),y%v/v);
 };
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+y*n);
  data[i]=255*(.67*at(x,y)+.33*noise(x,y,2));
  data[i+1]=255*(.52*noise(x,y,32)+.28*noise(x,y,16)+.14*noise(x,y,8)+.06*noise(x,y,2));
  data[i+2]=255*(.47*noise(x,y,4,32)+.29*noise(x,y,2,16)+.24*noise(x,y,1,8));
  data[i+3]=255*random();
 }
 const map=new T.DataTexture(data,n,n);
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
// Orient the tall bank just offshore. Cloud direction is independent of
// camera yaw, shared by Ultra Water and the car's clear coat.
export const summerSky=`
 uniform float harbourLight;
 uniform sampler2D cumulus;
 vec3 summer(vec3 ray){
  float az=atan(ray.x,-ray.z);
  float edge=max(abs(az)-.99,0.);
  float u=.48+.32*(clamp(az,-.99,.99)+sign(az)*edge/(1.+edge*3.1));
  float v=max(0.,ray.y)*2.51;
  vec3 cloud=texture2D(cumulus,vec2(clamp(u,.004,.996),clamp(v,.004,.996))).rgb;
  vec3 air=mix(vec3(.54,.9,.98),vec3(.012,.15,.59),smoothstep(-.05,.45,ray.y));
  vec3 c=mix(air,cloud,(1.-smoothstep(.79,1.,v))*(1.-smoothstep(1.6,2.72,abs(az))));
  return mix(vec3(.91,.965,.88),c,smoothstep(-.053,.067,ray.y));
 }`;
export async function afterglow(station=false,canopy=false,harbour=false,journey=false){
 const loader=new T.TextureLoader();
 const [sky,summer,night]=await Promise.all([
  loader.loadAsync(new URL('./western-squall.webp',import.meta.url).href),
  harbour?loader.loadAsync(new URL('./harbour-cumulus.webp',import.meta.url).href):null,
  journey?loader.loadAsync(new URL('./lantern-sky.webp',import.meta.url).href):null,
 ]);
 for(const map of [sky,summer,night])if(map)map.colorSpace=T.SRGBColorSpace;
 const radiance=(harbour?summerSky:'')+westernSky+(journey?passageSky+`
  vec3 horizonLight(vec3 d,vec3 sun){
   return journey.z>0.?mix(west(d,sun),chapterSky(d,sun),journey.z):west(d,sun);
  }`:'\n#define horizonLight west\n');
 const frame=sample(stationWalk);
 const axis=new T.Vector2(Math.cos(frame.h),Math.sin(frame.h));
 const uniforms={harbourLight:{value:0},cumulus:{value:summer??sky},lanternSky:{value:night??sky},journey:{value:new T.Vector4()},afternoon:{value:0},spanCenter:{value:point(stationWalk)},spanAxis:{value:axis},westernClouds:{value:sky},grit:{value:aggregate()},dusk:{value:0},storm:{value:0},westSun:{value:new T.Vector3()}};
 const smooth=T.MathUtils.smoothstep;
 function light(s:number,sun:T.Vector3,showers:boolean){
  const hour=uniforms.journey.value;
  if(journey)passage(s,hour);
  uniforms.afternoon.value=smooth(s,6110,7200)*(1-smooth(s,8390,9740));
  const t=smooth(s,14840,15710)*(1-smooth(s,17950,18850));
  const rain=station&&showers?smooth(s,13560,14060)*(1-smooth(s,14990,15295)):0;
  uniforms.harbourLight.value=harbour?smooth(s,2200,2590)*(1-smooth(s,4190,4550)):0;
  uniforms.storm.value=rain;
  uniforms.dusk.value=Math.max(hour.z,t+rain*(1-t));
  uniforms.westSun.value.copy(sun);
  return t;
 }
 function enamel(car:T.Group){
  const seen=new Set<T.Material>();
  car.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(seen.has(m)||!(m instanceof T.MeshStandardMaterial))continue;
    seen.add(m);
    if(m.color.r<.12||m.color.r<m.color.g*2.4||m.roughness>.58)continue;
    const init=m.onBeforeCompile.bind(m);
    m.onBeforeCompile=(shader,r)=>{
     init(shader,r);Object.assign(shader.uniforms,uniforms);
     shader.fragmentShader=radiance+'\nuniform vec3 westSun,spanCenter; uniform vec2 spanAxis;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      ${harbour?`if(harbourLight>0.){
       vec3 eye=normalize(vViewPosition);
       vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
       float facing=1.-clamp(dot(eye,normal),0.,1.);
       vec3 blue=summer(ray);
       float reflected=(.055+.32*facing*facing)*smoothstep(-.09,.19,ray.y);
       outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.18,.79,.54)+blue*vec3(1.,.88,.54)*reflected,harbourLight);
      }`:''}
      ${journey?`if(journey.x+journey.y>0.){
       vec3 V=normalize(vViewPosition);
       vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
       vec3 shine=chapterSky(R,westSun);
       float rim=1.-clamp(dot(V,normal),0.,1.);
       outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.12,.78,.68)+shine*vec3(1.,.86,.75)*(.043+.36*rim*rim)*smoothstep(-.03,.14,R.y),journey.x+journey.y);
      }`:''}
      if(dusk>.0){
       vec3 V=normalize(vViewPosition);
       vec3 ray=inverseTransformDirection(reflect(-V,normal),viewMatrix);
       float rim=pow(1.-max(0.,dot(normal,V)),3.);
       vec3 coat=horizonLight(ray,westSun)*smoothstep(-.065,.08,ray.y);
       vec3 candy=outgoingLight*vec3(.88,.64,.77)+coat*(.099+.65*rim);
       if(storm>0.){
        vec3 P=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz-spanCenter;
        float height=max(.045,ray.y);
        vec2 pos=P.xz+ray.xz*(8.-P.y)/height;
        float z=dot(pos,vec2(-spanAxis.y,spanAxis.x));
        float deck=(1.-smoothstep(3.55,5.35,abs(z)))*(1.-smoothstep(15.,20.,abs(dot(pos,spanAxis))));
        float strip=exp(-3.4*abs(abs(z)-2.8))+exp(-3.8*abs(z));
        candy=mix(candy,candy*.62+vec3(1.,.52,.18)*(.13+1.28*strip)*(.31+rim),deck*storm);
        float wetEdge=pow(1.-clamp(dot(V,normal),0.,1.),2.);
        candy+=storm*vec3(.023,.044,.08)*wetEdge;
       }
       outgoingLight=mix(outgoingLight,candy,dusk);
      }
      #include <opaque_fragment>`);
    };
    m.needsUpdate=true;
   }
  });
 }
 return {journey,radiance,harbour,canopy,station,uniforms,light,enamel};
}
export type Afterglow=Awaited<ReturnType<typeof afterglow>>;

// Water remains in the greybox low spots. The orange ribbon on the wet aggregate
// is a broader anisotropic solar reflection, interrupted by the wheel tracks.
export const bitumen = /* glsl */`
 if(dusk>.001){
  vec2 st=vRoad, uvM=vec2(st.y,st.x-16000.);
  vec3 ray=reflect(normalize(vRoadWorld-cameraPosition),roadUp);
  float dist=length(vRoadWorld-cameraPosition);
  float nearFade=1.-smoothstep(36.,174.,dist);
  vec4 gritA=texture2D(grit,uvM*.37),gritB=texture2D(grit,uvM*vec2(.086,.059));
  float grain=(gritA.r-.5)*.88+(gritA.g-.5)*.29+(gritB.b-.5)*.48;
  float spot=texture2D(lows,vec2(.5+st.y/25.6,st.x/1024.)).r;
  float puddle=smoothstep(.26,.81,spot+.36*(gritA.g-.5)+.14*grain)*(1.-smoothstep(10.,11.4,abs(st.y)));
  float track=1.-smoothstep(.10,.41,abs(abs(mod(st.y+2.,4.)-2.)-1.13+.10*gritB.g));
  float seam=1.-smoothstep(.015,.044+fwidth(st.y),abs(mod(st.y+.65,4.)-.08));
  float rough=clamp(.72-.49*puddle+.28*grain+.10*track+.27*(gritB.g-.5),.05,1.);
  vec3 asphalt=dryPaving*vec3(.72,.93,1.22)*(.98+.5*grain+.28*(gritB.g-.5)-.12*track-.23*seam);
  vec3 result=asphalt;
  if(film>.001){
   vec3 r=normalize(ray+vec3((gritB.r-.5)*.027,(gritA.g-.5)*.15,(gritA.r-.5)*.044)*rough);
   float ripple=0.;
   if(storm>0.&&nearFade>0.){
    vec2 cell=uvM*1.65;
    vec4 scatter=texture2D(grit,(floor(cell)+.5)/256.);
    vec2 drop=fract(cell)-.5-(scatter.xy-.5)*.54;
    float phase=fract(age*2.7+scatter.w);
    float wave=length(drop)-phase*.36;
    ripple=exp(-wave*wave*1700.)*(1.-phase)*(1.-smoothstep(7.,29.,dist))*storm*shower*smoothstep(.15,.78,scatter.x);
    r=normalize(r+vec3(drop.x,.26,drop.y)*ripple);
   }
   vec3 skyshine=horizonLight(r,sunDir);
   vec4 proj=projectRoad*vec4(vRoadWorld,1.);
   vec2 uv=.5+.5*proj.xy/max(.01,proj.w);
   vec2 smear=vec2(.001,.013)*rough;
   uv+=vec2(gritA.a-.5,grain)*smear*(1.66+storm*.79)+vec2(.005,.023)*ripple;
   vec4 reflected=texture2D(port,uv)*.56+.22*(texture2D(port,uv+smear)+texture2D(port,uv-smear));
   vec2 border=smoothstep(vec2(.0),vec2(.045),min(uv,1.-uv));
   float alpha=border.x*border.y*reflected.a*nearFade;
   vec3 spec=mix(skyshine,reflected.rgb*(.9+1.65*smoothstep(.55,.9,reflected.r)),alpha);
   float fres=pow(clamp(1.-dot(ray,roadUp),0.,1.),4.);
   float gloss=clamp((.045+.37*fres+.57*puddle)*(1.25-rough)*(.91+.75*grain),0.,.82)*nearFade;
   gloss=mix(gloss,clamp(gloss+.11+.16*fres+.13*puddle,0.,.9)*nearFade,storm);
   spec+=storm*reflected.rgb*alpha*smoothstep(.3,.98,reflected.r)*1.1;
   vec3 delta=r-sunDir;
   float vertical=dot(delta,roadUp);
   vec3 across=delta-roadUp*vertical;
   float w=.012+.028*rough;
   float strength=1./(1.+dot(across,across)/(w*w)+vertical*vertical*32.);
   vec3 gleam=vec3(1.,.414,.114)*strength*strength*(1.-.86*alpha)*(1.1+1.65*grain);
   gleam*=1.-storm;
   if(power>.01&&nearFade>.01){
    float lamps=0.;
    for(int i=0;i<8;i++){
     vec3 diff=normalize(bulb[i].xyz-vRoadWorld)-r;
     float h=dot(diff,roadUp);
     vec3 side=diff-roadUp*h;
     float fall=1./(1.+dot(side,side)*760.+h*h*38.);
     lamps+=bulb[i].w*fall*fall;
    }
    gleam+=power*vec3(.9,.42,.118)*lamps*(.56+1.25*grain);
   }
   vec3 filmColor=mix(asphalt*.53,spec,gloss)+gleam*nearFade;
   if(storm>0.){
    // Warm spill at the glazed span; the panes and lettering themselves are in port.
    float arch=st.x-${stationWalk}.;
    float spill=1./(1.+arch*arch*.024);
    vec3 amber=vec3(1.,.43,.109)*spill*(.082+.1*puddle+grain*.076);
    filmColor+=storm*(amber+ripple*vec3(.11,.165,.21));
   }
   result=mix(asphalt,filmColor,smoothstep(.0,.58,film));
  }
  outgoingLight=mix(outgoingLight,result,dusk);
 }`;
