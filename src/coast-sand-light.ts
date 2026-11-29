import * as THREE from 'three';
import {COAST_SUN} from './coast-dusk';
import {COAST_RUNOFF_BAYS} from './coast-runoff';
import {KENTING_INSTALLATION} from './kenting-installation';

/** Coastal-only sunset response on the EXISTING sand/shore material.
 * The sea's FFT and wet-surface appearance cannot be transplanted to terrain:
 * this keeps the PBR sand receiver and adds a small, view-dependent wet sheen.
 * The UV's X coordinate is the authored beach cross-section (-26m shore).
 * No additional meshes, shadow maps, water samplers or render targets.
 */
export function addCoastSandLight(material:THREE.MeshStandardMaterial){
 // Use the authored bay spans. Dry gravel reads differently from coastal rock;
 // only the inner shelf loses the wet cliff overlay.
 const runoffSpans=KENTING_INSTALLATION.mode==='immediate'?COAST_RUNOFF_BAYS.map(({start,full,release,end})=>
  'smoothstep('+start+'.,'+full+'.,capeStation)*(1.-smoothstep('+release+'.,'+end+'.,capeStation))').join('+'):'0.';
 material.onBeforeCompile=shader=>{
  shader.uniforms.uCoastSandSun={value:COAST_SUN.clone()};
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>',`#include <common>
varying vec3 vCoastSandWorld;
varying float vCoastSandProfileX;
varying float capeStation;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
vCoastSandWorld=(modelMatrix*vec4(position,1.0)).xyz;
vCoastSandProfileX=uv.x;capeStation=uv.y*4.;`);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
uniform vec3 uCoastSandSun;
varying vec3 vCoastSandWorld;
varying float vCoastSandProfileX;
varying float capeStation;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
// Dry sand gets its tonal grain baked into vertex colors; only the
// narrow wet shoreline evaluates the glancing sunset reflection.
vec3 coastSkyFill=vec3(0.);
float originalCape=smoothstep(6060.,6090.,capeStation)*(1.-smoothstep(6970.,7010.,capeStation));
float reefBank=max(smoothstep(1230.,1380.,capeStation)*(1.-smoothstep(2320.,2540.,capeStation)),
 smoothstep(7970.,8090.,capeStation)*(1.-smoothstep(8650.,8810.,capeStation)));
float recoveryBed=clamp(${runoffSpans},0.,1.)*(1.-smoothstep(13.,17.,-vCoastSandProfileX));
float cape=(1.-recoveryBed)*max(originalCape,reefBank)
 *smoothstep(11.,11.8,-vCoastSandProfileX)*(1.-smoothstep(27.,33.,-vCoastSandProfileX));
if(cape>0.){
 vec2 p=vCoastSandWorld.xz;
 float drift=1.2*sin(.066*p.x+.024*p.y)+.62*sin(.083*p.y);
 float bedding=dot(p,vec2(.21,.34))+vCoastSandWorld.y*.84+drift;
 float joint=abs(fract(bedding*.28)-.5)*2.;
 float crosscut=abs(fract(dot(p,vec2(.18,-.09))+.24*sin(bedding*.22))-.5)*2.;
 float edge=min(joint,crosscut);
 float shade=.5+.5*sin(floor(bedding*.28)*19.3+floor(dot(p,vec2(.18,-.09)))*2.6);
 float detail=1.-smoothstep(.10,.75,max(fwidth(p.x),fwidth(p.y)));
 float grain=detail*sin(p.x*3.7+p.y)*sin(p.y*2.4-p.x*.7);
 vec3 rock=mix(vec3(.12,.119,.105),vec3(.31,.29,.25),shade*.55+.26+.13*grain);
 float dip=vCoastSandWorld.y*1.65+dot(p,vec2(.102,-.074))+.41*drift;
 float bed=sin(dip)+.28*sin(dip*2.82+1.);
 float toe=smoothstep(-4.9,-2.3,vCoastSandWorld.y);
 vec3 shoreBeds=mix(vec3(.125,.162,.178),vec3(.396,.343,.247),smoothstep(-.60,.20,bed));
 rock=mix(rock,shoreBeds*(.69+.31*toe)*(.88+.13*shade),reefBank*.84);
 rock*=mix(.90,mix(.65,1.,smoothstep(.015,.12,edge)),detail);
 diffuseColor.rgb=mix(diffuseColor.rgb,rock,cape);
 // Broken cliff beds face away from the low sun. Keep the silhouette dark
 // but let blue evening skylight and warm sandstone seams separate the beds.
 // Use the same metre-space joints and dip as their sunlit faces.
 float layer=smoothstep(-.42,.33,bed);
 float fissure=smoothstep(.025,.16,edge);
 float rim=1.-smoothstep(.035,.25,abs(bed-.04));
 coastSkyFill=reefBank*cape*(mix(vec3(.017,.023,.029),vec3(.043,.038,.030),layer)
   *( .70+.30*fissure)+vec3(.008,.006,.004)*rim)*( .78+.22*toe);

}
if(recoveryBed>0.){
 vec2 gravelUV=vCoastSandWorld.xz;
 float grit=sin(gravelUV.x*3.8+gravelUV.y*1.1)*sin(gravelUV.y*5.4-gravelUV.x*.71);
 float detail=1.-smoothstep(.13,.62,max(fwidth(gravelUV.x),fwidth(gravelUV.y)));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.49,.22)*(.91+.16*detail*grit),recoveryBed*.88);
}
float coastWetSand=0.0;
if(vCoastSandProfileX>-27.0 && vCoastSandProfileX<-10.8){
 coastWetSand=smoothstep(-27.0,-22.5,vCoastSandProfileX)
   *(1.0-smoothstep(-18.5,-10.8,vCoastSandProfileX))*(1.-recoveryBed);
 vec3 toEye=normalize(cameraPosition-vCoastSandWorld);
 vec3 eveningReflection=reflect(-uCoastSandSun,vec3(0.0,1.0,0.0));
 float sunGlance=pow(max(dot(toEye,eveningReflection),0.0),13.0);
 float ripple=sin(vCoastSandWorld.x*.33+vCoastSandWorld.z*.49);
 diffuseColor.rgb*=(1.0-.13*coastWetSand);
 diffuseColor.rgb+=(1.-cape)*vec3(.30,.17,.065)*coastWetSand*sunGlance*(.8+.2*ripple);
}`)
   .replace('#include <opaque_fragment>','outgoingLight+=coastSkyFill;\n#include <opaque_fragment>')
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
// Wet shoreline reflects sunlight more tightly than the dry beach.
roughnessFactor=mix(roughnessFactor,.62,coastWetSand*.62);`);
 };
 material.customProgramCacheKey=()=> 'coast-sand-sunset-strike-v4';
}
