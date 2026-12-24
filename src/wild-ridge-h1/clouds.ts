import * as T from 'three';

// Cache the integer corner values of stratus, NOT a view of the clouds.
// Hardware interpolation at the original smoothed sub-cell coordinates
// replaces four hashes per sample. One R8 lattice is shared by the mountain,
// trees and sky. Remain in world space as the car and the sun move.
export function cloudNoise(){
 // The negative side includes the valley west of the origin. Leave
 // additional space to the east for the smallest cloud folds.
 const side=2048,values=new Uint8Array(side*side);
 const xs=new Float32Array(side),zs=new Float32Array(side);
 const f=Math.fround,fract=(a:number)=>a-Math.floor(a),bias=f(33.33);
 // Match the highp shader's single-precision hash, including at negative cells.
 for(let i=0;i<side;i++){
  xs[i]=fract(f((i-512)*f(.1031)));
  zs[i]=fract(f((i-512)*f(.0973)));
 }
 for(let j=0;j<side;j++){
  const y=fract(f((j-512)*f(.1030)));
  for(let i=0;i<side;i++){
   const x=xs[i],z=zs[i];
   const d=f(f(f(x*f(y+bias))+f(y*f(z+bias)))+f(z*f(x+bias)));
   values[j*side+i]=Math.round(255*fract(f(f(f(x+d)+f(y+d))*f(z+d))));
  }
 }
 const field=new T.DataTexture(values,side,side,T.RedFormat);
 field.minFilter=field.magFilter=T.LinearFilter;
 field.wrapS=field.wrapT=T.RepeatWrapping;
 field.needsUpdate=true;
 return field;
}

// Shared by the sky, terrain, vegetation and ford. Haze is composited in
// output space, at the same point as Three's built-in fog.
export const cloudField=/* glsl */`
 uniform vec3 sunDirection;
 uniform vec4 weather;
 #ifdef RIDGE_CLOUD_LUT
 uniform sampler2D cloudNoise;
 #endif
 float cell(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
 }
 float corners(vec2 k,vec2 t){
  return mix(mix(cell(k),cell(k+vec2(1.,0.)),t.x),mix(cell(k+vec2(0.,1.)),cell(k+1.),t.x),t.y);
 }
 float stratus(vec2 p){
  vec2 k=floor(p),t=fract(p);t=t*t*(3.-2.*t);
  #ifdef RIDGE_CLOUD_LUT
   // The high octaves of the sky projection can extend beyond the
   // lattice at the horizon. Keep the analytic field there.
   #ifdef RIDGE_SKY
    if(any(lessThan(k,vec2(-512.)))||any(greaterThanEqual(k,vec2(1535.))))return corners(k,t);
   #endif
   return texture2D(cloudNoise,(k+t+512.5)/2048.).r;
  #else
   return corners(k,t);
  #endif
 }
 float billows(vec2 p){
  return stratus(p)+.43*stratus(2.83*p+3.)+.19*stratus(7.4*p-4.)-.81;
 }
 // A tongue of the cloud crosses the traverse. Sample close veils and the
 // deeper bank at different depths so gaps move past the car at speed.
 vec3 inCloud(vec3 colour,vec3 ray,float dist){
  if(weather.z<=0.||dist<13.)return colour;
  vec3 p=cameraPosition+ray*min(dist,98.);
  vec2 veil=vec2(p.x*.015+p.z*.031,p.y*.082+.008*p.x);
  float rolling=billows(veil);
  float thickness=clamp(weather.z*(1.+.56*rolling-.10*ray.z),0.,1.);
  float depth=max(dist-13.,0.)*(.0205+.017*rolling);
  float fog=thickness*(1.-exp(-depth*depth));
  vec3 q=cameraPosition+ray*min(dist,226.);
  vec2 folds=vec2(q.x*.008+q.z*.013,q.y*.041-q.z*.005);
  float layer=billows(folds);
  float light=clamp(.52+.84*layer+.39*rolling+ray.y*.63,0.,1.);
  vec3 milk=mix(vec3(.60,.725,.79),vec3(.975,.964,.907),light);
  // The sky and the far silhouettes meet in the same patch of fog.
  fog=mix(fog,weather.z*.984,smoothstep(66.,160.,dist));
  colour=mix(colour,milk,fog);
  vec2 thread=vec2(p.x*.027-p.z*.015,p.y*.165+.018*p.z);
  float streak=stratus(thread)+.37*stratus(thread*3.16);
  return mix(colour,vec3(.966,.978,.95),weather.z*.41*smoothstep(.67,1.16,streak)*smoothstep(19.,72.,dist));
 }
`;

export const hillMist=/* glsl */`
 vec3 ridgeAir(vec3 colour,vec3 worldPoint){
  vec3 eyeRay=worldPoint-cameraPosition;
  float dist=length(eyeRay);
  vec3 ray=eyeRay/max(dist,.001);
  float glow=pow(max(dot(ray,sunDirection),0.),9.);
  float dawn=weather.x, clearSky=weather.y;
  float valley=1.-smoothstep(664.,1072.,worldPoint.y);
  float depth=dist*(.00019+.00016*valley+.000035*dawn);
  vec3 air=mix(vec3(.489,.675,.832),vec3(.225,.320,.550),dawn);
  air=mix(air,mix(vec3(1.,.795,.524),vec3(1.,.539,.338),dawn),glow*.79);
  air=mix(air,vec3(.766,.826,.913),.28*(1.-clearSky));
  colour=mix(colour,air,1.-exp(-depth*(depth+1.13)));

  // One bank clings to the contours on both sides of the valley. Keep
  // the two water crossings, chevrons and low trail clear below it.
  if(dist>32.){
   vec2 xz=worldPoint.xz;
   float zones=4.*billows(xz*.0045);
   float level=worldPoint.y+zones*18.+sin(xz.y*.003+xz.x*.005)*41.;
   float band=(1.-smoothstep(8.,88.,abs(level-738.)))*(1.-smoothstep(778.,935.,worldPoint.y));
   float slope=band*smoothstep(48.,516.,dist);
   float overcast=(1.-clearSky)*smoothstep(32.,510.,dist)*(1.-smoothstep(1310.,1590.,level));
   vec3 wisps=mix(mix(vec3(.798,.885,.922),vec3(.50,.53,.723),dawn),vec3(1.,.86,.659),glow*.94);
   colour=mix(colour,wisps,.91*slope);
   colour=mix(colour,wisps,clamp(overcast*(.29+.26*valley+.12*zones),0.,.66));

   // At the rim look across a finite bank rather than painting the bottom
   // of the valley white. Sample its upper surface back to front. The short
   // and long views of the bridge share the same folds and lit edges.
   float above=smoothstep(783.,844.,cameraPosition.y)*(1.-smoothstep(.008,.085,ray.y));
   if(above>0.&&dist>95.){
    float height=clamp((cameraPosition.y-772.)/max(.046,-ray.y),95.,dist);
    vec2 floorAt=cameraPosition.xz+ray.xz*height;
    float base=(1.-smoothstep(728.,793.,worldPoint.y+billows(floorAt*.009)*52.));
    colour=mix(colour,wisps,above*base*smoothstep(100.,263.,dist));
    // The orchard straight looks east across the gorge almost level with
    // the fog. Anchor the folds to the valley between the two walls. Fixed
    // distances from the eye would sweep the noise along at car speed.
    float orchard=smoothstep(.58,.86,dawn);
    vec3 bank=colour;
    if(orchard>0.&&ray.x>.24){
     float across=smoothstep(.24,.78,ray.x);
     for(int i=0;i<4;i++){
      float reach=(1820.-85.*float(i)-cameraPosition.x)/ray.x;
      if(reach>=dist)continue;
      vec3 p=cameraPosition+ray*reach;
      float fold=billows(p.xz*.005);
      float cap=806.+16.*fold+6.*sin(.017*p.z+.008*p.x);
      float depth=1.-smoothstep(cap-34.,cap+34.,p.y);
      float cloud=across*depth*smoothstep(0.,115.,dist-reach);
      bank=mix(bank,wisps,above*cloud*.74);
     }
    }
    if(orchard<1.)for(int i=0;i<6;i++){
     float reach=1310.*exp2(-.68*float(i));
     if(reach>dist)continue;
     vec3 p=cameraPosition+ray*reach;
     float gorge=1.-smoothstep(340.,870.,distance(p.xz,vec2(2380.,668.)));
     vec2 uv=p.xz*.009;
     float roll=billows(uv);
     float cap=771.+gorge*56.+roll*85.;
     float depth=1.-smoothstep(cap-30.,cap+18.,p.y);
     float edge=smoothstep(0.,.34*reach,dist-reach);
     #ifdef RIDGE_CLOUD_LUT
      if(depth<=0.)continue;
     #endif
     float light=clamp(.28+roll*.57+smoothstep(cap-49.,cap,p.y)*.76
                  +.37*billows(3.4*uv+19.),0.,1.);
     vec3 foam=mix(vec3(.555,.687,.787),vec3(1.,.983,.911),light);
     colour=mix(colour,mix(foam,wisps,.64*dawn),above*edge*depth*.91);
    }
    colour=mix(colour,bank,orchard);
   }
  }
  float shaft=glow*smoothstep(16.,290.,dist)*(.22+.31*weather.w)*clearSky*(1.-dawn*.83);
  return inCloud(mix(colour,vec3(1.,.844,.562),shaft),ray,dist);
 }
`;
