import * as THREE from 'three';
import {COAST_SUN} from './coast-sun-direction';
import {COAST_EFFECTS} from './content/coast-effects';

// These are display-referred haze targets, calibrated against the sky dome.
// Use a restrained sunward lift: one uniform is shared across the view.
const coolEarly=new THREE.Color('#696473'),coolLate=new THREE.Color('#51576b');
const warmEarly=new THREE.Color(COAST_EFFECTS.lighting.fog.color),warmLate=new THREE.Color('#806363');
const sunHorizontal=Math.hypot(COAST_SUN.x,COAST_SUN.z);
export function coastDuskHazeColor(out:THREE.Color,warm:THREE.Color,twilight:number,forwardX:number,forwardZ:number){
 const progress=THREE.MathUtils.clamp(twilight,0,1);
 const horizontal=Math.hypot(forwardX,forwardZ);
 const bearing=horizontal>1e-5
  ?THREE.MathUtils.clamp((forwardX*COAST_SUN.x+forwardZ*COAST_SUN.z)/(horizontal*sunHorizontal),0,1):0;
 // Native distance fog and the warm/cool sky can coexist without a bright
 // neutral silhouette at the culling line. No new fragments or draw pass.
 return out.lerpColors(coolEarly,coolLate,progress)
  .lerp(warm.lerpColors(warmEarly,warmLate,progress),.72*bearing**5);
}
