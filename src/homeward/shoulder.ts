import {MathUtils} from 'three';
import {dirt,lanes,canopy} from './network';
import {stripAt,type Ground} from './shoulder-zones';
import {setup,type Setup} from './shoulder-settings';

const sm=MathUtils.smoothstep;
export function contactAt(s:number,x:number){
 const d=Math.abs(x)-lanes(s).edge,side=Math.sign(x),width=dirt(s,side);
 let kind:Ground='asphalt',weight=0;
 if(width>0&&d>-.105){
  weight=sm(d,-.105,.105)*sm(width,0,.21);
  kind=stripAt(s,side)?.kind??'soil';
 }else if(d>-1.8&&canopy(s)>0){
  kind='leaf';weight=canopy(s)*sm(d,-1.8,-.6);
 }
 return {kind,weight,depth:width?Math.max(0,d):0};
}
export type Contact=ReturnType<typeof contactAt>&{x:number;at:number;offset:number;rear:boolean;side:number;surface:[number,number,number]};
export function shoulderState(){
 // Default to the R7 pivots in headless simulations. The scene replaces
 // these coordinates with the loaded chassis before the first tick.
 const axles=[-1.055,1.055].flatMap(x=>[-1.45,1.38].map(z=>({x,z})));
 return {axles,depth:0,load:0,drag:0,authority:1,inward:0,loss:0,release:0,contact:0,edge:0};
}
export type ShoulderState=ReturnType<typeof shoulderState>;

// Resolve contact in the car's yaw frame at physics frequency, independently
// of render cadence. ground stance supplies the actual model's axle spacing.
export function rolling(v:ShoulderState,s:number,x:number,yaw:number,k:number,speed:number,axis:number,dt:number,p:Setup=setup){
 const side=Math.sign(x),edge=v.edge=lanes(s).edge;
 const cs=Math.cos(yaw),sn=Math.sin(yaw);
 let count=0,weighted=0,depth=0;
 if(Math.abs(x)>edge-3){
  for(const w of v.axles){
   const lateral=x+w.x*cs+w.z*sn,advance=(w.z*cs-w.x*sn)/(1-k*lateral);
   const c=contactAt(s+advance,lateral-.5*k*advance*advance);
   if(c.kind==='asphalt'||c.kind==='leaf')continue;
   count+=c.weight;
   weighted+=c.weight*p[c.kind==='hay'?'grass':c.kind];
   depth=Math.max(depth,c.depth);
  }
 }
 v.depth=depth;
 v.contact=count/v.axles.length;
 let drag=0;
 if(p.legacy){
  const penetration=Math.abs(x)+.84-edge;
  drag=penetration>0&&dirt(s,side)>0?.78*Math.min(1,penetration/1.68):0;
  v.load=drag/.78;v.loss=v.inward=v.release=0;
  v.authority=1-.38*drag;
 }else{
  v.load=sm(depth,p.onset,p.full)*v.contact;
  drag=.78*sm(depth,p.onset,p.full)*weighted/(100*v.axles.length);
  // This is only a gain on requested steering. No added yaw or centring.
  const demand=v.contact?sm(-axis*side,0,.6):0;
  v.inward+=(demand-v.inward)*(1-Math.exp(-dt/.07));
  const loss=v.load*(1-(p.steer+(p.inward-p.steer)*v.inward)/100);
  if(loss>=v.loss||!p.recovery){
   v.loss=loss;v.release=loss;
  }else v.loss=Math.max(loss,v.loss-v.release*dt/p.recovery);
  v.authority=1-v.loss;
 }
 v.drag=drag*(2.2+.57*Math.max(0,speed-21));
 return drag;
}
