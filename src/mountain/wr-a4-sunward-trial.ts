import * as T from 'three';
import {halfForSide,point,sample,stationAtZ} from './canyon-road';
import {loadGroundHeight} from './wr-load-ground-index';

// A4-only survey: from road receivers trace toward the actual sun, then
// place the existing stock crown only where the terrain can carry its trunk.
export function mountA4SunwardTrial(cedar:T.Group,sun:T.Vector3){
 const bark=cedar.getObjectByName('AP06 | clear-stem forest conifer bark');
 const foliage=cedar.getObjectByName('AP06 | clear-stem forest conifer foliage');
 if(!(bark instanceof T.InstancedMesh)||!(foliage instanceof T.InstancedMesh))return {skipped:'stock'};
 foliage.geometry.computeBoundingBox();
 const bb=foliage.geometry.boundingBox!, base=bb.min.y,top=bb.max.y,h=top-base;
 if(h<.08)return {skipped:'canopy scale'};
 const soils:T.Mesh[]=[];
 cedar.getObjectByName('Terrain')?.traverse(o=>{if(o instanceof T.Mesh&&o.visible)soils.push(o)});
 if(!soils.length)return {skipped:'soil'};
 cedar.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,125), v=new T.Vector3(),m=new T.Matrix4();
 const height=(x:number,y:number,z:number)=>{ray.ray.origin.set(x,y+55,z);return loadGroundHeight(ray,soils)};
 const roots:T.Vector3[]=[];
 cedar.traverse(o=>{
  if(!(o instanceof T.InstancedMesh)||!(/bark|trunks|^CP4 open pines$/i.test(o.name)))return;
  if(!o.visible)return;
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);if(Math.abs(m.determinant())<1e-6)continue;
   roots.push(new T.Vector3().setFromMatrixPosition(m).applyMatrix4(o.matrixWorld));
  }
 });
 const picks:{s:number;t:number;x:number;y:number;z:number;scaleY:number;scaleW:number;gap:number;hit:number;size:number}[]=[];
 const minRoadGap=(x:number,z:number)=>{
  const near=stationAtZ(z);
  let d=Infinity;
  for(let s=near-65;s<=near+65;s+=2.5){const q=sample(s);d=Math.min(d,Math.hypot(x-q.x,z-q.z)-q.half-q.shoulder);}
  return d;
 };
 for(const [goal,lane,jitter,phase] of [[7722,-1.5,7,0],[7777,2,8,1]]){
  const offers:typeof picks=[];
  for(let s=goal-jitter;s<=goal+jitter;s+=4){
   const [rx,ry,rz]=point(s,lane,.10);
   for(let t=26;t<=108;t+=4){
    const x=rx+sun.x*t,z=rz+sun.z*t,cy=ry+sun.y*t;
    if(roots.some(p=>(p.x-x)**2+(p.z-z)**2<4.4**2)||picks.some(p=>Math.hypot(p.x-x,p.z-z)<7))continue;
    const gap=minRoadGap(x,z);if(gap<4.8)continue;
    const y=height(x,ry,z);if(y===undefined)continue;
    const scaleY=(cy-y)/((base+top)*.5+h*.07);if(!Number.isFinite(scaleY)||scaleY<11||scaleY>23)continue;
    const w=phase===0?9.9:11.7;
    const size=Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z)*w;
    if(gap<size*.54+1.8)continue;
    if([[-.75,0],[.75,0],[0,-.75],[0,.75]].some(([dx,dz])=>{
      const y2=height(x+dx,y,z+dz);return y2===undefined||Math.abs(y2-y)> .85;
    }))continue;
    let blocks=0;
    for(let d=8;d<t-8;d+=8){
     const h=height(rx+sun.x*d,ry,rz+sun.z*d);
     if(h!==undefined&&h>ry+sun.y*d-.25)blocks++;
    }
    if(blocks)continue;
    offers.push({s,t,x,y:y-.12,z,scaleY,scaleW:w,gap,hit:cy,size});
   }
  }
  offers.sort((a,b)=>(Math.abs(a.s-goal)*2+Math.abs(a.scaleY-16)+a.t*.08)-(Math.abs(b.s-goal)*2+Math.abs(b.scaleY-16)+b.t*.08));
  if(offers.length)picks.push(offers[0]);
 }
 if(picks.length){
  const group=new T.Group();group.name='A4 dawn survey trees';cedar.add(group);group.updateWorldMatrix(true,false);
  const inv=group.matrixWorld.clone().invert();
  for(const [i,src] of [bark,foliage].entries()){
   const mat=src.material;
   const dst=new T.InstancedMesh(src.geometry,mat,picks.length);
   dst.name=i?'A4 sunward | budget crowns':'A4 sunward | trunk';
   const obj=new T.Object3D();
   picks.forEach((p,j)=>{
    obj.position.set(p.x,p.y,p.z);obj.rotation.y=.43+j*1.2;obj.scale.set(p.scaleW,p.scaleY,p.scaleW);obj.updateMatrix();
    dst.setMatrixAt(j,m.multiplyMatrices(inv,obj.matrix));dst.setColorAt(j,new T.Color(i?'#829373':'#91806b'));
   });
   dst.computeBoundingSphere();group.add(dst);
  }
  cedar.updateWorldMatrix(true,true);
 }
 return {sun:sun.toArray(),roots:roots.length,picks};
}
