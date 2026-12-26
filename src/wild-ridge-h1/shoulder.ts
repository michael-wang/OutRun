import {MathUtils} from 'three';
import {preset} from '../homeward/shoulder-settings';
import {touring} from '../touring';
import {fordBed,rim,vergeKind,width} from './route';

const grip=preset(),sm=MathUtils.smoothstep;
// Axle centres in the D12 driving meshes, in the same frame as Homeward.
const wheels=(track:number,back:number,front:number)=>[-track,track].flatMap(x=>[back,front].map(z=>({x,z})));
const swallow=wheels(1.055,-1.45,1.38),mandarin=wheels(.865,-1.15,1.15);
export const newVerge=()=>({loss:0,release:0,inward:0});

// Sample each tyre against the bank on its own side. Water and the
// continuous shingle road have their own response, including the dry line.
export function vergeContact(v:ReturnType<typeof newVerge>,s:number,x:number,yaw:number,k:number,axis:number,dt:number){
 const edge=width(s);
 let depth=0,count=0,weighted=0;
 if(Math.abs(x)>edge-3&&(s<fordBed[0]||s>fordBed[1])){
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  for(const w of touring?mandarin:swallow){
   const lateral=x+w.x*cs+w.z*sn,advance=(w.z*cs-w.x*sn)/(1-k*lateral);
   const at=s+advance,offset=lateral-.5*k*advance*advance,side=Math.sign(offset);
   if(at>=fordBed[0]&&at<=fordBed[1])continue;
   const paved=width(at),d=Math.abs(offset)-paved,strip=rim(at,side)-paved;
   if(strip<=0||d<=-.105)continue;
   const weight=sm(d,-.105,.105)*sm(strip,0,.21);
   count+=weight;
   weighted+=weight*grip[vergeKind(at,side)];
   depth=Math.max(depth,d);
  }
 }
 const load=sm(depth,grip.onset,grip.full);
 const demand=count?sm(-axis*Math.sign(x),0,.6):0;
 v.inward+=(demand-v.inward)*(1-Math.exp(-dt/.07));
 const loss=load*count/4*(1-(grip.steer+(grip.inward-grip.steer)*v.inward)/100);
 if(loss>=v.loss)v.loss=v.release=loss;
 else v.loss=Math.max(loss,v.loss-v.release*dt/grip.recovery);
 return {drag:.78*load*weighted/400,steering:count||v.loss?{edge,authority:1-v.loss}:undefined};
}
