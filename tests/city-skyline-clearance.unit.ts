import * as T from 'three';
import {expect,it,vi} from 'vitest';
import {addCityDepth,cityRidgeFront,citySkylineLotClearsRidge} from '../src/city/depth.mjs';
import {bend,edge,grade,length} from '../src/city/route.mjs';

it('reserves the complete parcel, including side slopes of the winding foothill',()=>{
 for(const u of [-1500,-600,-110,230,550,1100]){
  const limit=1700,radius=69,foot=cityRidgeFront(u,limit);
  expect(citySkylineLotClearsRidge(u,foot-18,radius,limit)).toBe(false);
  expect(citySkylineLotClearsRidge(u,foot-138,radius,limit)).toBe(true);
  expect(citySkylineLotClearsRidge(u,foot+40,radius,limit)).toBe(false);
 }
});

it('generates the actual City skyline wholly in front of the first ridge foot',()=>{
 const texture=vi.spyOn(T.TextureLoader.prototype,'load').mockReturnValue(new T.Texture());
 try{
  let X=0,Z=0,H=.12;const points:number[][]=[];
  for(let d=-160;d<length+380;d+=2){points.push([X,Z,H]);H+=2*bend(d);X+=2*Math.sin(H);Z+=2*Math.cos(H);}
  const pose=(d:number)=>{const f=T.MathUtils.clamp((d+160)/2,0,points.length-1.001),i=Math.floor(f);return points[i].map((n,k)=>T.MathUtils.lerp(n,points[i+1][k],f-i));};
  const physicalPos=(d:number,x:number,y:number)=>{const [px,pz,h]=pose(d);return [px+x*Math.cos(h),y,pz-x*Math.sin(h)];};
  const nearEnd=physicalPos(4380,0,0),farEnd=physicalPos(5650,0,0);
  const theta=Math.atan2(farEnd[0]-nearEnd[0],farEnd[2]-nearEnd[2]),alongX=Math.sin(theta),alongZ=Math.cos(theta);
  const vOf=(x:number,z:number)=>(x-nearEnd[0])*alongX+(z-nearEnd[2])*alongZ;
  const limit=Math.max(...Array.from({length:Math.floor(length/10)+1},(_,i)=>{const [x,z]=pose(i*10);return vOf(x,z);}));
  const riverside=(u:number,v:number,y:number)=>[nearEnd[0]+v*alongX+u*alongZ,y,nearEnd[2]+v*alongZ-u*alongX];
  const span=Math.hypot(farEnd[0]-nearEnd[0],farEnd[2]-nearEnd[2]);
  const bank=(u:number,far:boolean)=>(far?span:0)+Math.sin(u/310)*49+Math.sin(u/125+1)*15+(far?10:-10);
  const scene=new T.Scene();
  addCityDepth({scene,cityChunks:[],pose,physicalPos,grade,edge,riverside,bank,nearEnd,alongX,alongZ,parkTrees:{plantWorld(){}}});
  let checked=0,closest=Infinity;
  for(const child of scene.children)if(child instanceof T.Mesh&&child.name.startsWith('city-interior-depth-skyline-')){
    const p=child.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),z=p.getZ(i),u=(x-nearEnd[0])*alongZ-(z-nearEnd[2])*alongX;
     closest=Math.min(closest,cityRidgeFront(u,limit)-vOf(x,z));checked++;
    }
  }
  expect(checked).toBeGreaterThan(29000);
  expect(closest).toBeGreaterThan(20);
 }finally{texture.mockRestore();}
});
