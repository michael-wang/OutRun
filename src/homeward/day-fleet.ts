import * as T from 'three';
import type {Afterglow} from './afterglow';
import {coachFinish} from './crossing-cars';
import {Press,ink,glass,ivory} from './haiching-body';
import {cabinGlass,tyreContact} from './haiching';
import {busWindows} from './bus-cabin';
import {reflectionLayer} from './shower';
import {daySigns,plate} from './day-signs';
import {localBus,courier,cityScooter} from './day-bodies';

type Kind='scooter'|'bus'|'van';
function outline(kind:Kind,paint:number){
 const p=new Press();
 if(kind==='scooter'){
  p.box(ink,0,.376,0,.147,.591,1.52);
  p.box(paint,0,.68,.29,.51,.29,.91,1);
  p.box(paint,0,.734,-.52,.45,.578,.287,1);
  p.box(0xf5412b,0,.71,.762,.353,.112,.044,3);
 }else{
  const bus=kind==='bus',r=bus?.48:.34,w=bus?2.46:1.86,l=bus?10.31:4.54;
  p.box(ink,0,.414,0,w*.961,.464,l*.97);
  p.box(ivory,0,bus?1.75:1.195,0,w,bus?2.746:1.923,l,1);
  p.box(paint,0,bus?.773:.513,0,w+.024,bus?1.023:.339,l+.05,1);
  p.box(glass,0,bus?2.16:1.759,0,w+.017,bus?1.338:.494,l+.042,2);
  for(const t of [-1,1]){
   p.box(0xdc241e,t*w*.426,bus?.962:1.059,l*.5+.04,.166,.545,.03,3);
   for(const z of [-1,1])p.box(ink,t*w*.46,r,z*l*.31,.216,2*r,1.8*r);
  }
 }
 return p.finish();
}

// All drawables share one material and one sheet. Per vehicle registration
// and enamel vary without duplicating the chassis positions, normals or indices.
function registered(base:T.BufferGeometry,original:number,id:number,paint?:number){
 const g=new T.BufferGeometry();
 for(const [key,a] of Object.entries(base.attributes))g.setAttribute(key,a);
 g.setIndex(base.index);
 const uv=base.attributes.uv.clone(),[x,y,w,h]=plate(original),[u,v]=plate(id);
 const color=paint===undefined?null:base.attributes.color.clone();
 const tint=new T.Color(paint??0);
 for(let i=0;i<uv.count;i++){
  const a=uv.getX(i)*1024,b=(1-uv.getY(i))*256;
  if(a>=x&&a<=x+w&&b>=y&&b<=y+h)uv.setXY(i,(a+u-x)/1024,1-(b+v-y)/256);
  if(color&&base.attributes.finish.getX(i)===1&&color.getX(i)===1&&color.getZ(i)===1)
   color.setXYZ(i,tint.r,tint.g,tint.b);
 }
 if(color)g.setAttribute('color',color);
 return g.setAttribute('uv',uv);
}

export function dayFleet(look?:Afterglow){
 const paint=look?coachFinish(look):new T.MeshLambertMaterial({vertexColors:true});
 paint.map=daySigns();
 const fishBox=courier(true),riceBox=courier(false),scooter=cityScooter();
 const shade=tyreContact(),windows=busWindows(),tint=cabinGlass(.34);
 const panes=()=>new T.Mesh(windows,tint);
 let vans=0,bikes=0;
 function mesh(g:T.BufferGeometry){
  const m=new T.Mesh(g,paint);
  m.castShadow=m.receiveShadow=true;m.layers.enable(reflectionLayer);
  return m;
 }
 function vehicle(kind:Kind,at:number,c:number){
  const obj=new T.Group(),near=new T.Group(),lod=new T.LOD();
  const bus=kind==='bus',small=kind==='scooter',fish=at>=2600&&at<=5540||at===17096;
  const route=at<3000?0:at<15500?1:2;
  const color=small?c:bus?route===1?0xc35325:0x087f80:fish?0x0b7888:0xb13825;
  const g=bus?localBus(route):small?registered(scooter,12,12+bikes++%12,c):
   registered(fish?fishBox:riceBox,fish?4:5,3+vans++%9);
  obj.name=bus?'潮聲 62 · '+['海風國小','山海車站','白燈港'][route]:
   small?'小滿 125':fish?'海勤 1800 · 白帆鮮魚':'海勤 1800 · 山海便當';
  const body=mesh(g);body.position.y=small?-.042:-.028;near.add(body);
  if(bus){
   const glass=panes();
   glass.position.y=body.position.y;
   near.add(glass);
  }
  if(!small){
   const patch=shade.clone();patch.position.y=-.028;
   patch.scale.set(bus?1.35:1,1,bus?2.23:1);
   near.add(patch);
  }
  lod.addLevel(near,0);lod.addLevel(mesh(outline(kind,color)),small?58:bus?152:111,.12);
  obj.add(lod);
  return obj;
 }
 return {vehicle,mesh,panes};
}
