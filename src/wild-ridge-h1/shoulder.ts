import {MathUtils} from 'three';
import {preset} from '../arcade/shoulder-settings';
import {touring} from '../touring';
import {laneEdge,shoulderAt} from './route';
import {newGrip,sampleShoulder,shoulderGrip,type WheelContact} from '../arcade/shoulder-contact';

const grip=preset(),sm=MathUtils.smoothstep;
// Axle centres in the D12 driving meshes, in the same frame as Homeward.
const wheels=(track:number,back:number,front:number)=>[-track,track].flatMap(x=>[back,front].map(z=>({x,z})));
const swallow=wheels(1.055,-1.45,1.38),mandarin=wheels(.865,-1.15,1.15);
export const newVerge=newGrip;
function atWheel(at:number,offset:number){
 const d=Math.abs(offset)-laneEdge(at);
 if(d<=-.105)return;
 const band=shoulderAt(at,Math.sign(offset));
 if(band)return {kind:band.kind,weight:sm(d,-.105,.105),depth:Math.max(0,d)};
}
export function wheelPatches(s:number,x:number,yaw:number,k:number,effects?:WheelContact[]){
 return sampleShoulder(touring?mandarin:swallow,s,x,yaw,k,laneEdge(s),atWheel,grip,effects);
}
export function vergeContact(v:ReturnType<typeof newVerge>,s:number,x:number,yaw:number,k:number,axis:number,dt:number){
 const patch=wheelPatches(s,x,yaw,k);
 const {drag,authority}=shoulderGrip(v,patch,Math.sign(x),axis,dt,grip);
 return {drag,steering:patch.contact||v.loss?{edge:laneEdge(s),authority}:undefined};
}
