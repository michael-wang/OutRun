import * as THREE from 'three';

/** Keep distant inland grass subdued against the shared dusk haze. */
export const COAST_GRASS_FOG_STRENGTH = 0.10;

export function softenCoastInlandFog(material:THREE.MeshStandardMaterial){
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
#ifdef USE_FOG
 #ifdef FOG_EXP2
  float coastGrassFogFactor = 1.0 - exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
 #else
  float coastGrassFogFactor = smoothstep(fogNear,fogFar,vFogDepth);
 #endif
 // Keep only 10% of the scene fog on grass and inland foothills.
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,coastGrassFogFactor*${COAST_GRASS_FOG_STRENGTH.toFixed(2)});
#endif
`);
 };
 material.customProgramCacheKey=()=> 'coast-grass-reduced-warm-fog-v1';
}
