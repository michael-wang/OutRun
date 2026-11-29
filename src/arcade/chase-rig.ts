import {MathUtils} from 'three';
/** Road-frame position in metres. Lateral, heading and rear slip use the same handedness. */
export function arcadeChase(speed:number,lateral:number,heading:number,slip:number,technical=false){
 const drift=MathUtils.smoothstep(Math.abs(slip),.06,.75),fast=MathUtils.smoothstep(speed,44,77);
 return {
  behind:(technical?7.48:6.57)+drift*(technical?.65:.58),eyeHeight:(technical?2.88:2.39)+drift*(technical?.45:.22),
  ahead:(technical?42:34)+fast*6,eyeSide:lateral*.95-Math.sin(slip)*.42,
  aimSide:lateral*(technical?.65:.75)+heading*5+(technical?2.3:1.1)*Math.sin(slip),
  fov:(technical?55:53)+fast*(technical?3:4)+drift*1.8,
 };
}
export const followArcadeFov=(current:number,target:number,dt:number)=>current+(target-current)*(1-Math.exp(-dt*3.5));
