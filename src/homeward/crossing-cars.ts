import * as T from 'three';
import {type Afterglow} from './afterglow';
// Bodies, glass, rubber and lamps share one opaque draw per vehicle.
// Finish ids: 0 matte, 1 painted, 2 tinted glass, 3 self-lit, 4 passenger windows.
export function coachFinish(look:Afterglow){
 const material=new T.MeshLambertMaterial({vertexColors:true});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,look.uniforms);
  shader.vertexShader='attribute float finish; varying float coat;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n coat=finish;');
  shader.fragmentShader=look.radiance+'\nuniform vec3 westSun; varying float coat;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 V=normalize(vViewPosition);
   vec3 D=inverseTransformDirection(reflect(-V,normal),viewMatrix);
   vec3 c=mix(vec3(.035,.018,.041),horizonLight(D,westSun),smoothstep(-.145,.065,D.y));
   ${look.journey?`
   float lit=journey.x+journey.y;
   if(lit>0.)c=mix(c,chapterSky(D,westSun)*vec3(.65,.73,.84),lit);
   if(harbourLight>0.)c=mix(c,summer(D)*vec3(.71,.84,.89),harbourLight);`:''}
   float edge=pow(1.-max(0.,dot(V,normal)),3.);
   if(coat>3.5)outgoingLight=diffuseColor.rgb*.56+c*(.054+.155*edge);
   else if(coat>2.5)outgoingLight=diffuseColor.rgb*1.6;
   else if(coat>1.5)outgoingLight=outgoingLight*.48+c*(.18+.49*edge);
   else if(coat>.5)outgoingLight+=c*(.052+.29*edge);
   #include <opaque_fragment>`);
 };
 return material;
}
