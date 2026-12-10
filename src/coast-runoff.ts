import {COAST_LEFT_PAVED_EDGE} from './road-profile';
import {coastDrainAt,COAST_DRAIN_X} from './coast-roadside-layout';
import {KENTING_INSTALLATION} from './kenting-installation';

// Outside of three right-hand bends. Absolute station; outside is toward sea.
// Preserve the tutorial, fixed visitor beaches and the inland drain profile.
export const COAST_RUNOFF_BAYS=[
 {start:2832,full:2916,release:3084,end:3180,width:5.8},
 // At Saw Cut, allow the car to put two wheels onto sand and still steer
 // back before the rail. Keep the tidal notch, harbour approach and apron fixed.
 import.meta.env?.VITE_SHOULDER_LAB==='1'
  ? {start:6306,full:6366,release:6594,end:6690,width:8.2}
  : {start:6306,full:6402,release:6594,end:6690,width:6.4},
 {start:7992,full:8088,release:8316,end:8412,width:6.8},
] as const;

const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function coastRunoffWidth(d:number){
 if(KENTING_INSTALLATION.mode!=='immediate')return 0;
 const bay=COAST_RUNOFF_BAYS.find(b=>d>b.start&&d<b.end);
 if(!bay)return 0;
 return bay.width*smooth((d-bay.start)/(bay.full-bay.start))*smooth((bay.end-d)/(bay.end-bay.release));
}

/** Shared by the visible guard, hit boundary and the watchdog beyond them. */
export const coastSeaGuardClearance=(d:number)=>2.40+coastRunoffWidth(d);

/** Pavement comes from the same values used by the streamed road mesh. */
export function coastPavedEdge(distance:number,lateral:number,half:number){
 if(lateral<0)return Math.max(half,COAST_LEFT_PAVED_EDGE);
 return coastDrainAt(distance)?Math.max(half,COAST_DRAIN_X.outerRoad):half;
}

export function coastSoftSurface(distance:number,lateral:number,half:number){
 // The asphalt is full grip even outside the painted edge. Transition gently
 // after crossing onto real sand, avoiding instant speed losses or invisible walls.
 return smooth((Math.abs(lateral)-coastPavedEdge(distance,lateral,half))/1.1);
}

export function coastLateralWatchdog(distance:number,lateral:number,half:number){
 return coastPavedEdge(distance,lateral,half)+2.6+(lateral<0?coastRunoffWidth(distance):0);
}

/** A shallow sand catch shelf follows the road's bank, then blends down
 * beyond the outer rail into the existing foreshore. No terrain/water change
 * outside the recovery bed, and the rim meets the apron without a kerb. */
export function coastRunoffGround(d:number,x:number,roadY:number,rightY:number,original:number){
 const out=-x-COAST_LEFT_PAVED_EDGE;
 if(out<-.30)return original;
 const width=coastRunoffWidth(d);
 if(width<=0)return original;
 const support=1-smooth((out-width-.5)/8.5);
 const blend=smooth(width/1.5)*support*smooth((out+.30)/.30);
 const bed=roadY+rightY*x-.09-.045*Math.max(0,out);
 return original+(bed-original)*blend;
}
