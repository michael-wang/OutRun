export const COAST_MOBILE_OCEAN_HZ=18;

/** Limit GPU work by elapsed time, not screen Hz. Initialize even at dt=0. */
export class OceanCadence {
 private elapsed=0;
 private sinceUpdate=0;
 private next=0;
 private initialized=false;
 constructor(private hz:number){}
 step(dt:number):number|null{
  if(this.initialized&&dt===0)return null;
  this.elapsed+=dt;this.sinceUpdate+=dt;
  if(this.initialized&&this.elapsed+1e-6<this.next)return null;
  const delta=this.sinceUpdate;this.sinceUpdate=0;this.initialized=true;
  this.next=Math.max(this.next+1/this.hz,this.elapsed);
  return delta;
 }
}

/** Mobile-only, hysteretic render scaling. A single stall never resizes the canvas. */
export class CoastMobileResolution {
 private level=0;private ms=0;private samples=0;private good=0;
 private readonly ratios=[1,.87,.74];
 sample(deltaMs:number):number|undefined{
  if(deltaMs<1||deltaMs>250){this.ms=0;this.samples=0;this.good=0;return;}
  this.samples++;this.ms+=deltaMs;
  if(this.ms<1600)return;
  const fps=1000*this.samples/this.ms;this.ms=this.samples=0;
  if(fps<36&&this.level<this.ratios.length-1){this.good=0;return this.ratios[++this.level];}
  if(fps>47&&this.level>0){if(++this.good>=5){this.good=0;return this.ratios[--this.level];}}
  else this.good=0;
 }
}

export function natureRange(d:number,mobile:boolean){
 return !mobile?d:d===600?360:d===420?280:d===260?160:d===650?420:d;
}
/** Matching near/far tree thresholds avoid a hole at the mobile LOD switch. */
export function natureVisible(n:{center:number;near:number;far:number;verge?:boolean},position:number,mobile:boolean){
 const delta=n.center-position,range=Math.abs(delta);
 if(n.verge)return delta>-250&&range<(mobile?245:n.far);
 return delta>-250&&range>=natureRange(n.near,mobile)&&range<natureRange(n.far,mobile);
}
