import {arcadeSpeedDial} from './speed-dial.mjs';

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
 return {update(kph:number,currentGear:number){
  const speedLabel=String(Math.round(kph)).padStart(3,'0');
  const gearLabel=formatGear(currentGear);
  if(speed.textContent!==speedLabel)speed.textContent=speedLabel;
  if(gear.textContent!==gearLabel)gear.textContent=gearLabel;
  if(bandRoot){
   const band=kph>=300?'redline':kph>=240?'fast':'cruise';
   if(bandRoot.dataset.band!==band)bandRoot.dataset.band=band;
  }
  draw?.(kph);
 }};
}
