import {MathUtils} from 'three';
import type {SoundKey,Setup,physics} from './shoulder-settings';

const sm=MathUtils.smoothstep;
type Axle={x:number;z:number};
type Patch={kind:'asphalt'|SoundKey;depth:number;weight:number};
type Grip=Pick<Setup,keyof typeof physics>;
type Memory={loss:number;release:number;inward:number};
export const newGrip=():Memory=>({loss:0,release:0,inward:0});
export type WheelContact=Pick<Patch,'kind'|'weight'>&{at:number;offset:number;rear:boolean;side:number};

// Road coordinates are positive to the right. Effect rigs use the car's
// local X axis, positive to its left. Render and physics sample the same tyres.
export function sampleShoulder(axles:readonly Axle[],s:number,x:number,yaw:number,k:number,
 edge:number,atWheel:(at:number,offset:number)=>Patch|undefined,p:Grip,effects?:WheelContact[]){
 let count=0,weighted=0,depth=0;
 if(Math.abs(x)>edge-3){
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  for(const w of axles){
   const lateral=x+w.x*cs+w.z*sn,advance=(w.z*cs-w.x*sn)/(1-k*lateral);
   const at=s+advance,offset=lateral-.5*k*advance*advance;
   const c=atWheel(at,offset);
   if(!c||c.kind==='asphalt'||c.kind==='leaf')continue;
   count+=c.weight;
   weighted+=c.weight*p[c.kind==='hay'?'grass':c.kind];
   depth=Math.max(depth,c.depth);
   if(effects&&c.weight)effects.push({kind:c.kind,weight:c.weight,at,offset,rear:w.z<0,side:-Math.sign(w.x)});
  }
 }
 return {depth,contact:count/axles.length,weighted:weighted/axles.length};
}

export function shoulderGrip(v:Memory,patch:ReturnType<typeof sampleShoulder>,side:number,axis:number,dt:number,p:Grip){
 const pressure=sm(patch.depth,p.onset,p.full),load=pressure*patch.contact;
 const demand=patch.contact?sm(-axis*side,0,.6):0;
 v.inward+=(demand-v.inward)*(1-Math.exp(-dt/.07));
 const loss=load*(1-(p.steer+(p.inward-p.steer)*v.inward)/100);
 if(loss>=v.loss||!p.recovery)v.loss=v.release=loss;
 else v.loss=Math.max(loss,v.loss-v.release*dt/p.recovery);
 return {drag:.78*pressure*patch.weighted/100,load,authority:1-v.loss};
}
