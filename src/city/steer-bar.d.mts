export function arcadeAxis(left:boolean,right:boolean,axis:number):number;
export const dead:number,fullLock:number;
export interface SteerBar{sign:number;level:number;target:number;raw:number}
export function createSteerBar():SteerBar;
export function stepSteerBar(bar:SteerBar,axis:number):number;
export function touchTravel(width:number):number;
export function relativeTouchAxis(delta:number,travel:number):number;
