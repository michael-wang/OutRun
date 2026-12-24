export type Kind='bus'|'car'|'bicycle'|'motorcycle';
export const VEHICLE:Record<Kind,{width:number;length:number;slow:number;fast:number}>={
 bus:{width:2.46,length:9.1,slow:14,fast:19},
 car:{width:1.84,length:4.05,slow:19,fast:28},
 bicycle:{width:.65,length:1.85,slow:5.4,fast:8.8},
 motorcycle:{width:.82,length:2.24,slow:15,fast:24},
};
