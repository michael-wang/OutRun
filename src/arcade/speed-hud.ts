import {mandarin,touring} from '../touring';
import {arcadeSpeedDial} from './speed-dial.mjs';
import {GEAR_CEILINGS,SHIFT_SECONDS,type PowertrainState} from '../powertrain';

// Follow the actual gear, including the coasting band below an upshift point.
// Snap the end ticks within one frame of an upshift at 30 FPS.
export function gearProgress(kph:number,gear:number){
 const limits=touring?mandarin.ceilings:GEAR_CEILINGS;
 const start=limits[gear-2]??0,end=limits[gear-1];
 if(gear>1&&kph<=start+1.5)return 0;
 if(kph>=end-(gear<GEAR_CEILINGS.length?1.5:0))return 100;
 return Math.max(0,Math.round(100*(kph-start)/(end-start)));
}

type DialGearbox=Pick<PowertrainState,'gear'|'shiftDirection'|'shiftRemaining'>;

// Use the gearbox clock so a pause, redraw or restored race keeps the same angle.
// Road speed can already be climbing during the shift. Reach zero first,
// then catch up with the new gear as the clutch re-engages.
const returnSeconds=.32;
const smoothstep=(t:number)=>t*t*(3-2*t);
export function needleProgress(kph:number,box:DialGearbox){
 const target=gearProgress(kph,box.gear);
 if(box.shiftDirection!==1||box.shiftRemaining<=0)return target;
 const elapsed=Math.max(0,SHIFT_SECONDS-box.shiftRemaining);
 if(elapsed<returnSeconds)return 100*(1-smoothstep(elapsed/returnSeconds));
 return target*smoothstep((elapsed-returnSeconds)/(SHIFT_SECONDS-returnSeconds));
}

interface SpeedHudNodes {
 speed:HTMLElement;
 gear:HTMLElement;
 canvas?:HTMLCanvasElement;
 bandRoot?:HTMLElement;
 formatGear?:(gear:number)=>string;
}

/** Keep stage-owned layout and IDs while sharing the readout and optional dial. */
export function mountSpeedHud({speed,gear,canvas,bandRoot,formatGear=String}:SpeedHudNodes){
 const draw=canvas?arcadeSpeedDial(canvas):undefined;
 return {update(kph:number,box:DialGearbox){
  const speedLabel=String(Math.round(kph)).padStart(3,'0');
  const gearLabel=formatGear(box.gear);
  if(speed.textContent!==speedLabel)speed.textContent=speedLabel;
  if(gear.textContent!==gearLabel)gear.textContent=gearLabel;
  if(bandRoot){
   const band=kph>=300?'redline':kph>=240?'fast':'cruise';
   if(bandRoot.dataset.band!==band)bandRoot.dataset.band=band;
  }
  draw?.(needleProgress(kph,box));
 }};
}
