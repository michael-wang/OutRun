import {sampleShoulder,shoulderGrip} from '../arcade/shoulder-contact';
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
 const patch=sampleShoulder(v.axles,s,x,yaw,k,edge,contactAt,p);
 v.depth=patch.depth;v.contact=patch.contact;
 let drag=0;
 if(p.legacy){
  const penetration=Math.abs(x)+.84-edge;
  drag=penetration>0&&dirt(s,side)>0?.78*Math.min(1,penetration/1.68):0;
  v.load=drag/.78;v.loss=v.inward=v.release=0;
  v.authority=1-.38*drag;
 }else{
  const grip=shoulderGrip(v,patch,side,axis,dt,p);
  v.load=grip.load;v.authority=grip.authority;drag=grip.drag;
 }
 v.drag=drag*(2.2+.57*Math.max(0,speed-21));
 return drag;
}
