import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rivalV04Meshes} from './rival-v04-meshes';

type Spec = {id:keyof typeof rivalV04Meshes; paint:number; trim:number; tail:number; wheelX:number; axle:number; tireR:number; tireW:number; back:number; nose:number;};
export const ridgeRivals: readonly Spec[] = [
 {id:'stone-falcon',paint:0xf41911,trim:0x27292b,tail:0xfc3d32,wheelX:.801,axle:1.33,tireR:.342,tireW:.28,back:-2.30,nose:2.12},
 {id:'stone-heron',paint:0xf41911,trim:0x262b25,tail:0xf14b36,wheelX:.763,axle:1.395,tireR:.345,tireW:.26,back:-2.26,nose:2.42},
 {id:'night-lance',paint:0xf41911,trim:0x28232d,tail:0xff433b,wheelX:.814,axle:1.36,tireR:.35,tireW:.30,back:-2.50,nose:2.04},
];
function geo(d:{p:readonly number[];n:readonly number[]}){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(d.n,3));
 return g;
}
const box=(x:number,y:number,z:number,w:number,h:number,d:number)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
export function addRidgeCoachwork(model:T.Group,spec:Spec,paint:T.MeshStandardMaterial,rubber:T.MeshStandardMaterial,rear:T.MeshStandardMaterial,front:T.MeshStandardMaterial,glass:T.MeshStandardMaterial,alloy:T.MeshStandardMaterial){
 const trim=rubber.clone();trim.color.setHex(spec.trim);
 rear.color.setHex(spec.tail);rear.emissive.setHex(spec.tail);
 const add=(name:string,geometry:T.BufferGeometry,mat:T.Material)=>{
  const m=new T.Mesh(geometry,mat);m.name=name;m.castShadow=!name.includes('lamp');m.receiveShadow=true;model.add(m);
 };
 const batch=(name:string,parts:T.BufferGeometry[],mat:T.Material)=>{
  const g=mergeGeometries(parts)!;for(const p of parts)p.dispose();add(name,g,mat);
 };
 const [body,cabin]=rivalV04Meshes[spec.id];const t=spec.back,n=spec.nose;
 add('ridge-rival-'+spec.id+'-body',geo(body),paint);
 glass.color.setHex(0x283038);add('curved-windows',geo(cabin),glass);
 const gt=spec.id==='stone-heron', track=spec.id==='night-lance';
 const lamps:T.BufferGeometry[]=[], head:T.BufferGeometry[]=[];
 for(const d of [-1,1]){
  if(gt) for(let k=0;k<2;k++) lamps.push(box(d*(.33+.075*k),.465,t-.016,.044,.119-k*.024,.028));
  else if(track) for(let k=0;k<3;k++) lamps.push(box(d*(.30+.13*k),.445+.018*k,t-.016,.085,.044,.028));
  else lamps.push(box(d*.442,.488,t-.016,.40,.044,.028));
  head.push(box(d*(track?.27:.35),track?.409:.435,n+.017,track?.19:.25,.045,.029));
 }
 batch('rival-brake-lamps',lamps,rear);batch('rival-head-lamps',head,front);
 batch('race-aero-and-intakes',[box(0,.262,t-.009,gt?.84:track?1.04:1.30,.12,.07)],trim);
 batch('rival-exhaust',[-1,1].map(s=>box(s*(gt?.35:.43),.248,t-.050,.136,.057,.06)),alloy);
}
