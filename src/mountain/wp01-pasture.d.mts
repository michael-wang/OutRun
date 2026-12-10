import type { Object3D } from 'three';
type Road = { point(s:number,u:number,lift:number):readonly number[]; stationAtZ(z:number):number; legalHalf(s:number,u:number):number };
export function mountPasture(ranch:Object3D, road:Road, root:string, signal:AbortSignal, level?:1|2,weathered?:boolean):Promise<unknown>;
