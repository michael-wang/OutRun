import {Euler,Quaternion,Vector3} from 'three';
import {point,sample} from './route';

export type Label={text:string;color:number;w:number;h:number;x:number;y:number;z:number;angle:number};
export type Write=(part:number[])=>void;
const up=new Vector3(0,1,0);
export class Kit{
 constructor(readonly write:Write,readonly p=new Vector3(),readonly h=0,readonly label?:(a:Label)=>void){}
 at(x:number,y:number,z:number){
  return new Vector3(this.p.x+x*Math.cos(this.h)-z*Math.sin(this.h),this.p.y+y,this.p.z+x*Math.sin(this.h)+z*Math.cos(this.h));
 }
 child(x:number,y:number,z:number,h=0){return new Kit(this.write,this.at(x,y,z),this.h+h,this.label)}
 shape(type:number,color:number,x:number,y:number,z:number,w:number,height:number,d:number,yaw=0,pitch=0,roll=0){
  const p=this.at(x,y,z),q=new Quaternion().setFromEuler(new Euler(pitch,-this.h-yaw,roll,'YXZ'));
  this.write([type,color,p.x,p.y,p.z,w,height,d,q.x,q.y,q.z,q.w]);
 }
 box(c:number,x:number,y:number,z:number,w:number,height:number,d:number,yaw=0,pitch=0,roll=0){
  this.shape(0,c,x,y,z,w,height,d,yaw,pitch,roll);
 }
 pole(c:number,x:number,y:number,z:number,w:number,height:number,d=w){this.shape(1,c,x,y,z,w,height,d)}
 orb(c:number,x:number,y:number,z:number,w:number,height:number,d=w){this.shape(2,c,x,y,z,w,height,d)}
 cone(c:number,x:number,y:number,z:number,w:number,height:number,d=w){this.shape(3,c,x,y,z,w,height,d)}
 beam(c:number,a:Vector3,b:Vector3,w:number,depth=w){
  const delta=b.clone().sub(a),q=new Quaternion().setFromUnitVectors(up,delta.clone().normalize());
  this.write([0,c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,w,delta.length(),depth,q.x,q.y,q.z,q.w]);
 }
 sign(text:string,color:number,x:number,y:number,z:number,w:number,h:number,angle=0){
  const p=this.at(x,y,z);
  this.label?.({text,color,x:p.x,y:p.y,z:p.z,w,h,angle:this.h+angle});
 }
}
export function onRoad(root:Kit,s:number,d=0,y=0,angle=0){
 return new Kit(root.write,point(s,d,y),sample(s).h+angle,root.label);
}
// Local -Z is forward. Sizes include wheels and roof.
const rubber=0x262932,glass=0x254252,cream=0xffedca;
export function vehicle(k:Kit,type:'bus'|'scooter'|'van'|'car'|'bike'|'pickup',paint:number,rider=paint!==0x987b65,local=false){
 const bus=type==='bus',bike=type==='bike',van=type==='van';
 if(type==='pickup'){
  k.box(rubber,0,.53,0,1.66,.38,4.53);
  k.box(paint,0,1.02,-1.41,1.83,1,1.63);
  k.box(glass,0,1.7,-1.42,1.76,.74,1.5);
  k.box(paint,0,2.1,-1.43,1.86,.17,1.65);
  k.box(paint,0,.82,.86,1.85,.31,2.91);
  k.box(paint,0,1.14,2.26,1.84,.55,.12);
  for(const t of [-1,1]){
   for(const z of [-1.49,1.54])k.shape(1,rubber,.84*t,.36,z,.72,.23,.72,0,0,1.571);
   k.box(paint,.88*t,1.16,.87,.087,.49,2.91);
   k.box(0xff4030,.72*t,.8,2.36,.31,.17,.089);
   for(let j=0;j<3;j++){
    const z=.06+j*.85;
    k.box(j%2?0xca742b:0xe8a735,t*.4,1.34,z,.76,.75,.76);
    k.orb(0x6a963f,t*.4,1.7,z,.74,.44,.78);
   }
  }
  k.box(cream,0,.73,2.34,.47,.16,.07);
  return;
 }
 if(type==='scooter'||bike){
  for(const z of [-.62,.61])k.shape(1,rubber,0,.3,z,.58,.13,.58,0,0,Math.PI/2);
  k.box(paint,0,.39,0,bike?.075:.38,.18,1.25);
  k.box(paint,0,.7,-.52,bike?.065:.4,.73,.16,0,.24);
  k.box(rubber,0,.99,-.45,.62,.06,.09);
  k.orb(paint,0,.67,.38,bike?.14:.51,.36,.73);
  k.box(rubber,0,.86,.3,.49,.09,.55);
  k.box(0xdf4733,0,.65,.74,.3,.13,.06);
  k.box(cream,0,.47,.76,.21,.12,.04);
  if(bike||rider){
   k.orb(local?paint:[0xffbc47,0x477c9a,0x8a3c40,0x306756,0xe9daab][paint%5],0,1.19,local?.12:0,.48,.73,.51);
   if(local){
    k.orb(0xbc8b69,0,1.63,.06,.31,.36,.31);k.orb(0xe2e1d7,0,1.74,.13,.38,.27,.37);
    if(paint%2)k.orb(0xbabcbc,0,1.69,.31,.23,.23,.23);
    k.box(0x7f5a3c,0,.88,.73,.59,.39,.44);
    k.box(0xe2ad69,0,1.04,.73,.62,.1,.48);
    k.orb(0x578337,.16,1.13,.74,.31,.36,.39);
    k.orb(0xe9d2a2,-.13,1.14,.77,.27,.39,.28);
    k.box(0xe54726,0,.88,.96,.24,.11,.04);
    k.box(0x976336,0,.85,-.83,.54,.36,.43);k.box(0xe6c175,0,1,-.83,.58,.09,.49);
    k.orb(0x7c9831,.07,1.12,-.83,.25,.33,.24);
    k.box(0xa6b3af,0,.66,.66,.42,.07,.47);
   }else{
    k.orb(rubber,0,1.58,-.16,.3,.34,.31);k.orb(cream,0,1.7,-.16,.38,.26,.39);
   }
   for(const t of [-1,1]){
    k.beam(0x283444,k.at(t*.14,.91,.13),k.at(t*.18,.46,-.17),.12);
    k.beam(0xb18671,k.at(t*.18,1.35,0),k.at(t*.26,.99,-.47),.088);
   }
  }
  return;
 }
 const l=bus?10.6:van?4.98:4.5,w=bus?2.49:van?1.86:1.8,r=bus?.5:.34;
 const base=bus?1.33:.93,top=bus?3.06:van?2.35:1.49;
 k.box(paint,0,(base+.23)/2,0,w,base-.23,l);
 k.box(glass,0,(base+top)/2,bus?0:van?.19:.13,w-.1,top-base,bus?l-.08:van?l-.58:l*.64);
 k.box(bus?cream:paint,0,top-.09,bus?0:.14,w-.08,.18,bus?l:van?l-.6:l*.63);
 if(bus||van){
  k.box(cream,0,base-.1,0,w+.03,.28,l+.03);
  for(let i=-l/2+.74;i<l/2;i+=1.36)k.box(paint,0,(base+top)/2,i,w-.045,top-base,.105);
 }
 for(const t of [-1,1]){
  for(const f of [-1,1])k.shape(1,rubber,t*(w/2-.04),r,f*l*.31,2*r,.21,2*r,0,0,1.571);
  k.box(0xfc4937,t*w*.37,base-.25,l*.5,.35,.18,.055);
  k.box(0xffedb3,t*w*.37,base-.25,-l*.5,.31,.2,.055);
 }
 k.box(cream,0,.47,l*.505,.48,.18,.04);
}
export function train(k:Kit){
 for(let i=0;i<5;i++){
  const a=k.child(0,0,i*19.6);
  a.box(rubber,0,.61,0,2.5,.85,16);
  a.box(0xd8dad1,0,2.5,0,2.98,3.12,19.1);
  a.box(0x207997,0,1.86,0,3.01,.44,19.14);
  a.box(0xe9ab45,0,1.51,0,3.02,.13,19.15);
  a.box(glass,0,2.85,0,3.03,1.13,19.23);
  for(let z=-9;z<9.5;z+=1.8)a.box(0xdcddd6,0,2.86,z,3.06,1.2,.22);
  a.box(0x98a7a4,0,4.13,0,2.3,.22,14);
  if(i%2)a.beam(rubber,a.at(0,4.2,-3),a.at(0,5.8,-1),.13);
 }
}
