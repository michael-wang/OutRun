import {Kit} from './kit';
import {point,sample} from './route';
import {Vector3} from 'three';
export const pale=0xf0e4c7,iron=0x57696b,red=0xc74a31;
export const rails=[
 {s:3910,h:Math.atan2(-.8,.6),y:25.8},
 {s:15150,h:Math.atan2(-.8,.6),y:64.5},
];
// Rail coordinates are along the outbound train, with positive x to the right.
export function railway(root:Kit,i:number){
 const r=rails[i],p=point(r.s);p.y=r.y;
 return new Kit(root.write,p,r.h,root.label);
}
export const spans=[[3810,4300],[5500,5940],[14940,15280],[15520,17485]];
export const promenade=[700,1360] as const;
export const busStop=924;
export const lamp=point(21775);
export function lantern(k:Kit){
 const t=new Kit(k.write,new Vector3(lamp.x,0,lamp.z));
 t.pole(0x847966,0,8,0,26,22);
 t.pole(pale,0,31,0,7.7,25);
 t.pole(pale,0,29,0,8.2,19);
 t.pole(iron,0,43.9,0,10,.85);
 t.pole(0xffb842,0,46,0,5.8,3.4);
 t.cone(red,0,49.4,0,8,3.6);
 for(let i=0;i<8;i++){
  const a=t.child(0,0,0,i*Math.PI/4);
  a.pole(iron,2.93,45.94,0,.3,3.7);
  a.box(iron,0,44.72,4.3,3.55,.12,.14);
  a.pole(iron,1.68,44.55,4.29,.13,1.25);
 }
}
