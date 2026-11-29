import * as THREE from 'three';

const WIDTH=128;
export const COAST_LAMP_RANGE=38;

// The rebuilt route can turn back in world Z. Project onto its long axis when
// it separates the fixture volumes better. One scalar texel lookup stays
// sufficient if projected neighbours have at least two light radii of space.
export function coastLampAtlas(heads:readonly THREE.Vector3[],poles?:ReadonlyMap<THREE.Vector3,THREE.Vector4>){
 const chord=new THREE.Vector2(heads.at(-1)!.x-heads[0].x,heads.at(-1)!.z-heads[0].z).normalize();
 const worldZ=new THREE.Vector2(0,1);
 const at=(h:THREE.Vector3,axis:THREE.Vector2)=>h.x*axis.x+h.z*axis.y;
 const gap=(axis:THREE.Vector2)=>{
  const points=heads.map(h=>at(h,axis)).sort((a,b)=>a-b);
  return points.slice(1).reduce((g,v,i)=>Math.min(g,v-points[i]),Infinity);
 };
 const clearance=2*COAST_LAMP_RANGE+1;
 const forward=gap(worldZ),diagonal=gap(chord);
 let axis=forward>=clearance||diagonal<=forward?worldZ:chord;
 if(Math.max(forward,diagonal)<clearance){
  let best=gap(axis);
  // Sharper bends can compress the same lamps on both usual axes.
  // Choose a wider separating direction before baking the one-lookup grid.
  for(let degrees=-45;degrees<=45;degrees+=1){
   const angle=THREE.MathUtils.degToRad(degrees),candidate=new THREE.Vector2(Math.sin(angle),Math.cos(angle));
   const separation=gap(candidate);
   if(separation>best){axis=candidate;best=separation;}
  }
 }
 const alternatives=gap(axis)<2*COAST_LAMP_RANGE+1;
 const ordered=[...heads].sort((a,b)=>at(a,axis)-at(b,axis));
 const firstZ=Math.floor(at(ordered[0],axis));
 const rows=Math.ceil((Math.ceil(at(ordered.at(-1)!,axis))-firstZ+1)/WIDTH);
 // PC appends one RGBA record per pole to the same texture. A lookup in the
 // position grid points directly at that fixture's base and transformer flag.
 const cells=WIDTH*rows,fixtureEnd=cells*(alternatives?2:1);
 const totalRows=rows*(alternatives?2:1)+(poles?Math.ceil(ordered.length/WIDTH):0);
 const data=new Float32Array(WIDTH*totalRows*4);
 if(poles)ordered.forEach((head,i)=>poles.get(head)!.toArray(data,(fixtureEnd+i)*4));
 let next=0;
 for(let i=0;i<WIDTH*rows;i++){
  const z=firstZ+i+.5;
  while(next+1<ordered.length&&z>(at(ordered[next],axis)+at(ordered[next+1],axis))*.5)next++;
  ordered[next].toArray(data,i*4);
  if(poles)data[i*4+3]=fixtureEnd+next;
  if(alternatives){
   const prev=next>0?Math.abs(z-at(ordered[next-1],axis)):Infinity;
   const later=next+1<ordered.length?Math.abs(z-at(ordered[next+1],axis)):Infinity;
   const alternate=prev===Infinity&&later===Infinity?next:prev<later?next-1:next+1;
   const j=cells+i;ordered[alternate].toArray(data,j*4);
   if(poles)data[j*4+3]=fixtureEnd+alternate;
  }
 }
 const texture=new THREE.DataTexture(data,WIDTH,totalRows,THREE.RGBAFormat,THREE.FloatType);
 texture.name='coast-fixed-lamp-positions';texture.needsUpdate=true;
 return {texture,firstZ,axis,cells,alternatives,poleShadows:!!poles};
}

const lighting=new WeakMap<THREE.Scene,ReturnType<typeof coastLampAtlas>>();
export function registerCoastLamps(scene:THREE.Scene,heads:readonly THREE.Vector3[],poles?:ReadonlyMap<THREE.Vector3,THREE.Vector4>){
 const atlas=coastLampAtlas(heads,poles);
 lighting.set(scene,atlas);
 return ()=>{lighting.delete(scene);atlas.texture.dispose();};
}

// Test the segment from the bulb to the *actual shaded surface*. A horizontal
// crossarm above its own bulb cannot project onto level ground. Its silhouette
// is only received above the bulb; transformer brackets can also block lower rays.
const poleOcclusionGLSL=/* glsl */`
 float coastArmBlock(vec3 ray,vec2 inland,float reach,float dy,vec2 center,vec2 halfSize){
  if(abs(ray.y)<.001)return 0.;
  float t=dy/ray.y;
  if(t<=0.||t>=1.)return 0.;
  vec2 q=ray.xz*t;
  vec2 uv=vec2(dot(q,inland)-reach,dot(q,vec2(-inland.y,inland.x)))-center;
  vec2 edge=abs(uv)-halfSize;
  float blur=.055+.16*(1.-t);
  return 1.-smoothstep(-blur,blur,max(edge.x,edge.y));
 }
 float coastPoleBlock(vec3 ray,vec3 head,vec4 pole){
  vec2 axis=pole.xz-head.xz;
  float reach=length(axis);
  vec2 inland=axis/reach;
  if(dot(ray.xz,inland)<reach-1.6)return 0.;
  float t=clamp(dot(axis,ray.xz)/max(.001,dot(ray.xz,ray.xz)),0.,1.);
  float y=head.y+ray.y*t;
  float blur=.055+.17*(1.-t);
  float shaft=(1.-smoothstep(.245-blur,.245+blur,length(ray.xz*t-axis)))
             *smoothstep(pole.y-.14,pole.y+.02,y)*(1.-smoothstep(head.y+1.84,head.y+1.94,y));
  float arm=coastArmBlock(ray,inland,reach,1.35,vec2(0.),vec2(1.525,.11));
  if(pole.w>.5)arm=max(arm,coastArmBlock(ray,inland,reach,-.93,vec2(-.58,0.),vec2(.54,.56)));
  return max(shaft,arm);
 }`;

export function coastLampPoleShadowsActive(scene:THREE.Scene){return lighting.get(scene)?.poleShadows??false;}

const adapted=new WeakSet<THREE.Material>();
export function lightCoastMaterial(scene:THREE.Scene,material:THREE.Material,ground=false){
 const atlas=lighting.get(scene);
 if(!atlas||!(material instanceof THREE.MeshStandardMaterial)||adapted.has(material))return;
 adapted.add(material);
 const poleShadows=ground&&atlas.poleShadows;
 const previous=material.onBeforeCompile.bind(material),baseKey=material.customProgramCacheKey();
 material.onBeforeCompile=(shader,renderer)=>{
  previous(shader,renderer);
  shader.uniforms.coastLampHeads={value:atlas.texture};
  shader.uniforms.coastLampAxis={value:atlas.axis};
  shader.uniforms.coastLampFirstZ={value:atlas.firstZ};
  // Keep the stock attenuation, BRDF and fog. Block only this fixture's
  // direct contribution on desktop ground receivers.
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_pars_begin>',`#include <lights_pars_begin>
   #if NUM_POINT_LIGHTS == 1
   uniform highp sampler2D coastLampHeads;
   uniform vec2 coastLampAxis;
   uniform float coastLampFirstZ;
   ${poleShadows?poleOcclusionGLSL:''}
   void getCoastLampInfo(PointLight lamp,vec3 viewPos,out IncidentLight light){
    vec3 worldPosition=cameraPosition+transpose(mat3(viewMatrix))*viewPos;
    float z=dot(worldPosition.xz,coastLampAxis);
    int i=clamp(int(floor(z-coastLampFirstZ)),0,${atlas.cells-1});
    vec4 fixture=texelFetch(coastLampHeads,ivec2(i%${WIDTH},i/${WIDTH}),0);
    ${atlas.alternatives?`int j=i+${atlas.cells};
    vec4 other=texelFetch(coastLampHeads,ivec2(j%${WIDTH},j/${WIDTH}),0);
    vec3 delta=worldPosition-fixture.xyz,second=worldPosition-other.xyz;
    if(dot(second,second)<dot(delta,delta))fixture=other;`:''}
    vec3 head=fixture.xyz;
    lamp.position=(viewMatrix*vec4(head,1.)).xyz;
    getPointLightInfo(lamp,viewPos,light);
    ${poleShadows?`if(light.visible){
     int poleId=int(fixture.w);
     vec4 pole=texelFetch(coastLampHeads,ivec2(poleId%${WIDTH},poleId/${WIDTH}),0);
     vec3 ray=transpose(mat3(viewMatrix))*(viewPos-lamp.position);
     light.color*=1.-.91*coastPoleBlock(ray,head,pole);
    }`:''}
   }
   #define getPointLightInfo(lamp,pos,result) getCoastLampInfo(lamp,pos,result)
   #endif`);
 };
 material.customProgramCacheKey=()=>baseKey+'-fixed-coast-lamps-'+atlas.cells+(atlas.alternatives?'-pair':'')+(poleShadows?'-pole':'');
 material.needsUpdate=true;
}
