import {roadUse} from '../road-object-use';
import type {RoadProp} from '../civilian-driving';
import {playerHalf} from '../player-footprint';
import {sweptVehicleContact} from '../traffic-impact';
import {integration,point,r8Art,sample,smooth,stationAtZ,worldYaw} from './canyon-road';
import {wildRidgeLocalQuery} from './wr-local-query';

// Isolated Wild Ridge test switch. The original decorative roll is the fallback.
const ranchSelection=wildRidgeLocalQuery().get('wrRanchRockfall');
export const ranchRockfallEnabled=import.meta.env.DEV&&Boolean(integration)&&r8Art&&(ranchSelection===null?import.meta.env.VITE_WR_R13_RANCH_ROCKFALL==='1':ranchSelection==='1');
export const RANCH_ROCKFALL_AT=stationAtZ(1195);
export const RANCH_ROCKFALL_WARNING=246;
export const RANCH_ROCKFALL_TRIGGER=216;
export const RANCH_ROCKFALL_DURATION=2.68;
export const RANCH_ROCKFALL_RETENTION=.76;
const STEPS=48;
const RADIUS=.57;
export function trafficRockfall(track:RanchRockfallTrack,state:RanchRockfallState,out:RoadProp[]){
 if(state.contact||state.age===null)return;
 const p=ranchRockfallPose(track,state.age);
 if(p.u>=sample(p.station).rightHalf+RADIUS)return;
 const next=ranchRockfallPose(track,state.age+.1);
 out.push({...roadUse.rockfall,s:p.station,x:p.u,halfX:RADIUS,halfZ:RADIUS,
  speed:(next.station-p.station)*10,vx:(next.u-p.u)*10});
}
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
type Point={x:number;y:number;z:number;station:number;u:number};
export type RanchRockfallTrack=readonly (readonly Point[])[];
export type RanchRockfallState={age:number|null;contact:boolean};
export function createRanchRockfallState():RanchRockfallState{return {age:null,contact:false};}
export function makeRanchRockfallTrack(height:(s:number,u:number,start:boolean)=>number):RanchRockfallTrack{
 return [0,1,2].map(i=>Array.from({length:STEPS+1},(_,k)=>{
  const t=k/STEPS,station=RANCH_ROCKFALL_AT+[-.7,-1.8,1.1][i]+[2.1,-4.8,6.5][i]*t;
  const inner=i===0?sample(station).rightHalf-1.21:[0,11.1,12.8][i];
  const u=lerp(30.5+i*.5,inner,t);
  const [x,,z]=point(station,u);
  return {x,y:height(station,u,k===0),z,station,u};
 }));
}
export function advanceRanchRockfall(state:RanchRockfallState,from:number,to:number,dt:number){
 if(state.age!==null){
  state.age=Math.min(5,state.age+dt);return;
 }
 const trigger=RANCH_ROCKFALL_AT-RANCH_ROCKFALL_TRIGGER;
 if(to<trigger||from>RANCH_ROCKFALL_AT+7)return;
 // Fractional substep at the crossing keeps the timeline independent of frame size.
 const fraction=from>=trigger||to===from?0:clamp((trigger-from)/(to-from));
 state.age=Math.min(5,dt*(1-fraction));
}
export function ranchRockfallWarning(s:number){
 return s>=RANCH_ROCKFALL_AT-RANCH_ROCKFALL_WARNING&&s<=RANCH_ROCKFALL_AT+6;
}
export function ranchRockfallPose(track:RanchRockfallTrack,age:number|null,i=0,visualDelay=0){
 const duration=i===0?RANCH_ROCKFALL_DURATION:i===1?2.62:3.08;
 const seconds=(age??0)-(i===0?0:i===1?.50:.88)-visualDelay;
 const a=clamp(seconds/duration),t=smooth(a),f=t*STEPS,j=Math.min(STEPS-1,Math.floor(f)),v=f-j;
 const p=track[i][j],q=track[i][j+1];
 const ground=lerp(p.y,q.y,v),u=lerp(p.u,q.u,v),station=lerp(p.station,q.station,v);
 const bounce=.56*Math.abs(Math.sin(t*12.2+i))*Math.sin(Math.PI*t)*(1-smooth((t-.68)/.30));
 const lift=i===0?.64:i===1?.48:.44;
 return {x:lerp(p.x,q.x,v), y:ground+lift+bounce, z:lerp(p.z,q.z,v),u,station,roll:t*(16+i*2)};
}
export function hitRanchRockfall(
 track:RanchRockfallTrack,state:RanchRockfallState,previousAge:number|null,
 fromS:number,fromU:number,toS:number,toU:number,heading:number
){
 if(state.contact||state.age===null||toS<RANCH_ROCKFALL_AT-7||fromS>RANCH_ROCKFALL_AT+10)return false;
 const b=ranchRockfallPose(track,state.age),a=ranchRockfallPose(track,previousAge);
 // The lane hazard starts only when this visible rock crosses the paved lip.
 const overlap=(u:number,s:number)=>sample(s).rightHalf+RADIUS-u;
 const leading=overlap(a.u,a.station),trailing=overlap(b.u,b.station);
 if(trailing<=0)return false;
 const enter=leading>=0?0:clamp(-leading/(trailing-leading));
 const p=point(fromS,fromU),q=point(toS,toU);
 const ax=p[0]-a.x,az=p[2]-a.z,bx=q[0]-b.x,bz=q[2]-b.z;
 const contact=sweptVehicleContact(lerp(ax,bx,enter),lerp(az,bz,enter),bx,bz,playerHalf.x,playerHalf.z,heading,RADIUS,RADIUS,worldYaw(sample(b.station).heading));
 return Boolean(contact);
}
