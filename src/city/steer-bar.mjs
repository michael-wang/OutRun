// Normalized axes and pointer coordinates may arrive as float32.
export const dead = .08, fullLock = .98 - 1e-6;
/** Raw player space: physical right is positive. A digital direction overrides the thumbstick. */
export function arcadeAxis(left,right,axis){return Number(Boolean(right))-Number(Boolean(left)) || axis;}
export function createSteerBar() { return {sign:0, level:0, target:0, raw:0}; }
export function stepSteerBar(bar, axis) {
 const raw=Math.max(-1,Math.min(1,axis)), mag=Math.abs(raw);
 const travel=Math.max(0,(mag-dead)/(1-dead));
 bar.raw=raw;
 bar.sign=travel?Math.sign(raw):0;
 bar.level=mag>=fullLock?4:mag>=.67?3:mag>=.40?2:travel?1:0;
 bar.target=bar.sign*travel;
 return bar.target;
}

/** Relative travel starts wherever the thumb lands, with a four-pixel neutral zone. */
export function touchTravel(width){return Math.max(46,width*.48);}
export function relativeTouchAxis(delta,travel){
 // Keep the short 5416 thumb motion for centre corrections; reserve the outer
 // part of the strip for a deliberate steering lock.
 const neutral=4, centreTravel=Math.max(46,Math.min(62,travel/.48*.34));
 const travelAtHalf=neutral+.5*(centreTravel-neutral), moved=Math.abs(delta);
 const magnitude=moved<=travelAtHalf?(moved-neutral)/(centreTravel-neutral):
   .5+.5*(moved-travelAtHalf)/(travel-travelAtHalf);
 return Math.sign(delta)*Math.max(0,Math.min(1,magnitude));
}
