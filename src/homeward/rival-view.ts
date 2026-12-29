import * as T from 'three';
import {drawRivalPlaque} from '../arcade/rival-plaque';
import {falcon} from './falcon';
import {finish,point,roadGrade,sample} from './route';
import {pursuitStation,type PursuitCar} from './rival';
import {reflectionLayer} from './shower';

export function pursuitView(scene:T.Scene){
 const car=falcon();
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=336;
 drawRivalPlaque(canvas);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const tag=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false}));
 tag.center.set(.5,0);
 const axis=new T.Vector3(),lean=new T.Quaternion();
 const materials=new Set<T.Material>();
 let shadow:T.Material|undefined;
 car.root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  if(o.material.transparent){shadow=o.material;return;}
  o.layers.enable(reflectionLayer);
  o.material.alphaHash=true;
  materials.add(o.material);
 });
 scene.add(car.root,tag);
 car.root.visible=tag.visible=false;
 let previous:PursuitCar|undefined;
 function update(r:PursuitCar|undefined,player:number,camera:T.PerspectiveCamera,finale:number){
  tag.visible=false;
  car.root.visible=!!r;
  if(!r)return;
  if(previous!==r){car.finish(r.paint);previous=r;}
  const {x,yaw}=r,s=pursuitStation(r,player,finale),p=sample(s),gap=s-player;
  const fade=T.MathUtils.smoothstep(r.age,0,.45)*(1-T.MathUtils.smoothstep(gap,390,480))*
   T.MathUtils.smoothstep(gap,-180,-125)*(1-T.MathUtils.smoothstep(s,finish+34,finish+76));
  for(const m of materials)m.opacity=fade;
  if(shadow)shadow.opacity=.57*fade;
  const body=car.root;
  point(s,x,.05,body.position);
  body.rotation.set(Math.atan(roadGrade(s,x,p)),-p.h,0,'YXZ');
  body.quaternion.premultiply(lean.setFromAxisAngle(axis.set(Math.sin(p.h),0,-Math.cos(p.h)),-Math.atan(p.bank)));
  body.rotateY(-yaw*Math.exp(-Math.max(0,finale)*3));
  car.roll(s,r.braking||finale>=0);
  if(finale>=0||gap< -4||gap>295)return;
  tag.visible=true;
  tag.position.copy(body.position);tag.position.y+=1.57;
  const distance=camera.position.distanceTo(tag.position);
  const width=2*distance*Math.tan(camera.fov*Math.PI/360)*T.MathUtils.clamp(92/innerHeight,.104,.177);
  tag.scale.set(width,width*336/512,1);
  tag.material.opacity=fade*(1-T.MathUtils.smoothstep(gap,210,295))*T.MathUtils.smoothstep(gap,-4,2);
 }
 return {update,body:car.root,plaque:map};
}
