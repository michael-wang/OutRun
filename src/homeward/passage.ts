import {MathUtils,Vector4} from 'three';

// Ordered by station. Pausing, jumping to a chapter and replaying never
// advance the clock of a vista. The red bridge holds its own exposure.
export function passage(s:number,out=new Vector4()){
 const fade=(from:number,to:number)=>MathUtils.smoothstep(s,from,to);
 return out.set(1-fade(1540,2600),fade(5250,5760)*(1-fade(11570,12750)),
  fade(17960,18750),fade(19300,21080));
}

// Fixed bearings, including when looking through the hairpin in the opposite
// direction. Light on the car and water samples the same hemisphere as the sky.
export const passageSky=/* glsl */`
 uniform vec4 journey;
 uniform sampler2D lanternSky;
 uniform float afternoon;
 vec3 chapterSky(vec3 d,vec3 sun){
  float x=atan(d.x,-d.z);
  float h=max(0.,d.y);
  vec3 result=vec3(0.);
  if(journey.x>0.){
   // Morning over the breakwater. The inner harbour catches light first.
   float u=.48+.44*sin(x+.12);
   float v=clamp(.02+2.12*h,.002,.997);
   vec3 sky=texture2D(cumulus,vec2(u,v)).rgb;
   float L=dot(sky,vec3(.27,.57,.16));
   vec3 dawn=mix(vec3(1.,.493,.208),vec3(.038,.193,.455),smoothstep(0.,.36,h));
   dawn=mix(dawn,sky*vec3(1.56,.89,.88)+vec3(.054,.018,.057),smoothstep(.16,.83,L)*.85);
   dawn=mix(dawn,vec3(.023,.117,.33),smoothstep(.75,1.,v));
   dawn=mix(vec3(1.,.644,.286),dawn,smoothstep(-.025,.083,d.y));
   float delta=length(d-sun);
   result=dawn+vec3(1.,.53,.172)*(.38*exp(-3.6*delta)+1.6*exp(-14.*delta))+
          vec3(2.,2.,1.68)*(1.-smoothstep(.027,.028,delta));
  }else if(journey.y>0.){
   float u=.5+.47*sin(x-.94);
   float v=clamp(.03+h*2.15,.01,.99);
   vec3 mass=texture2D(cumulus,vec2(u,v)).rgb;
   vec3 air=mix(vec3(.78,.927,1.),vec3(.021,.191,.46),smoothstep(0.,.37,h));
   vec3 c=mix(air,mass,.95*smoothstep(-.013,.072,d.y)*(1.-smoothstep(.82,1.,v)));
   float milk=pow(clamp(dot(d,sun),0.,1.),6.);
   c=mix(c,c*vec3(1.38,.88,.79)+vec3(.35,.135,.058)*exp(-8.*h),afternoon);
   result=c+vec3(1.,.82,.54)*(.13+.19*afternoon)*milk;
  }else{
  // The west afterglow stays behind the sea stacks. A second darker bank
  // opens around the lighthouse when the final turn faces east.
  float u=.49+.46*sin(x-2.06);
  float v=clamp(.018+1.97*h,.002,.999);
  vec3 ink=texture2D(lanternSky,vec2(u,v)).rgb;
  ink=mix(ink,vec3(.003,.008,.062),smoothstep(.78,1.,v));
  ink=mix(vec3(.89,.172,.063),ink,smoothstep(-.061,.045,d.y));
  float dotSun=length(sun-d);
  vec3 day=west(d,sun);
  day=mix(day,ink,journey.w);
  day+=vec3(.6,.366,.135)*exp(-7.*dotSun)*(1.-journey.w);
   result=day;
  }
  return result;
 }
`;
