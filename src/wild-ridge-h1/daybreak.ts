import {MathUtils,Vector3,Vector4,type Texture} from 'three';
import {cloudField} from './clouds';

// The same bend always sees the same morning, even after a jump or retry.
// Station (m), solar bearing clockwise from north, elevation (degrees),
// twilight, direct light, immersion in the cloud, break in the canopy.
const keys=[
 // Leave the orchard in shade. Turn toward the blue wall under the gallery.
 [0,79,6,1,.94,0,0],[1150,79,6,.96,.95,0,0],
 [1930,83,8,.56,.38,.03,0],[2380,86,8,.42,.38,.04,0],
 [2920,86,9,.28,.22,.09,0],[3400,91,10,.20,.54,0,0],
 [3660,91,10,.22,.66,0,0],[4140,94,10,.32,.60,0,0],
 [4510,95,11,.31,.68,0,0],[4970,95,11,.22,.49,.035,0],
 [5360,94,12,.16,.32,.09,0],[5850,94,13,.08,.26,.115,0],
 // Crest of the fog before the second hairpin. Reveal the boards on approach.
 [5960,94,13,.08,.15,.5,0],[6060,94,13,.07,.04,1,0],[6220,94,13,.07,.04,1,0],
 [6280,94,13,.07,.16,.71,0],[6372,94,13,.07,.39,.14,0],[6500,94,13,.06,.54,.02,0],
 // The car swings back towards the sun. Hold its bearing over the bridge.
 [6790,96,15,.01,.65,0,0],[7010,96,16,0,.92,0,.72],[7270,96,16,0,.98,0,.88],
 [7480,96,16,0,.84,0,.42],[7610,96,16,0,.8,0,.31],
 [7900,104,17,0,.94,0,.29],[8430,109,18,0,.94,0,.34],
 [8750,111,19,0,.97,0,.19],[9180,111,19,0,.97,0,.19],
 // Let the passing shade lift as the tea rows open up.
 [9600,116,20,0,.80,0,.17],[10230,123,21,0,.67,0,.12],
 [10610,126,22,0,1,0,.47],[11150,126,22,0,1,0,.58],
 [11640,129,23,0,1,0,.41],[12000,129,24,0,1,0,.41]
] as const;

function interval(s:number){
 let i=1;
 while(i<keys.length-1&&s>keys[i][0])i++;
 return i;
}
// Read the same cloud immersion curve at each vehicle, without moving
// the camera's sun or changing the cached shadow map.
export function fogBeam(s:number){
 const i=interval(s),a=keys[i-1],b=keys[i];
 const density=MathUtils.lerp(a[5],b[5],MathUtils.smoothstep(s,a[0],b[0]));
 return MathUtils.smoothstep(density,.16,.5);
}

export function daybreak(noise?:Texture){
 const sun=new Vector3(),weather=new Vector4();
 function at(s:number){
  const i=interval(s);
  const a=keys[i-1],b=keys[i],t=MathUtils.smoothstep(s,a[0],b[0]);
  // Equal key angles must stay bit-identical so they can reuse the shadow map.
  const az=MathUtils.degToRad(a[1]+(b[1]-a[1])*t);
  const el=MathUtils.degToRad(a[2]+(b[2]-a[2])*t);
  const x=Math.sin(az)*Math.cos(el),y=Math.sin(el),z=-Math.cos(az)*Math.cos(el);
  const moved=x!==sun.x||y!==sun.y||z!==sun.z;
  sun.set(x,y,z);
  weather.set(MathUtils.lerp(a[3],b[3],t),MathUtils.lerp(a[4],b[4],t),
   MathUtils.lerp(a[5],b[5],t),MathUtils.lerp(a[6],b[6],t));
  return moved;
 }
 at(0);
 // All surfaces in one scene see the same field, even across practice
 // jumps. The sky owns a uniform reference for normal scene disposal.
 const clouds=noise?'\n#define RIDGE_CLOUD_LUT\n'+cloudField:cloudField;
 const uniforms={sunDirection:{value:sun},weather:{value:weather},cloudNoise:{value:noise}};
 return {sun,weather,at,clouds,uniforms};
}
export type Daybreak=ReturnType<typeof daybreak>;
