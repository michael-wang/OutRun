export interface Gate {at:number;seconds:number}
export interface Crossing {kind:'gate'|'finish';gate:number;at:number;time:number;rank:number;bonus:number}
export interface Clock {gates:readonly Gate[];next:number;deadline:number;outcome:'racing'|'timeout'|'finish';awards:number;won:Set<string|number>;events:Crossing[];rank:number}
export function startCheckpointRace(gates:readonly Gate[],entry?:number,start?:number):Clock;
export function advanceCheckpoints(clock:Clock,from:number,to:number,begin:number,end:number,rivals:readonly {id:string|number;from:number;to:number}[],untimed?:boolean):Crossing|{kind:'timeout';time:number;at:number}|undefined;
export function barrierSpeedLoss(speed:number,closing:number):number;
