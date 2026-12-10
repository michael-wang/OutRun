import type * as Three from 'three';
type XZ=[number,number];
export function buildTeaAccess(THREE:typeof Three, options:{shedXZ:XZ;bendXZ:XZ;fieldXZ:XZ;groundY:(x:number,z:number)=>number|null;teaSide:1|-1;rowEnds:{at:number;endXZ:XZ}[];crossingAt:number;crossingEndXZ:XZ;withLoad?:boolean}):{group:Three.Group;dispose():void};
