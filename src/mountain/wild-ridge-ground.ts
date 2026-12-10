import { Mesh, MeshStandardMaterial, type Object3D, type Texture } from 'three';

/** One projected bedding map for the whole watershed. Blend it in by world
 * slope, not per polygon: adjacent terrain tiles never disagree at an edge.
 * At distance the original authored vertex colours carry the mountain form. */
export function applyWildRidgeRockBedding(world: Object3D) {
 const terrain = new Set<MeshStandardMaterial>();
 let bedding: Texture | null = null;
 world.traverse(node => {
  if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
  if (node.name.startsWith('Earth')) terrain.add(node.material);
  if (node.material.name.includes('production slat') && node.material.map) bedding = node.material.map;
 });
 const slate = bedding;
 if (!slate || !terrain.size) return;
 for (const material of terrain) {
  material.customProgramCacheKey = () => 'wild-ridge-rock-bedding-v1';
  material.onBeforeCompile = shader => {
   shader.uniforms.wildRidgeSlate = {value: slate};
   shader.vertexShader = shader.vertexShader.replace('#include <common>', `
    #include <common>
    varying vec3 wrRockWorld;
    varying vec3 wrRockNormal;
   `).replace('#include <begin_vertex>', `
    #include <begin_vertex>
    wrRockWorld = (modelMatrix * vec4(position, 1.)).xyz;
    wrRockNormal = inverseTransformDirection(transformedNormal, viewMatrix);
   `);
   shader.fragmentShader = shader.fragmentShader.replace('#include <common>',`
    #include <common>
    varying vec3 wrRockWorld;
    varying vec3 wrRockNormal;
    uniform sampler2D wildRidgeSlate;
   `).replace('#include <map_fragment>', `
    #include <map_fragment>
    vec3 wrN = normalize(wrRockNormal);
    float wrDistance = length(wrRockWorld - cameraPosition);
    float wrBedding = smoothstep(.28, .76, 1. - abs(wrN.y))
      * (1. - smoothstep(100., 440., wrDistance));
    if (wrBedding > .001) {
     vec3 wrP = wrRockWorld;
     float wrDip = wrP.y + .13 * wrP.z - .09 * wrP.x;
     // Irregular metre-scale warping keeps sediment layers continuous
     // but breaks the repeated tile grid on entire distant inclines.
     float wrSeam = 4.6 * sin(wrP.x * .053 + wrP.z * .032)
       + 5.8 * sin(wrP.z * .014 - wrP.x * .023 + wrP.y * .04);
     float wrOffset = 6.1 * sin(wrP.z * .021 + wrP.x * .068);
     vec2 wrUVa = vec2((wrP.z + wrOffset) / 37., (wrDip + wrSeam) / 19.);
     vec2 wrUVb = vec2((wrP.x - wrOffset) / 37., (wrDip + wrSeam) / 19.);
     vec2 wrAxis = pow(abs(wrN.xz),vec2(4.));
     float wrMix = wrAxis.y / max(.001, wrAxis.x + wrAxis.y);
     vec3 wrVeins = mix(texture2D(wildRidgeSlate, wrUVa).rgb,
                       texture2D(wildRidgeSlate, wrUVb).rgb, wrMix);
     float wrBreak = .86 + .14 * sin(wrP.x * .18 + wrP.z * .094 + sin(wrP.z * .29));
     diffuseColor.rgb *= mix(vec3(1.), min(vec3(1.18), wrVeins * 1.22), wrBedding * wrBreak * .69);
    }
   `);
  };
  material.needsUpdate = true;
 }
}
