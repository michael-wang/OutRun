import * as T from 'three';
import {Kit,train,vehicle} from './kit';
import {railway} from './places';
import {model} from './world';
import {finish,point,sample} from './route';
import {hit,type Drive} from './drive';

type Kind=Parameters<typeof vehicle>[1];
const traffic:[number,number,number,Kind,number][]=[
 [300,7.35,15,'scooter',0xab3b23],[1250,-7.3,22,'van',0xc2cbcc],
 [2950,7.4,20,'car',0xe4ac45],[4720,-7.3,24,'van',0x4e8f8a],
 [6140,7.24,16,'scooter',0x23719b],[7770,-7.2,30,'car',0xdad5c4],
 [11050,7.4,21,'van',0xd6ad8a],[12760,-7.24,27,'car',0x657b82],
 [14560,7.25,17,'scooter',0xc74d48],[17080,-7.25,29,'car',0x3d84ad],
 [17640,7.35,18,'van',0xddd6c3],[20280,7.3,21,'car',0xbc9635]
];
export function actors(scene:T.Scene){
 const pool=traffic.map(([at,d,v,type,c])=>{
  const obj=model(k=>vehicle(k,type,c));obj.visible=false;scene.add(obj);
  return {at,d,v,type,obj,s:0,active:false,passed:false};
 });
 const bikes=[880,901,938].map(at=>{
  const obj=model(k=>vehicle(k,'bike',0x217471));scene.add(obj);return {at,obj};
 });
 const trains=[0,1].map(i=>{
  const obj=model(train);scene.add(obj);
  return {obj,k:railway(new Kit(()=>{}),i)};
 });
 const place=(obj:T.Group,s:number,x:number)=>{
  const p=sample(s);point(s,x,.048,obj.position);
  obj.rotation.set(Math.atan(p.g),-p.h,0,'YXZ');
 };
 let approach=-1;
 function reset(){
  approach=-1;
  for(const a of pool){a.active=false;a.passed=false;a.obj.visible=false}
 }
 function update(d:Drive,dt:number){
  for(const a of pool){
   if(!a.active&&!a.passed&&a.at-d.s<940&&a.at-d.s>170){a.active=true;a.s=a.at}
   if(!a.active)continue;
   a.s+=a.v*dt;
   a.obj.visible=a.s-d.s<920;
   if(a.s<d.s-70||a.s>finish+70){a.passed=true;a.active=false;a.obj.visible=false;continue}
   place(a.obj,a.s,a.d);
   if(Math.abs(a.s-d.s)<(a.type==='scooter'?3.05:4.65)&&Math.abs(d.m.lateral-a.d)<(a.type==='scooter'?1.37:1.97)){
    hit(d,.67);d.m.heading=-Math.sign(a.d)*.11;
    d.m.lateral=a.d-Math.sign(a.d)*(a.type==='scooter'?1.49:2.13);
   }
  }
  for(const {obj,at} of bikes){
   const s=at+d.elapsed*6.9;
   obj.visible=s<1340&&Math.abs(d.s-s)<720;
   if(obj.visible)place(obj,s,20.87);
  }
  if(d.s>3400&&approach<0)approach=d.elapsed;
  for(const [i,{obj,k}] of trains.entries()){
   obj.visible=i===0?d.s>3100&&d.s<4380:d.s>13600&&d.s<15800;
   if(!obj.visible)continue;
   const z=i===0?94-(d.elapsed-approach)*22:-149;
   obj.position.copy(k.at(-2.55,.1,z));obj.rotation.y=-k.h;
   if(z< -540)obj.visible=false;
  }
 }
 return {reset,update};
}
