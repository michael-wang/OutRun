import * as T from 'three';
import type {Afterglow} from './afterglow';
import {coachFinish} from './crossing-cars';
import {cabinGlass,tyreContact} from './haiching';
import {busWindows} from './bus-cabin';
import {reflectionLayer} from './shower';
import {daySigns,plate} from './day-signs';
import {localBus,courier,cityScooter,busOutline,vanOutline,scooterOutline} from './day-bodies';

type Kind='scooter'|'bus'|'van';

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
 const fishFar=vanOutline(true),riceFar=vanOutline(false);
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
  const far=mesh(bus?busOutline(route):small?scooterOutline(c):fish?fishFar:riceFar);
  far.position.y=body.position.y;
  lod.addLevel(near,0);lod.addLevel(far,small?58:bus?152:111,.12);
  obj.add(lod);
  return obj;
 }
 return {vehicle,mesh,panes};
}
