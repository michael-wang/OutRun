import {mandarin,touring} from './touring';
// The local school run owns its document, just like a touring session.
let coach=false;
export function selectCoach(on:boolean){coach=import.meta.env.DEV&&on;}
// Metres from the chassis origin. The Riviera road GLB's painted shell
// reaches ±1.2235 m and -2.4328 / +2.4306 m. Allow 10 cm of arcade
// contact give on each face, excluding the badge, plate and exhaust trim.
export const playerHalf = Object.freeze({
 get x(){return coach?1.075:touring?mandarin.half.x:1.124;},
 get z(){return coach?3.25:touring?mandarin.half.z:2.332;},
});

// Long, continuous road edges use the existing Easy rounded side profile.
// The support point near the front axle also locates D12 block end hits.
export const sideSupport = 1.35;
export const axleSupport=()=>coach?1.825:touring?mandarin.support:sideSupport;
export function playerEdgeReach(yaw:number){
 return playerHalf.x + axleSupport() * Math.sin(Math.min(.78, Math.abs(yaw)));
}

export function playerProjectedHalfWidth(yaw:number){
 return playerHalf.x * Math.abs(Math.cos(yaw)) + playerHalf.z * Math.abs(Math.sin(yaw));
}
