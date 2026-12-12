import * as T from 'three';
import {Kit,train,vehicle} from './kit';
import {railway} from './places';
import {access,cycleway,laneOffset} from './network';
import {model} from './world';
import {finish,point,sample} from './route';
import {hit,type Drive} from './drive';

type Kind=Parameters<typeof vehicle>[1];
// Intended encounter station, lane centre, cruising speed (m/s), body and paint.
// Slower scooters travel in pairs near towns. Keep braking zones and the tea lookout open.
export const traffic:[number,number,number,Kind,number][]=[
 [225,8.12,13,'scooter',0xc34538],[260,6.37,14,'scooter',0xffdfbc],
 [448,-7.2,22,'car',0x437d83],[675,7.72,16,'scooter',0x34578c],
 [882,-7.2,22,'van',0xebe4d5],[1040,7.9,12,'scooter',0xecb442],
 [1064,6.45,13,'scooter',0x5a8867],[1290,-7.2,26,'car',0xd4a836],
 [1550,7.2,19,'bus',0x287978],[1830,7.96,14,'scooter',0xe95d43],
 [1900,7.15,14,'scooter',0xd6d6ce],[2120,-7.2,25,'car',0x426780],
 [2350,7.37,16,'scooter',0x4b6a6d],[2780,7.2,21,'van',0xe6d394],
 [3040,7.9,14,'scooter',0xf08059],[3075,6.53,14,'scooter',0x22736f],
 [3290,7.35,15,'scooter',0xc9c4af],[3610,-7.2,19,'van',0x4382ab],
 [3860,7.2,19,'van',0xefe9cd],[4290,7.68,17,'scooter',0x795f6a],
 [4690,-7.2,27,'car',0xc58354],[5150,7.4,17,'scooter',0x416896],
 [5540,7.2,22,'van',0xcbd5bd],[6110,-7.2,28,'car',0x934b39],
 [6660,7.45,16,'scooter',0x499585],[6700,7.45,16,'scooter',0xb85141],
 [8530,7.2,22,'van',0x4076a5],[8940,-7.2,26,'car',0xe5d9bf],
 [10030,7.85,17,'scooter',0xee9235],[10450,-7.2,24,'car',0x7e9a8e],
 [11710,7.6,16,'scooter',0x865149],[13080,-7.2,22,'van',0xe1dccf],
 [13345,7.6,16,'scooter',0xd7d3b9],[14300,7.5,14,'scooter',0x305468],
 [14337,7.5,14,'scooter',0x90423b],[14670,-7.2,21,'van',0x448b86],
 [15050,7.2,18,'bus',0xd7823a],[15320,7.64,15,'scooter',0xf5d897],
 // Pass a touring coach on the left, then the faster pair on the right before the pylon.
 [15885,7.2,24,'bus',0x368181],[15918,2.4,27,'van',0xedce88],
 [16380,-7.2,30,'car',0x535c78],[16404,-2.4,28,'car',0xc94d41],
 [17096,7.2,24,'van',0xe7e2cb],[17650,7.45,16,'scooter',0x227677],
 [17700,7.45,16,'scooter',0xeebb57],[18160,-7.2,22,'car',0xefe2be],
 [18400,7.2,17,'scooter',0x4779a2],[21145,7.5,16,'scooter',0x236d76],
 [21222,7.5,16,'scooter',0xed8438]
];
export function actors(scene:T.Scene){
 const pool=traffic.map(([at,d,v,type,c])=>{
  const obj=model(k=>vehicle(k,type,c));obj.visible=false;scene.add(obj);
  return {at,d,v,type,obj,s:0,active:false,passed:false};
 });
 const bikes=[496,523,608,629,645,720,747,773,812,884,912,948,996,1060,1087,1138,1201,1224,1289,1378,1399,1452,1491,1550,1623,1650,1714,1763].map((at,i)=>{
  const local=i%3===1||i%7===0;
  const obj=model(k=>vehicle(k,'bike',[0x217471,0xd98042,0x4388ad][i%3],true,local));
  scene.add(obj);return {at,obj,v:local?3.1:7.6,offset:local?.69:-.64};
 });
 const service=[[571,1],[1055,1],[1428,1],[2935,-1],[3080,-1],[6124,1],[6399,1]].map(([at,side])=>{
  const obj=model(k=>vehicle(k,side<0?'van':'scooter',side<0?0x469296:0xd7614a));
  scene.add(obj);return {at,obj,side,begin:-1};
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
  for(const {obj} of [...bikes,...service])obj.visible=false;
  for(const a of service)a.begin=-1;
 }
 function update(d:Drive,dt:number){
  for(let i=pool.length-1;i>=0;i--){
   const a=pool[i],gap=a.at-d.s;
   if(!a.active&&!a.passed&&gap<1020&&gap>80){
    a.active=true;a.s=a.at-gap*a.v/79;
   }
   if(!a.active)continue;
   const previous=a.s;
   a.s+=a.v*dt;
   for(let j=i+1;j<pool.length;j++){
    const lead=pool[j];
    if(lead.active&&lead.s>=previous&&Math.abs(lead.d-a.d)<1.85){
     a.s=Math.max(previous,Math.min(a.s,lead.s-16-a.v*.72));break;
    }
   }
   a.obj.visible=a.s-d.s<835;
   if(a.s<d.s-70||a.s>finish+70){a.passed=true;a.active=false;a.obj.visible=false;continue}
   const x=laneOffset(a.s,a.d);
   place(a.obj,a.s,x);
   const clearance=a.type==='scooter'?1.37:a.type==='bus'?2.23:1.97;
   if(Math.abs(a.s-d.s)<(a.type==='scooter'?3.05:a.type==='bus'?7.52:4.65)&&Math.abs(d.m.lateral-x)<clearance){
    const side=Math.abs(a.d)>5?-Math.sign(a.d):Math.sign(d.m.lateral-x)||1;
    hit(d,.67);d.m.heading=side*.11;
    d.m.lateral=x+side*(clearance+.15);
   }
  }
  for(const {obj,at,v,offset} of bikes){
   const s=at+d.elapsed*v;
   obj.visible=s<2008&&Math.abs(d.s-s)<720;
   if(obj.visible)place(obj,s,cycleway(s)+offset);
  }
  for(const a of service){
   const {obj,at,side}=a;
   if(a.begin<0&&at-d.s<550)a.begin=d.elapsed;
   const s=at+(a.begin<0?0:d.elapsed-a.begin)*12;
   const x=access(s,side);
   obj.visible=a.begin>=0&&x!==undefined&&x>10.6&&Math.abs(d.s-s)<500;
   if(obj.visible)place(obj,s,x!*side);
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
