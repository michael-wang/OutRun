import type {FlowMotion} from './flow-driving';

// Vite removes the trial branch from normal builds. Never select handling
// from URL parameters or persistent player preferences in the regular game.
export const steeringTrial=typeof import.meta.env!=='undefined'&&import.meta.env.MODE==='steering-lab';
export const trialCodes=['A','B','C','D'] as const;
export type TrialCode=typeof trialCodes[number];
export let trialCode:TrialCode='A';
export function selectTrial(code:TrialCode){trialCode=code;}

// This module is shared with the boot readout. Keep it independent of Three.
function sm(value:number,lo:number,hi:number){
 if(value<=lo)return 0;
 if(value>=hi)return 1;
 const t=(value-lo)/(hi-lo);
 return t*t*(3-2*t);
}
type Motion=Pick<FlowMotion,'speed'|'heading'|'steering'|'recovery'>;

// Stateless gain scheduling. Preserve the current angle, velocity, steering
// filter and slide even when the player changes profiles in the same corner.
export function trialAlignment(code:TrialCode,standard:number,s:Motion){
 if(code==='C'||s.recovery>0||s.speed<=10)return standard;
 const speed=sm(s.speed,10,37);
 let relief=.39;
 if(code==='D'){
  relief=.76-.43*sm(Math.abs(s.steering),.04,.38);
 }else if(code==='B'){
  // Ignore tiny residual drift. Restore support when countersteering or
  // when the angle is already large, without reading the lane position.
  // Keep heading * gain strictly increasing for a fixed steering demand.
  // For x²/(x²+k²), max(d/dx [x * drift]) = 9/8, and .74 * 9/8 < 1.
  const x=s.heading*s.speed;
  const drift=x*x/(x*x+1.45*1.45);
  const correction=sm(-Math.sign(s.heading)*s.steering,0,.24);
  const limit=sm(Math.abs(s.heading),.115,.245);
  relief=.74*drift*(1-limit)*(1-correction)*(1-.7*sm(Math.abs(s.steering),.05,.44));
 }
 return standard*(1-speed*relief);
}
