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
export const lamp=point(21728,100);
export function lantern(k:Kit){
 const t=new Kit(k.write,new Vector3(lamp.x,0,lamp.z));
 // Thick masonry base and two gallery rings read above the finish gantry.
 t.pole(0x847966,0,8,0,46,25);
 t.pole(pale,0,22,0,24,7);
 for(let i=0;i<10;i++)t.pole(i===7||i===6?red:pale,0,27.5+4.9*i,0,18.4-i*.68,5.05);
 t.pole(iron,0,74,0,20,1.6);
 t.pole(0xffcd58,0,78,0,12,7);
 t.pole(pale,0,81.4,0,15,.82);
 t.cone(red,0,85,0,18,7);
 t.pole(iron,0,89,0,.47,4);
 for(let i=0;i<12;i++){
  const a=t.child(0,0,0,i*Math.PI/6);
  a.pole(iron,6.13,78,0,.38,7.2);
  a.box(iron,0,76.2,9.2,5,.2,.2);
  a.pole(iron,2.45,75.5,9.2,.15,1.68);
 }
}
