import type {Group,Mesh,TorusGeometry,Vector3} from 'three';
export function coachDriver(body:Group,rim:Mesh<TorusGeometry>,signal:AbortSignal):Promise<{
 steer(turn:number):void;
 pose(t:number,nod:number,reply:number):void;
 light(sun:Vector3,look:unknown,sky:unknown):void;
}>;
