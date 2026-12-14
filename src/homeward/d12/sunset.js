// Shared between the glTF inspection room and Homeward's private car.
// Solar coordinates are in the merged body mesh's native, Y-up frame.
export function solar(m){
  m.customProgramCacheKey=()=>'swallow-dusk-v3'
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 solar;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n solar = vec2(abs(position.x)-.792,position.y-.651);')
    shader.fragmentShader='varying vec2 solar;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float dist=length(solar*vec2(1.,1.44));
       float center=1.-smoothstep(.002,.134,dist);
       float glint=center*center*center*center;
       float brakes=smoothstep(.71,1.15,totalEmissiveRadiance.r);
       totalEmissiveRadiance+=vec3(.204,.002,.009)+center*vec3(.92,.02,.004)+glint*vec3(1.31,.366,.026);
       totalEmissiveRadiance+=brakes*(vec3(1.6,.033,.012)+center*vec3(.87,.23,.014));`)
  }
}
