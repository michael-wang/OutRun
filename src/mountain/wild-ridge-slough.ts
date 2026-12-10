import * as T from 'three';
import {h3Pile,obstacles,point,smooth} from './canyon-road';

const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
type Piece={object:T.Mesh;at:number;x:number;idle:T.Vector3;rotation:T.Quaternion;run?:T.Vector3[];kick?:number;kickForce:number};
type Site={z:number;at:number;span:number;u:number;pieces:Piece[];arrive:number};
const placement=[.15,.34,.53,.72,.89] as const;

/**
 * Loose pieces already belong to the Blender-authored lane piles. The
 * underlying lodged rock cores are the solid obstacles. A glancing impact
 * can shift a nearby loose piece, never the core or the open passing lane.
 */
export class WildRidgeSlough {
 private readonly sites:Site[]=obstacles.filter(o=>o.kind==='slide').map(o=>({...o,pieces:[],arrive:Infinity}));
 private installed=false;
 private moving=0;
 private readonly spin=new T.Quaternion();
 private readonly axis=new T.Vector3(.84,.24,.49).normalize();
 constructor(private readonly scene:T.Scene){}
 get count(){return this.moving;}
 private install(){
  if(this.installed||!this.sites.length)return;
  let loaded=false;
  this.scene.traverse(obj=>{
   if(!(obj instanceof T.Mesh))return;
   const match=/^Rockfall[_ ](\d+)[_ ]+loose[_ ]lane[_ ]fragment[_ ](\d+)$/.exec(obj.name.replaceAll('|','').trim());
   if(!match)return;
   const site=this.sites.find(s=>s.z===+match[1]),index=+match[2],t=placement[index];
   if(!site||t===undefined)return;
   site.pieces[index]={object:obj,at:site.at+site.span*(-.4+.8*t),x:site.u,idle:obj.position.clone(),rotation:obj.quaternion.clone(),kickForce:0,run:obj.userData.h3Run};
   loaded=true;
  });
  this.installed=loaded;
 }
 clear(){
  this.moving=0;
  for(const site of this.sites){
   site.arrive=Infinity;
   for(const p of site.pieces){
    p.kick=undefined;p.kickForce=0;
    p.object.position.copy(p.idle);p.object.quaternion.copy(p.rotation);
   }
  }
 }
 impact(z:number,at:number,time:number,speed:number){
  this.install();
  const site=this.sites.find(s=>s.z===z);
  if(!site)return;
  for(const p of site.pieces){
   const gap=Math.abs(p.at-at);
   if(gap>3.4||p.kick!==undefined)continue;
   p.kick=time;p.kickForce=mix(.48,1.02,smooth(speed/42))*mix(1,.48,gap/3.4);
  }
 }
 update(d:number,time:number,reducedMotion:boolean){
  this.install();
  this.moving=0;
  for(const site of this.sites){
   const ledge=site.z===h3Pile?.z;
   if(d<site.at-site.span*.5-(ledge?68:38)||d>site.at+site.span*.5+47)continue;
   site.arrive=Math.min(site.arrive,time);
   const side=Math.sign(site.u);
   site.pieces.forEach((p,i)=>{
    const rel=p.at-d;
    // A staggered one-shot settle, visible before and during the pass,
    // never a looping animation or a spawn in front of the driver.
    const start=site.arrive+i*.19,age=Math.max(0,time-start);
    const sign=i%3===1?-1:1;
    const response=p.kick!==undefined?Math.max(0,time-p.kick):0;
    const kick=p.kick===undefined?0:smooth(response/.43)*p.kickForce;
    const settle=smooth(age/(1.03+i*.09));
    if((age>0&&settle<1&&rel> -8)||(response>0&&response<.47))this.moving++;
    const amplitude=reducedMotion?.50:1;
    if(p.run){
     const segment=settle*(p.run.length-1),j=Math.min(p.run.length-2,Math.floor(segment));
     p.object.position.lerpVectors(p.run[j],p.run[j+1],segment-j);
     this.spin.setFromAxisAngle(this.axis,amplitude*(sign*1.25*settle+side*.37*kick));
     p.object.quaternion.copy(p.rotation).multiply(this.spin);
     return;
    }
    const lateral=amplitude*(-side*(.24+i%3*.095)*settle+side*.62*kick);
    const along=amplitude*(sign*.61*settle+.76*kick);
    const a=point(p.at,p.x),b=point(p.at+along,p.x+lateral);
    const fall=amplitude*(.22*settle-.14*kick);
    const toss=amplitude*(.11*Math.max(0,Math.sin(Math.PI*settle))+.24*Math.sin(Math.PI*smooth(response/.43))*p.kickForce);
    p.object.position.copy(p.idle).set(p.idle.x+b[0]-a[0],p.idle.y+b[1]-a[1]-fall+toss,p.idle.z+b[2]-a[2]);
    this.spin.setFromAxisAngle(this.axis,amplitude*(sign*(.68+i*.08)*settle+side*1.65*kick));
    p.object.quaternion.copy(p.rotation).multiply(this.spin);
   });
  }
 }
}
